import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import Stripe from "stripe";
import bcrypt from "bcryptjs";
import session from "express-session";
import qrcode from "qrcode";
import { storage } from "./storage";
import { insertUserSchema, insertWishlistSchema, insertWishlistItemSchema, insertContributionSchema } from "@shared/schema";
import { createPaypalOrder, capturePaypalOrder, loadPaypalDefault } from "./paypal";
import { ObjectStorageService } from "./objectStorage";

// Initialize Stripe
const STRIPE_ENABLED = !!process.env.STRIPE_SECRET_KEY;
if (!STRIPE_ENABLED) {
  console.warn('Stripe credentials not provided - Stripe integration disabled');
}

const stripe = STRIPE_ENABLED ? new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-08-27.basil",
}) : null;

// Session middleware for simple auth
declare module 'express-session' {
  interface SessionData {
    userId?: string;
  }
}

const requireAuth = (req: any, res: any, next: any) => {
  if (!req.session?.userId) {
    return res.status(401).json({ error: "Authentication required" });
  }
  next();
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Enable trust proxy for Vercel
  app.set('trust proxy', 1);

  // Session middleware
  app.use(session({
    secret: process.env.SESSION_SECRET || 'your-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  }));

  // Security headers for iframe embedding
  app.use((req, res, next) => {
    // Allow embedding in Wix
    res.setHeader('X-Frame-Options', 'ALLOWALL');
    res.setHeader('Content-Security-Policy', "frame-ancestors 'self' https://*.wixsite.com https://www.wix.com https://*.wix.com");
    next();
  });

  // PayPal routes
  app.get("/api/paypal/setup", async (req, res) => {
    await loadPaypalDefault(req, res);
  });

  app.post("/api/paypal/order", async (req, res) => {
    await createPaypalOrder(req, res);
  });

  app.post("/api/paypal/order/:orderID/capture", async (req, res) => {
    await capturePaypalOrder(req, res);
  });

  // Object storage routes
  app.get("/objects/:objectPath(*)", async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error accessing object:", error);
      return res.sendStatus(404);
    }
  });

  app.post("/api/objects/upload", async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    try {
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  // Profile image upload routes
  app.post("/api/users/profile-image/upload-url", requireAuth, async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    try {
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting profile image upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  app.put("/api/users/profile-image", requireAuth, async (req, res) => {
    if (!req.body.profileImageURL) {
      return res.status(400).json({ error: "profileImageURL is required" });
    }

    const userId = req.session.userId!;

    try {
      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.profileImageURL,
        {
          owner: userId,
          visibility: "public", // Profile images should be public
        },
      );

      // Update user's profile image URL in database
      const updatedUser = await storage.updateUserProfileImage(userId, objectPath);

      res.status(200).json({
        objectPath: objectPath,
        user: updatedUser
      });
    } catch (error) {
      console.error("Error setting profile image:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Auth routes
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const { email, password, name } = insertUserSchema.parse(req.body);
      
      // Check if user exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: "User already exists" });
      }
      
      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);
      
      // Create user
      const user = await storage.createUser({
        email,
        name,
        password: hashedPassword
      });
      
      // Set session
      req.session.userId = user.id;
      
      res.json({ user: { id: user.id, email: user.email, name: user.name } });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      // Find user
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }
      
      // Check password
      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        return res.status(401).json({ error: "Invalid credentials" });
      }
      
      // Set session
      req.session.userId = user.id;
      
      res.json({ user: { id: user.id, email: user.email, name: user.name } });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: "Could not log out" });
      }
      res.json({ success: true });
    });
  });

  app.get("/api/auth/me", async (req, res) => {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const user = await storage.getUserById(req.session.userId);
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }
    
    res.json({ user: { id: user.id, email: user.email, name: user.name, profile_image_url: user.profile_image_url } });
  });

  // Wishlist routes
  app.get("/api/wishlists", requireAuth, async (req, res) => {
    try {
      const wishlists = await storage.getWishlistsByUserId(req.session!.userId!);
      res.json(wishlists);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/wishlist/:slug", async (req, res) => {
    try {
      const wishlist = await storage.getWishlistBySlug(req.params.slug);
      if (!wishlist) {
        return res.status(404).json({ error: "Wishlist not found" });
      }
      
      // Fetch the user/owner information including profile image
      const user = await storage.getUserById(wishlist.owner_user_id);
      
      const items = await storage.getWishlistItemsWithRaisedAmounts(wishlist.id);
      const recentContributions = await storage.getRecentContributions(wishlist.id);
      
      res.json({
        wishlist: {
          ...wishlist,
          user: user ? {
            id: user.id,
            name: user.name,
            email: user.email,
            profile_image_url: user.profile_image_url
          } : null
        },
        items,
        recentContributions,
        fundedPercentage: Math.round((parseFloat(wishlist.raised_amount) / parseFloat(wishlist.goal_amount)) * 100)
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/wishlists", requireAuth, async (req, res) => {
    try {
      const data = insertWishlistSchema.parse(req.body);
      
      // Generate unique slug from title
      const generateSlugFromTitle = (title: string): string => {
        return title.toLowerCase()
          .replace(/[^a-z0-9\s]/g, '') // Remove special characters except spaces
          .replace(/\s+/g, '-') // Replace spaces with hyphens
          .replace(/-+/g, '-') // Replace multiple hyphens with single
          .replace(/^-|-$/g, ''); // Remove leading/trailing hyphens
      };

      const generateUniqueSlug = async (baseSlug: string): Promise<string> => {
        let uniqueSlug = baseSlug;
        let counter = 0;
        
        while (await storage.checkSlugExists(uniqueSlug)) {
          counter++;
          uniqueSlug = `${baseSlug}-${counter}`;
        }
        
        return uniqueSlug;
      };

      const baseSlug = generateSlugFromTitle(data.title);
      const slug = await generateUniqueSlug(baseSlug);
      
      const wishlist = await storage.createWishlist({
        ...data,
        slug,
        owner_user_id: req.session!.userId!
      });
      
      res.json(wishlist);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.put("/api/wishlists/:id", requireAuth, async (req, res) => {
    try {
      const data = insertWishlistSchema.partial().parse(req.body);
      const wishlist = await storage.updateWishlist(req.params.id, data);
      
      if (!wishlist) {
        return res.status(404).json({ error: "Wishlist not found" });
      }
      
      res.json(wishlist);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // QR Code generation route
  app.get("/api/wishlist/:slug/qr-code", async (req, res) => {
    try {
      const { slug } = req.params;
      
      // Verify wishlist exists
      const wishlist = await storage.getWishlistBySlug(slug);
      if (!wishlist) {
        return res.status(404).json({ error: "Wishlist not found" });
      }
      
      // Generate the full URL for the wishlist
      const baseUrl = process.env.NODE_ENV === 'production' 
        ? `https://${req.get('host')}`
        : `http://${req.get('host')}`;
      const wishlistUrl = `${baseUrl}/wishlist/${slug}`;
      
      // Generate QR code as data URL
      const qrCodeDataUrl = await qrcode.toDataURL(wishlistUrl, {
        width: 256,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });
      
      res.json({ qrCode: qrCodeDataUrl });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Wishlist items routes
  app.get("/api/wishlists/:id/items", async (req, res) => {
    try {
      const items = await storage.getWishlistItemsWithRaisedAmounts(req.params.id);
      res.json(items);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/wishlists/:id/items", requireAuth, async (req, res) => {
    try {
      const data = insertWishlistItemSchema.parse(req.body);
      const item = await storage.createWishlistItem({
        ...data,
        wishlist_id: req.params.id
      });
      
      res.json(item);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.put("/api/wishlist-items/:id", requireAuth, async (req, res) => {
    try {
      const data = insertWishlistItemSchema.partial().parse(req.body);
      const item = await storage.updateWishlistItem(req.params.id, data);
      
      if (!item) {
        return res.status(404).json({ error: "Item not found" });
      }
      
      res.json(item);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.delete("/api/wishlist-items/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteWishlistItem(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Contributions routes
  app.get("/api/contributions", requireAuth, async (req, res) => {
    try {
      const contributions = await storage.getAllContributions();
      res.json(contributions);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/contributions", async (req, res) => {
    try {
      const data = insertContributionSchema.parse(req.body);
      const contribution = await storage.createContribution({
        ...data
      });
      
      res.json(contribution);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Stripe payment routes
  app.post("/api/create-payment-intent", async (req, res) => {
    try {
      const { amount, contributionId } = req.body;
      
      if (!stripe) {
        return res.status(500).json({ error: "Stripe not configured" });
      }
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: "usd",
        metadata: {
          contributionId: contributionId
        }
      });
      
      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (error: any) {
      res.status(500).json({ error: "Error creating payment intent: " + error.message });
    }
  });

  // Stripe webhook
  app.post("/api/webhooks/stripe", express.raw({ type: 'application/json' }), async (req, res) => {
    if (!stripe) {
      return res.status(500).json({ error: "Stripe not configured" });
    }
    
    const sig = req.headers['stripe-signature'] as string;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    
    if (!webhookSecret) {
      return res.status(400).send('Webhook secret not configured');
    }
    
    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err: any) {
      console.log(`Webhook signature verification failed.`, err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }
    
    // Handle payment intent succeeded
    if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data.object;
      const contributionId = paymentIntent.metadata.contributionId;
      
      if (contributionId) {
        await storage.updateContributionStatus(contributionId, "completed", paymentIntent.id);
        
        // Update wishlist raised amount
        const contribution = await storage.getContributions(contributionId);
        if (contribution.length > 0) {
          const wishlistId = contribution[0].wishlist_id;
          const allContributions = await storage.getContributions(wishlistId);
          const totalRaised = allContributions
            .filter(c => c.payment_status === "completed")
            .reduce((sum, c) => sum + parseFloat(c.amount), 0);
          
          await storage.updateWishlistRaisedAmount(wishlistId, totalRaised);
        }
      }
    }
    
    res.json({ received: true });
  });

  // CSV export
  app.get("/api/export/contributions", requireAuth, async (req, res) => {
    try {
      const contributions = await storage.getAllContributions();
      
      // Create CSV content
      const csvHeader = "Date,Donor Name,Email,Amount,Currency,Payment Provider,Status,Provider ID\n";
      const csvRows = contributions.map(c => 
        `${c.created_at},${c.donor_name},"${c.donor_email || ''}",${c.amount},${c.currency},${c.payment_provider},${c.payment_status},"${c.provider_id || ''}"`
      ).join('\n');
      
      const csvContent = csvHeader + csvRows;
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=contributions.csv');
      res.send(csvContent);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
