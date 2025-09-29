import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import { eq, desc, and, sum } from "drizzle-orm";
import { 
  users, 
  wishlists, 
  wishlist_items, 
  contributions,
  type User,
  type InsertUser,
  type Wishlist,
  type InsertWishlist,
  type WishlistItem,
  type InsertWishlistItem,
  type Contribution,
  type InsertContribution
} from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is required");
}

const sql = neon(process.env.DATABASE_URL);
export const db = drizzle(sql);

export interface IStorage {
  // Users
  getUserById(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserProfileImage(id: string, profileImageUrl: string): Promise<User | undefined>;
  
  // Wishlists
  getWishlistById(id: string): Promise<Wishlist | undefined>;
  getWishlistBySlug(slug: string): Promise<Wishlist | undefined>;
  getWishlistsByUserId(userId: string): Promise<Wishlist[]>;
  checkSlugExists(slug: string): Promise<boolean>;
  createWishlist(wishlist: InsertWishlist & { owner_user_id: string, slug: string }): Promise<Wishlist>;
  updateWishlist(id: string, updates: Partial<InsertWishlist>): Promise<Wishlist | undefined>;
  updateWishlistRaisedAmount(id: string, amount: number): Promise<void>;
  
  // Wishlist Items
  getWishlistItems(wishlistId: string): Promise<WishlistItem[]>;
  getWishlistItemsWithRaisedAmounts(wishlistId: string): Promise<(WishlistItem & { raisedAmount: number, fundedPercentage: number })[]>;
  createWishlistItem(item: InsertWishlistItem & { wishlist_id: string }): Promise<WishlistItem>;
  updateWishlistItem(id: string, updates: Partial<InsertWishlistItem>): Promise<WishlistItem | undefined>;
  deleteWishlistItem(id: string): Promise<void>;
  
  // Contributions
  getContributions(wishlistId: string): Promise<Contribution[]>;
  getRecentContributions(wishlistId: string, limit?: number): Promise<Contribution[]>;
  getAllContributions(): Promise<Contribution[]>;
  createContribution(contribution: InsertContribution): Promise<Contribution>;
  updateContributionStatus(id: string, status: string, providerId?: string): Promise<void>;
  getContributionsByStatus(status: string): Promise<Contribution[]>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUserById(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return result[0];
  }

  async createUser(user: InsertUser): Promise<User> {
    const result = await db.insert(users).values(user).returning();
    return result[0];
  }

  async updateUserProfileImage(id: string, profileImageUrl: string): Promise<User | undefined> {
    const result = await db.update(users).set({ profile_image_url: profileImageUrl }).where(eq(users.id, id)).returning();
    return result[0];
  }

  // Wishlists
  async getWishlistById(id: string): Promise<Wishlist | undefined> {
    const result = await db.select().from(wishlists).where(eq(wishlists.id, id)).limit(1);
    return result[0];
  }

  async getWishlistBySlug(slug: string): Promise<Wishlist | undefined> {
    const result = await db.select().from(wishlists).where(eq(wishlists.slug, slug)).limit(1);
    return result[0];
  }

  async getWishlistsByUserId(userId: string): Promise<Wishlist[]> {
    return await db.select().from(wishlists).where(eq(wishlists.owner_user_id, userId));
  }

  async checkSlugExists(slug: string): Promise<boolean> {
    const result = await db.select().from(wishlists).where(eq(wishlists.slug, slug)).limit(1);
    return result.length > 0;
  }

  async createWishlist(wishlist: InsertWishlist & { owner_user_id: string, slug: string }): Promise<Wishlist> {
    const result = await db.insert(wishlists).values({
      ...wishlist,
      goal_amount: wishlist.goal_amount.toString()
    }).returning();
    return result[0];
  }

  async updateWishlist(id: string, updates: Partial<InsertWishlist>): Promise<Wishlist | undefined> {
    const safeUpdates = { ...updates };
    if (safeUpdates.goal_amount !== undefined) {
      safeUpdates.goal_amount = safeUpdates.goal_amount.toString() as any;
    }
    const result = await db.update(wishlists).set(safeUpdates).where(eq(wishlists.id, id)).returning();
    return result[0];
  }

  async updateWishlistRaisedAmount(id: string, amount: number): Promise<void> {
    await db.update(wishlists)
      .set({ raised_amount: amount.toString() })
      .where(eq(wishlists.id, id));
  }

  // Wishlist Items
  async getWishlistItems(wishlistId: string): Promise<WishlistItem[]> {
    return await db.select().from(wishlist_items)
      .where(eq(wishlist_items.wishlist_id, wishlistId))
      .orderBy(desc(wishlist_items.created_at));
  }

  async getWishlistItemsWithRaisedAmounts(wishlistId: string): Promise<(WishlistItem & { raisedAmount: number, fundedPercentage: number })[]> {
    const items = await db.select().from(wishlist_items)
      .where(eq(wishlist_items.wishlist_id, wishlistId))
      .orderBy(desc(wishlist_items.created_at));

    // Calculate raised amounts for each item
    const itemsWithRaised = await Promise.all(items.map(async (item) => {
      const contributionsResult = await db.select({
        total: sum(contributions.amount)
      })
      .from(contributions)
      .where(and(
        eq(contributions.wishlist_item_id, item.id),
        eq(contributions.payment_status, "completed")
      ));

      const raisedAmount = parseFloat(contributionsResult[0]?.total || "0");
      const itemPrice = parseFloat(item.price);
      const fundedPercentage = itemPrice > 0 ? Math.round((raisedAmount / itemPrice) * 100) : 0;

      return {
        ...item,
        raisedAmount,
        fundedPercentage
      };
    }));

    return itemsWithRaised;
  }

  async createWishlistItem(item: InsertWishlistItem & { wishlist_id: string }): Promise<WishlistItem> {
    const result = await db.insert(wishlist_items).values({
      ...item,
      price: item.price.toString()
    }).returning();
    return result[0];
  }

  async updateWishlistItem(id: string, updates: Partial<InsertWishlistItem>): Promise<WishlistItem | undefined> {
    const safeUpdates = { ...updates };
    if (safeUpdates.price !== undefined) {
      safeUpdates.price = safeUpdates.price.toString() as any;
    }
    const result = await db.update(wishlist_items).set(safeUpdates).where(eq(wishlist_items.id, id)).returning();
    return result[0];
  }

  async deleteWishlistItem(id: string): Promise<void> {
    await db.delete(wishlist_items).where(eq(wishlist_items.id, id));
  }

  // Contributions
  async getContributions(wishlistId: string): Promise<Contribution[]> {
    return await db.select().from(contributions)
      .where(eq(contributions.wishlist_id, wishlistId))
      .orderBy(desc(contributions.created_at));
  }

  async getRecentContributions(wishlistId: string, limit: number = 5): Promise<Contribution[]> {
    return await db.select().from(contributions)
      .where(and(eq(contributions.wishlist_id, wishlistId), eq(contributions.payment_status, "completed")))
      .orderBy(desc(contributions.created_at))
      .limit(limit);
  }

  async getAllContributions(): Promise<Contribution[]> {
    return await db.select().from(contributions)
      .orderBy(desc(contributions.created_at));
  }

  async createContribution(contribution: InsertContribution): Promise<Contribution> {
    const result = await db.insert(contributions).values({
      ...contribution,
      amount: contribution.amount.toString()
    }).returning();
    return result[0];
  }

  async updateContributionStatus(id: string, status: string, providerId?: string): Promise<void> {
    const updates: any = { payment_status: status };
    if (providerId) {
      updates.provider_id = providerId;
    }
    await db.update(contributions).set(updates).where(eq(contributions.id, id));
  }

  async getContributionsByStatus(status: string): Promise<Contribution[]> {
    return await db.select().from(contributions)
      .where(eq(contributions.payment_status, status))
      .orderBy(desc(contributions.created_at));
  }
}

export const storage = new DatabaseStorage();
