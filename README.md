# Honeymooners - Honeymoon Fund App

A production-ready Honeyfund-style web application that allows couples to create beautiful fund pages where friends and family can contribute to their honeymoon experiences through secure payments.

## 🚀 Live Demo

**Production URL:** https://your-honeyfund-app.vercel.app
**Example Wishlist:** https://your-honeyfund-app.vercel.app/wishlist/john-jane-bali-adventure

## 🔑 Test Credentials

**Admin/Test User:**
- Email: test@honeyfund.com
- Password: password123

## ✨ Features

- **User Authentication**: Secure signup/login with session-based auth
- **Dashboard Management**: Create and manage honeymoon funds with items
- **Public Wishlist Pages**: Beautiful, shareable fund pages with progress tracking
- **Dual Payment Options**: Stripe Checkout and PayPal integration
- **Image Uploads**: Supabase Storage integration for hero images and item photos
- **Contributions Tracking**: Real-time progress updates and contributor lists
- **Admin Panel**: View all contributions and export CSV data
- **QR Code Sharing**: Generate QR codes for easy fund sharing
- **Wix Embedding**: Proper iframe headers for seamless Wix integration
- **Mobile Responsive**: Works perfectly on all devices

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, Shadcn UI
- **Backend**: Node.js, Express, Session-based auth
- **Database**: PostgreSQL with Drizzle ORM
- **Payments**: Stripe API + PayPal SDK
- **Storage**: Supabase Storage for images
- **Deployment**: Vercel
- **Routing**: Wouter (client-side)

## 📋 Database Schema

```sql
-- Users table
users (id, email, name, created_at)

-- Wishlists table  
wishlists (id, owner_user_id, slug, title, story, hero_image_url, goal_amount, raised_amount, currency, created_at)

-- Wishlist items table
wishlist_items (id, wishlist_id, title, description, price, image_url, created_at)

-- Contributions table
contributions (id, wishlist_id, wishlist_item_id, donor_name, donor_email, amount, currency, payment_provider, payment_status, provider_id, created_at)
