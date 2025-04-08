import { z } from "zod";

// Base type definitions for the application

// Enums
export type UserRole = 'admin' | 'couple';
export type WeddingStatus = 'new' | 'planning' | 'confirmed' | 'completed' | 'cancelled';
export type WeddingRoute = 'residency' | 'banns';
export type MessageType = 'email' | 'sms';
export type MessageStatus = 'draft' | 'sent' | 'read' | 'failed';
export type TimelineStatus = 'pending' | 'current' | 'completed';

// User
export interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: UserRole;
  phone?: string;
  createdAt: string;
}

// Couple
export interface Couple {
  id: number;
  userId: number;
  partner1Name: string;
  partner1Email: string;
  partner1Phone?: string;
  partner1Address?: string;
  partner2Name: string;
  partner2Email: string;
  partner2Phone?: string;
  partner2Address?: string;
  createdAt: string;
}

// Wedding
export interface Wedding {
  id: number;
  coupleId: number;
  weddingDate: string;
  weddingTime: string;
  location: string;
  officiant?: string;
  status: WeddingStatus;
  route: WeddingRoute;
  music?: string;
  flowers: boolean;
  bells: boolean;
  receptionAtVenue: boolean;
  notes?: string;
  createdAt: string;
  couple?: Couple;
}

// Message Template
export interface MessageTemplate {
  id: number;
  name: string;
  subject: string;
  content: string;
  createdAt: string;
}

// Message
export interface Message {
  id: number;
  coupleId: number;
  subject: string;
  content: string;
  type: MessageType;
  status: MessageStatus;
  sentAt?: string;
  createdAt: string;
}

// Timeline Event
export interface TimelineEvent {
  id: number;
  weddingId: number;
  title: string;
  description?: string;
  eventDate: string;
  status: TimelineStatus;
  reminderSent: boolean;
  createdAt: string;
}

// Calendar Event
export interface CalendarEvent {
  id: number;
  weddingId: number;
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  allDay: boolean;
  googleEventId?: string;
  createdAt: string;
}

// Document
export interface Document {
  id: number;
  weddingId: number;
  name: string;
  type: string;
  content: any;
  createdAt: string;
}

// Validation Schemas
export const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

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

export type Login = z.infer<typeof loginSchema>;
export type CoupleOnboarding = z.infer<typeof coupleOnboardingSchema>;
