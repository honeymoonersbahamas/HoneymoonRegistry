import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, numeric, boolean, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  password: text("password").notNull(),
  profile_image_url: text("profile_image_url"),
  created_at: timestamp("created_at").default(sql`now()`).notNull(),
});

export const wishlists = pgTable("wishlists", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  owner_user_id: uuid("owner_user_id").references(() => users.id).notNull(),
  slug: varchar("slug", { length: 100 }).unique().notNull(),
  title: text("title").notNull(),
  story: text("story"),
  hero_image_url: text("hero_image_url"),
  goal_amount: numeric("goal_amount", { precision: 10, scale: 2 }).notNull(),
  raised_amount: numeric("raised_amount", { precision: 10, scale: 2 }).default("0").notNull(),
  currency: varchar("currency", { length: 3 }).default("USD").notNull(),
  created_at: timestamp("created_at").default(sql`now()`).notNull(),
});

export const wishlist_items = pgTable("wishlist_items", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  wishlist_id: uuid("wishlist_id").references(() => wishlists.id, { onDelete: "cascade" }).notNull(),
  title: text("title").notNull(),
  description: text("description"),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  image_url: text("image_url"),
  created_at: timestamp("created_at").default(sql`now()`).notNull(),
});

export const contributions = pgTable("contributions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  wishlist_id: uuid("wishlist_id").references(() => wishlists.id, { onDelete: "cascade" }).notNull(),
  wishlist_item_id: uuid("wishlist_item_id").references(() => wishlist_items.id),
  donor_name: text("donor_name").notNull(),
  donor_email: text("donor_email"),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }).default("USD").notNull(),
  payment_provider: varchar("payment_provider", { length: 20 }).notNull(), // 'stripe' or 'paypal'
  payment_status: varchar("payment_status", { length: 20 }).default("pending").notNull(), // 'pending', 'completed', 'failed'
  provider_id: text("provider_id"), // Stripe payment intent ID or PayPal order ID
  created_at: timestamp("created_at").default(sql`now()`).notNull(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  created_at: true,
});

export const insertWishlistSchema = createInsertSchema(wishlists).omit({
  id: true,
  owner_user_id: true,
  slug: true, // Omit slug since it will be auto-generated
  raised_amount: true,
  created_at: true,
}).extend({
  goal_amount: z.string().transform(val => parseFloat(val)),
  story: z.string().optional().or(z.literal("")).transform(val => val || null),
  hero_image_url: z.string().optional().or(z.literal("")).transform(val => val || null),
});

export const insertWishlistItemSchema = createInsertSchema(wishlist_items).omit({
  id: true,
  wishlist_id: true,
  created_at: true,
}).extend({
  price: z.string().transform(val => parseFloat(val)),
});

export const insertContributionSchema = createInsertSchema(contributions).omit({
  id: true,
  payment_status: true,
  provider_id: true,
  created_at: true,
}).extend({
  amount: z.string().transform(val => parseFloat(val)),
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Wishlist = typeof wishlists.$inferSelect;
export type InsertWishlist = z.infer<typeof insertWishlistSchema>;
export type WishlistItem = typeof wishlist_items.$inferSelect;
export type InsertWishlistItem = z.infer<typeof insertWishlistItemSchema>;
export type Contribution = typeof contributions.$inferSelect;
export type InsertContribution = z.infer<typeof insertContributionSchema>;
