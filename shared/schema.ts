import { pgTable, text, serial, integer, boolean, timestamp, date, json, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Enums
export const userRoleEnum = pgEnum('user_role', ['admin', 'couple']);
export const weddingStatusEnum = pgEnum('wedding_status', ['new', 'planning', 'confirmed', 'completed', 'cancelled']);
export const weddingRouteEnum = pgEnum('wedding_route', ['residency', 'banns']);
export const messageTypeEnum = pgEnum('message_type', ['email', 'sms']);
export const messageStatusEnum = pgEnum('message_status', ['draft', 'sent', 'read', 'failed']);
export const timelineStatusEnum = pgEnum('timeline_status', ['pending', 'current', 'completed']);
export const attendanceStatusEnum = pgEnum('attendance_status', ['present', 'absent', 'unknown']);

// Users table
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email").notNull(),
  fullName: text("full_name").notNull(),
  role: userRoleEnum("role").notNull().default('couple'),
  phone: text("phone"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Couples table
export const couples = pgTable("couples", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  partner1Name: text("partner1_name").notNull(),
  partner1Email: text("partner1_email").notNull(),
  partner1Phone: text("partner1_phone"),
  partner1Address: text("partner1_address"),
  partner2Name: text("partner2_name").notNull(),
  partner2Email: text("partner2_email").notNull(),
  partner2Phone: text("partner2_phone"),
  partner2Address: text("partner2_address"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Weddings table
export const weddings = pgTable("weddings", {
  id: serial("id").primaryKey(),
  coupleId: integer("couple_id").references(() => couples.id).notNull(),
  weddingDate: date("wedding_date").notNull(),
  weddingTime: text("wedding_time").notNull(),
  location: text("location").notNull(),
  officiant: text("officiant"),
  status: weddingStatusEnum("status").notNull().default('new'),
  route: weddingRouteEnum("route").notNull(),
  music: text("music"),
  flowers: boolean("flowers").default(false),
  bells: boolean("bells").default(false),
  receptionAtVenue: boolean("reception_at_venue").default(false),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Message templates
export const messageTemplates = pgTable("message_templates", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  subject: text("subject").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Messages
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  coupleId: integer("couple_id").references(() => couples.id).notNull(),
  subject: text("subject").notNull(),
  content: text("content").notNull(),
  type: messageTypeEnum("type").notNull().default('email'),
  status: messageStatusEnum("status").notNull().default('draft'),
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Timeline events
export const timelineEvents = pgTable("timeline_events", {
  id: serial("id").primaryKey(),
  weddingId: integer("wedding_id").references(() => weddings.id).notNull(),
  title: text("title").notNull(),
  description: text("description"),
  eventDate: date("event_date").notNull(),
  status: timelineStatusEnum("status").notNull().default('pending'),
  reminderSent: boolean("reminder_sent").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Calendar events
export const calendarEvents = pgTable("calendar_events", {
  id: serial("id").primaryKey(),
  weddingId: integer("wedding_id").references(() => weddings.id).notNull(),
  title: text("title").notNull(),
  description: text("description"),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  allDay: boolean("all_day").default(false),
  googleEventId: text("google_event_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Documents
export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  weddingId: integer("wedding_id").references(() => weddings.id).notNull(),
  name: text("name").notNull(),
  type: text("type").notNull(),
  content: json("content"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Banns Attendance
export const bannsAttendance = pgTable("banns_attendance", {
  id: serial("id").primaryKey(),
  weddingId: integer("wedding_id").references(() => weddings.id).notNull(),
  readingNumber: integer("reading_number").notNull(), // 1, 2, or 3 for the three banns readings
  readingDate: date("reading_date").notNull(),
  location: text("location").notNull(),
  attendees: integer("attendees").default(0), // Number of attendees
  partner1Status: attendanceStatusEnum("partner1_status").notNull().default('unknown'),
  partner2Status: attendanceStatusEnum("partner2_status").notNull().default('unknown'),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Attendees (people who attended banns readings)
export const attendees = pgTable("attendees", {
  id: serial("id").primaryKey(),
  bannsAttendanceId: integer("banns_attendance_id").references(() => bannsAttendance.id).notNull(),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  relation: text("relation"), // Relation to the couple: "family", "friend", etc.
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertCoupleSchema = createInsertSchema(couples).omit({ id: true, createdAt: true });
export const insertWeddingSchema = createInsertSchema(weddings).omit({ id: true, createdAt: true });
export const insertMessageTemplateSchema = createInsertSchema(messageTemplates).omit({ id: true, createdAt: true });
export const insertMessageSchema = createInsertSchema(messages).omit({ id: true, createdAt: true, sentAt: true });
export const insertTimelineEventSchema = createInsertSchema(timelineEvents).omit({ id: true, createdAt: true });
export const insertCalendarEventSchema = createInsertSchema(calendarEvents).omit({ id: true, createdAt: true });
export const insertDocumentSchema = createInsertSchema(documents).omit({ id: true, createdAt: true });
export const insertBannsAttendanceSchema = createInsertSchema(bannsAttendance).omit({ id: true, createdAt: true });
export const insertAttendeeSchema = createInsertSchema(attendees).omit({ id: true, createdAt: true });

// Form schemas
export const coupleOnboardingSchema = z.object({
  partner1Name: z.string().min(2, "Name is required"),
  partner1Email: z.string().email("Invalid email"),
  partner1Phone: z.string().optional(),
  partner1Address: z.string().optional(),
  partner2Name: z.string().min(2, "Name is required"),
  partner2Email: z.string().email("Invalid email"),
  partner2Phone: z.string().optional(),
  partner2Address: z.string().optional(),
  weddingDate: z.date({
    required_error: "Wedding date is required",
  }),
  weddingTime: z.string().min(1, "Wedding time is required"),
  location: z.string().min(1, "Location is required"),
  officiant: z.string().optional(),
  route: z.enum(['residency', 'banns'], {
    required_error: "Please select a route",
  }),
  music: z.string().optional(),
  flowers: z.boolean().default(false),
  bells: z.boolean().default(false),
  receptionAtVenue: z.boolean().default(false),
  notes: z.string().optional(),
  // For auth
  username: z.string().min(4, "Username must be at least 4 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  email: z.string().email("Invalid email"),
  fullName: z.string().min(2, "Full name is required"),
});

export const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Couple = typeof couples.$inferSelect;
export type InsertCouple = z.infer<typeof insertCoupleSchema>;

export type Wedding = typeof weddings.$inferSelect;
export type InsertWedding = z.infer<typeof insertWeddingSchema>;

export type MessageTemplate = typeof messageTemplates.$inferSelect;
export type InsertMessageTemplate = z.infer<typeof insertMessageTemplateSchema>;

export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;

export type TimelineEvent = typeof timelineEvents.$inferSelect;
export type InsertTimelineEvent = z.infer<typeof insertTimelineEventSchema>;

export type CalendarEvent = typeof calendarEvents.$inferSelect;
export type InsertCalendarEvent = z.infer<typeof insertCalendarEventSchema>;

export type Document = typeof documents.$inferSelect;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;

export type BannsAttendance = typeof bannsAttendance.$inferSelect;
export type InsertBannsAttendance = z.infer<typeof insertBannsAttendanceSchema>;

export type Attendee = typeof attendees.$inferSelect;
export type InsertAttendee = z.infer<typeof insertAttendeeSchema>;

export type CoupleOnboarding = z.infer<typeof coupleOnboardingSchema>;
export type Login = z.infer<typeof loginSchema>;

// For frontend responses
export type WeddingWithDetails = Wedding & {
  couple: Couple;
  timelineEvents: TimelineEvent[];
};
