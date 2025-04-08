import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import session from "express-session";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import MemoryStore from "memorystore";
import { 
  insertUserSchema,
  insertCoupleSchema,
  insertWeddingSchema,
  insertTimelineEventSchema,
  insertCalendarEventSchema,
  insertMessageTemplateSchema,
  insertMessageSchema,
  insertDocumentSchema,
  insertBannsAttendanceSchema,
  insertAttendeeSchema,
  loginSchema,
  coupleOnboardingSchema,
} from "@shared/schema";
import { ZodError } from "zod";
import { fromZodError } from "zod-validation-error";
import { sendTimelineEventNotification, sendStoredMessage, checkAndSendTimelineEventReminders } from "./services/email";
import calendarRoutes from "./routes/calendar-routes";

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup session
  const MemoryStoreSession = MemoryStore(session);
  
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "wedding-manager-secret",
      resave: false,
      saveUninitialized: false,
      store: new MemoryStoreSession({
        checkPeriod: 86400000, // prune expired entries every 24h
      }),
      cookie: {
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        secure: process.env.NODE_ENV === "production",
      },
    })
  );
  
  // Setup passport
  app.use(passport.initialize());
  app.use(passport.session());
  
  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const user = await storage.getUserByUsername(username);
        if (!user) {
          return done(null, false, { message: "Incorrect username" });
        }
        if (user.password !== password) {
          return done(null, false, { message: "Incorrect password" });
        }
        return done(null, user);
      } catch (err) {
        return done(err);
      }
    })
  );
  
  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });
  
  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (err) {
      done(err);
    }
  });
  
  // Middleware to validate the request body against a schema
  const validateSchema = (schema: any) => {
    return (req: Request, res: Response, next: () => void) => {
      try {
        schema.parse(req.body);
        next();
      } catch (error) {
        if (error instanceof ZodError) {
          const validationError = fromZodError(error);
          res.status(400).json({ message: validationError.message, errors: error.format() });
        } else {
          res.status(400).json({ message: "Invalid request body" });
        }
      }
    };
  };
  
  // Middleware to check if the user is authenticated
  const isAuthenticated = (req: Request, res: Response, next: () => void) => {
    if (req.isAuthenticated()) {
      return next();
    }
    res.status(401).json({ message: "Unauthorized" });
  };
  
  // Middleware to check if the user is an admin
  const isAdmin = (req: Request, res: Response, next: () => void) => {
    if (req.isAuthenticated() && req.user && (req.user as any).role === "admin") {
      return next();
    }
    res.status(403).json({ message: "Forbidden" });
  };
  
  // Authentication routes
  app.post(
    "/api/auth/login",
    validateSchema(loginSchema),
    passport.authenticate("local"),
    (req, res) => {
      res.json({ user: req.user });
    }
  );
  
  app.post("/api/auth/logout", (req, res) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ message: "Error logging out" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });
  
  app.get("/api/auth/session", (req, res) => {
    if (req.isAuthenticated()) {
      res.json({ authenticated: true, user: req.user });
    } else {
      res.json({ authenticated: false });
    }
  });
  
  // Couple onboarding
  app.post(
    "/api/onboarding",
    validateSchema(coupleOnboardingSchema),
    async (req, res) => {
      try {
        const formData = req.body;
        
        // Create user
        const user = await storage.createUser({
          username: formData.username,
          password: formData.password,
          email: formData.email,
          fullName: formData.fullName,
          role: "couple",
        });
        
        // Create couple
        const couple = await storage.createCouple({
          userId: user.id,
          partner1Name: formData.partner1Name,
          partner1Email: formData.partner1Email,
          partner1Phone: formData.partner1Phone || "",
          partner1Address: formData.partner1Address || "",
          partner2Name: formData.partner2Name,
          partner2Email: formData.partner2Email,
          partner2Phone: formData.partner2Phone || "",
          partner2Address: formData.partner2Address || "",
        });
        
        // Create wedding
        const wedding = await storage.createWedding({
          coupleId: couple.id,
          weddingDate: formData.weddingDate,
          weddingTime: formData.weddingTime,
          location: formData.location,
          officiant: formData.officiant || "",
          status: "new",
          route: formData.route,
          music: formData.music || "",
          flowers: formData.flowers,
          bells: formData.bells,
          receptionAtVenue: formData.receptionAtVenue,
          notes: formData.notes || "",
        });
        
        // Create initial timeline events based on the route
        if (formData.route === "residency") {
          await createResidencyTimelineEvents(wedding.id, formData.weddingDate);
        } else {
          await createBannsTimelineEvents(wedding.id, formData.weddingDate);
        }
        
        res.status(201).json({
          message: "Onboarding completed successfully",
          user,
          couple,
          wedding,
        });
      } catch (error) {
        res.status(500).json({ message: "Error creating account", error });
      }
    }
  );
  
  // Wedding routes
  app.get("/api/weddings", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      
      // If admin, get all weddings
      if (user.role === "admin") {
        const weddings = await storage.getAllWeddings();
        
        // Map to include couple details
        const weddingsWithCouples = await Promise.all(
          weddings.map(async (wedding) => {
            const couple = await storage.getCouple(wedding.coupleId);
            return { ...wedding, couple };
          })
        );
        
        res.json(weddingsWithCouples);
      } else {
        // For couples, get only their weddings
        const couple = await storage.getCoupleByUserId(user.id);
        if (!couple) {
          return res.status(404).json({ message: "Couple not found" });
        }
        
        const weddings = await storage.getWeddingsByCoupleId(couple.id);
        res.json(weddings);
      }
    } catch (error) {
      res.status(500).json({ message: "Error retrieving weddings", error });
    }
  });
  
  app.get("/api/weddings/:id", isAuthenticated, async (req, res) => {
    try {
      const weddingId = parseInt(req.params.id);
      const wedding = await storage.getWeddingWithDetails(weddingId);
      
      if (!wedding) {
        return res.status(404).json({ message: "Wedding not found" });
      }
      
      const user = req.user as any;
      
      // If the user is not an admin, ensure they can only access their own weddings
      if (user.role !== "admin") {
        const couple = await storage.getCoupleByUserId(user.id);
        if (!couple || couple.id !== wedding.coupleId) {
          return res.status(403).json({ message: "You don't have permission to view this wedding" });
        }
      }
      
      res.json(wedding);
    } catch (error) {
      res.status(500).json({ message: "Error retrieving wedding", error });
    }
  });
  
  app.post(
    "/api/weddings",
    isAdmin,
    validateSchema(insertWeddingSchema),
    async (req, res) => {
      try {
        const wedding = await storage.createWedding(req.body);
        res.status(201).json(wedding);
      } catch (error) {
        res.status(500).json({ message: "Error creating wedding", error });
      }
    }
  );
  
  app.patch(
    "/api/weddings/:id",
    isAuthenticated,
    async (req, res) => {
      try {
        const weddingId = parseInt(req.params.id);
        const wedding = await storage.getWedding(weddingId);
        
        if (!wedding) {
          return res.status(404).json({ message: "Wedding not found" });
        }
        
        const user = req.user as any;
        
        // If the user is not an admin, ensure they can only update their own weddings
        if (user.role !== "admin") {
          const couple = await storage.getCoupleByUserId(user.id);
          if (!couple || couple.id !== wedding.coupleId) {
            return res.status(403).json({ message: "You don't have permission to update this wedding" });
          }
        }
        
        const updatedWedding = await storage.updateWedding(weddingId, req.body);
        res.json(updatedWedding);
      } catch (error) {
        res.status(500).json({ message: "Error updating wedding", error });
      }
    }
  );
  
  app.delete("/api/weddings/:id", isAdmin, async (req, res) => {
    try {
      const weddingId = parseInt(req.params.id);
      const result = await storage.deleteWedding(weddingId);
      
      if (!result) {
        return res.status(404).json({ message: "Wedding not found" });
      }
      
      res.json({ message: "Wedding deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Error deleting wedding", error });
    }
  });
  
  // Timeline events routes
  app.get("/api/weddings/:weddingId/timeline", isAuthenticated, async (req, res) => {
    try {
      const weddingId = parseInt(req.params.weddingId);
      const wedding = await storage.getWedding(weddingId);
      
      if (!wedding) {
        return res.status(404).json({ message: "Wedding not found" });
      }
      
      const user = req.user as any;
      
      // If the user is not an admin, ensure they can only access their own weddings
      if (user.role !== "admin") {
        const couple = await storage.getCoupleByUserId(user.id);
        if (!couple || couple.id !== wedding.coupleId) {
          return res.status(403).json({ message: "You don't have permission to view this timeline" });
        }
      }
      
      const events = await storage.getTimelineEventsByWeddingId(weddingId);
      res.json(events);
    } catch (error) {
      res.status(500).json({ message: "Error retrieving timeline events", error });
    }
  });
  
  app.post(
    "/api/weddings/:weddingId/timeline",
    isAdmin,
    validateSchema(insertTimelineEventSchema),
    async (req, res) => {
      try {
        const weddingId = parseInt(req.params.weddingId);
        const wedding = await storage.getWedding(weddingId);
        
        if (!wedding) {
          return res.status(404).json({ message: "Wedding not found" });
        }
        
        const timelineEvent = await storage.createTimelineEvent({
          ...req.body,
          weddingId,
        });
        
        res.status(201).json(timelineEvent);
      } catch (error) {
        res.status(500).json({ message: "Error creating timeline event", error });
      }
    }
  );
  
  app.patch(
    "/api/timeline/:id",
    isAuthenticated,
    async (req, res) => {
      try {
        const eventId = parseInt(req.params.id);
        const timelineEvent = await storage.getTimelineEvent(eventId);
        
        if (!timelineEvent) {
          return res.status(404).json({ message: "Timeline event not found" });
        }
        
        const user = req.user as any;
        
        // If user is not an admin, check if they can access this event
        if (user.role !== "admin") {
          // First get the wedding
          const wedding = await storage.getWedding(timelineEvent.weddingId);
          
          if (!wedding) {
            return res.status(404).json({ message: "Wedding not found" });
          }
          
          // Check if the user is associated with this wedding
          const couple = await storage.getCoupleByUserId(user.id);
          
          if (!couple || couple.id !== wedding.coupleId) {
            return res.status(403).json({ message: "You don't have permission to update this event" });
          }
        }
        
        const updatedEvent = await storage.updateTimelineEvent(eventId, req.body);
        
        // Update the next event to "current" status if current event is being completed
        if (req.body.status === "completed") {
          // Get all timeline events for this wedding
          const events = await storage.getTimelineEventsByWeddingId(timelineEvent.weddingId);
          
          // Sort by date
          const sortedEvents = events.sort((a, b) => 
            new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime()
          );
          
          // Find the next pending event
          const nextEvent = sortedEvents.find(event => 
            event.status === "pending" && 
            new Date(event.eventDate).getTime() > new Date().getTime()
          );
          
          // Update the next event to "current" status
          if (nextEvent) {
            await storage.updateTimelineEvent(nextEvent.id, { status: "current" });
          }
        }
        
        res.json(updatedEvent);
      } catch (error) {
        res.status(500).json({ message: "Error updating timeline event", error });
      }
    }
  );
  
  // Message templates routes
  app.get("/api/message-templates", isAuthenticated, async (_req, res) => {
    try {
      const templates = await storage.getAllMessageTemplates();
      res.json(templates);
    } catch (error) {
      res.status(500).json({ message: "Error retrieving message templates", error });
    }
  });
  
  app.post(
    "/api/message-templates",
    isAdmin,
    validateSchema(insertMessageTemplateSchema),
    async (req, res) => {
      try {
        const template = await storage.createMessageTemplate(req.body);
        res.status(201).json(template);
      } catch (error) {
        res.status(500).json({ message: "Error creating message template", error });
      }
    }
  );
  
  app.patch(
    "/api/message-templates/:id",
    isAdmin,
    async (req, res) => {
      try {
        const templateId = parseInt(req.params.id);
        const updatedTemplate = await storage.updateMessageTemplate(templateId, req.body);
        
        if (!updatedTemplate) {
          return res.status(404).json({ message: "Message template not found" });
        }
        
        res.json(updatedTemplate);
      } catch (error) {
        res.status(500).json({ message: "Error updating message template", error });
      }
    }
  );
  
  app.delete("/api/message-templates/:id", isAdmin, async (req, res) => {
    try {
      const templateId = parseInt(req.params.id);
      const result = await storage.deleteMessageTemplate(templateId);
      
      if (!result) {
        return res.status(404).json({ message: "Message template not found" });
      }
      
      res.json({ message: "Message template deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Error deleting message template", error });
    }
  });
  
  // Messages routes
  app.get("/api/couples/:coupleId/messages", isAuthenticated, async (req, res) => {
    try {
      const coupleId = parseInt(req.params.coupleId);
      const user = req.user as any;
      
      // If the user is not an admin, ensure they can only access their own messages
      if (user.role !== "admin") {
        const couple = await storage.getCoupleByUserId(user.id);
        if (!couple || couple.id !== coupleId) {
          return res.status(403).json({ message: "You don't have permission to view these messages" });
        }
      }
      
      const messages = await storage.getMessagesByCoupleId(coupleId);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Error retrieving messages", error });
    }
  });
  
  app.post(
    "/api/couples/:coupleId/messages",
    isAdmin,
    validateSchema(insertMessageSchema),
    async (req, res) => {
      try {
        const coupleId = parseInt(req.params.coupleId);
        
        const message = await storage.createMessage({
          ...req.body,
          coupleId,
        });
        
        res.status(201).json(message);
      } catch (error) {
        res.status(500).json({ message: "Error creating message", error });
      }
    }
  );
  
  // Helper functions for timeline events
  async function createResidencyTimelineEvents(weddingId: number, weddingDate: Date | string) {
    // Convert to JavaScript Date to manipulate
    const weddingDay = new Date(weddingDate);
    
    // Initial Meeting (2 months before)
    const initialMeetingDate = new Date(weddingDay);
    initialMeetingDate.setMonth(weddingDay.getMonth() - 2);
    await storage.createTimelineEvent({
      weddingId,
      title: "Initial Meeting",
      description: "Discuss initial wedding requirements and confirm date.",
      eventDate: initialMeetingDate.toISOString(),
      status: "pending",
      reminderSent: false,
    });
    
    // Documents Submission (6 weeks before)
    const documentsDate = new Date(weddingDay);
    documentsDate.setDate(weddingDay.getDate() - 42);
    await storage.createTimelineEvent({
      weddingId,
      title: "Documents Submission",
      description: "ID documents and residency proof to be received.",
      eventDate: documentsDate.toISOString(),
      status: "pending",
      reminderSent: false,
    });
    
    // Planning Meeting (1 month before)
    const planningDate = new Date(weddingDay);
    planningDate.setMonth(weddingDay.getMonth() - 1);
    await storage.createTimelineEvent({
      weddingId,
      title: "Planning Meeting",
      description: "Finalize order of service and music selections.",
      eventDate: planningDate.toISOString(),
      status: "pending",
      reminderSent: false,
    });
    
    // Final Meeting (2 weeks before)
    const finalMeetingDate = new Date(weddingDay);
    finalMeetingDate.setDate(weddingDay.getDate() - 14);
    await storage.createTimelineEvent({
      weddingId,
      title: "Final Meeting",
      description: "Final review of ceremony details and rehearsal.",
      eventDate: finalMeetingDate.toISOString(),
      status: "pending",
      reminderSent: false,
    });
    
    // Wedding Day
    await storage.createTimelineEvent({
      weddingId,
      title: "Wedding Day",
      description: "Ceremony at the designated location.",
      eventDate: weddingDay.toISOString(),
      status: "pending",
      reminderSent: false,
    });
    
    // Certificate Issuance (1 day after)
    const certificateDate = new Date(weddingDay);
    certificateDate.setDate(weddingDay.getDate() + 1);
    await storage.createTimelineEvent({
      weddingId,
      title: "Certificate Issuance",
      description: "Marriage certificate to be issued and registered.",
      eventDate: certificateDate.toISOString(),
      status: "pending",
      reminderSent: false,
    });
  }
  
  async function createBannsTimelineEvents(weddingId: number, weddingDate: Date | string) {
    // Convert to JavaScript Date to manipulate
    const weddingDay = new Date(weddingDate);
    
    // Initial Meeting (3 months before)
    const initialMeetingDate = new Date(weddingDay);
    initialMeetingDate.setMonth(weddingDay.getMonth() - 3);
    await storage.createTimelineEvent({
      weddingId,
      title: "Initial Meeting",
      description: "Discuss initial wedding requirements and confirm date.",
      eventDate: initialMeetingDate.toISOString(),
      status: "pending",
      reminderSent: false,
    });
    
    // First Banns Reading (3 Sundays before)
    const firstBannsDate = new Date(weddingDay);
    firstBannsDate.setDate(weddingDay.getDate() - 21);
    await storage.createTimelineEvent({
      weddingId,
      title: "First Banns Reading",
      description: "First public announcement of the marriage.",
      eventDate: firstBannsDate.toISOString(),
      status: "pending",
      reminderSent: false,
    });
    
    // Second Banns Reading (2 Sundays before)
    const secondBannsDate = new Date(weddingDay);
    secondBannsDate.setDate(weddingDay.getDate() - 14);
    await storage.createTimelineEvent({
      weddingId,
      title: "Second Banns Reading",
      description: "Second public announcement of the marriage.",
      eventDate: secondBannsDate.toISOString(),
      status: "pending",
      reminderSent: false,
    });
    
    // Third Banns Reading (1 Sunday before)
    const thirdBannsDate = new Date(weddingDay);
    thirdBannsDate.setDate(weddingDay.getDate() - 7);
    await storage.createTimelineEvent({
      weddingId,
      title: "Third Banns Reading",
      description: "Final public announcement of the marriage.",
      eventDate: thirdBannsDate.toISOString(),
      status: "pending",
      reminderSent: false,
    });
    
    // Final Meeting (3 days before)
    const finalMeetingDate = new Date(weddingDay);
    finalMeetingDate.setDate(weddingDay.getDate() - 3);
    await storage.createTimelineEvent({
      weddingId,
      title: "Final Meeting",
      description: "Final review of ceremony details and rehearsal.",
      eventDate: finalMeetingDate.toISOString(),
      status: "pending",
      reminderSent: false,
    });
    
    // Wedding Day
    await storage.createTimelineEvent({
      weddingId,
      title: "Wedding Day",
      description: "Ceremony at the designated location.",
      eventDate: weddingDay.toISOString(),
      status: "pending",
      reminderSent: false,
    });
    
    // Certificate Issuance (1 day after)
    const certificateDate = new Date(weddingDay);
    certificateDate.setDate(weddingDay.getDate() + 1);
    await storage.createTimelineEvent({
      weddingId,
      title: "Certificate Issuance",
      description: "Marriage certificate to be issued and registered.",
      eventDate: certificateDate.toISOString(),
      status: "pending",
      reminderSent: false,
    });
  }
  
  // Document routes
  app.get("/api/weddings/:weddingId/documents", isAuthenticated, async (req, res) => {
    try {
      const weddingId = parseInt(req.params.weddingId);
      const wedding = await storage.getWedding(weddingId);
      
      if (!wedding) {
        return res.status(404).json({ message: "Wedding not found" });
      }
      
      const user = req.user as any;
      
      // If the user is not an admin, ensure they can only access their own weddings
      if (user.role !== "admin") {
        const couple = await storage.getCoupleByUserId(user.id);
        if (!couple || couple.id !== wedding.coupleId) {
          return res.status(403).json({ message: "You don't have permission to view these documents" });
        }
      }
      
      const documents = await storage.getDocumentsByWeddingId(weddingId);
      res.json(documents);
    } catch (error) {
      res.status(500).json({ message: "Error retrieving documents", error });
    }
  });
  
  app.post("/api/weddings/:weddingId/documents", isAuthenticated, async (req, res) => {
    try {
      const weddingId = parseInt(req.params.weddingId);
      const wedding = await storage.getWedding(weddingId);
      
      if (!wedding) {
        return res.status(404).json({ message: "Wedding not found" });
      }
      
      const user = req.user as any;
      
      // If the user is not an admin, ensure they can only add documents to their own weddings
      if (user.role !== "admin") {
        const couple = await storage.getCoupleByUserId(user.id);
        if (!couple || couple.id !== wedding.coupleId) {
          return res.status(403).json({ message: "You don't have permission to add documents to this wedding" });
        }
      }
      
      // Validate the document data
      try {
        insertDocumentSchema.parse({
          ...req.body,
          weddingId
        });
      } catch (error) {
        if (error instanceof ZodError) {
          const validationError = fromZodError(error);
          return res.status(400).json({ message: validationError.message, errors: error.format() });
        }
        return res.status(400).json({ message: "Invalid document data" });
      }
      
      const document = await storage.createDocument({
        ...req.body,
        weddingId
      });
      
      res.status(201).json(document);
    } catch (error) {
      res.status(500).json({ message: "Error uploading document", error });
    }
  });
  
  app.delete("/api/documents/:id", isAuthenticated, async (req, res) => {
    try {
      const documentId = parseInt(req.params.id);
      const document = await storage.getDocument(documentId);
      
      if (!document) {
        return res.status(404).json({ message: "Document not found" });
      }
      
      const user = req.user as any;
      
      // If the user is not an admin, ensure they can only delete their own documents
      if (user.role !== "admin") {
        const wedding = await storage.getWedding(document.weddingId);
        if (!wedding) {
          return res.status(404).json({ message: "Wedding not found" });
        }
        
        const couple = await storage.getCoupleByUserId(user.id);
        if (!couple || couple.id !== wedding.coupleId) {
          return res.status(403).json({ message: "You don't have permission to delete this document" });
        }
      }
      
      const result = await storage.deleteDocument(documentId);
      
      if (!result) {
        return res.status(404).json({ message: "Document not found" });
      }
      
      res.json({ message: "Document deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Error deleting document", error });
    }
  });

  // Initialize mock data for testing
  async function initializeMockData() {
    try {
      // Create admin user if it doesn't exist
      let adminUser = await storage.getUserByUsername("admin");
      if (!adminUser) {
        adminUser = await storage.createUser({
          username: "admin",
          password: "admin123",
          email: "admin@weddingmanager.com",
          fullName: "Admin User",
          role: "admin",
        });
      }

      // Create 5 test couples with weddings
      for (let i = 1; i <= 5; i++) {
        // Create couple user
        const username = `couple${i}`;
        let coupleUser = await storage.getUserByUsername(username);
        
        if (!coupleUser) {
          coupleUser = await storage.createUser({
            username,
            password: "password123",
            email: `couple${i}@example.com`,
            fullName: `Couple ${i} User`,
            role: "couple",
          });
          
          // Create couple
          const couple = await storage.createCouple({
            userId: coupleUser.id,
            partner1Name: `Partner ${i}A Smith`,
            partner1Email: `partner${i}a@example.com`,
            partner1Phone: `+44 7700 90000${i}`,
            partner1Address: `${i}0 Main Street, London, UK`,
            partner2Name: `Partner ${i}B Jones`,
            partner2Email: `partner${i}b@example.com`,
            partner2Phone: `+44 7700 80000${i}`,
            partner2Address: `${i}2 Main Street, London, UK`,
          });
          
          // Create wedding with different statuses
          const today = new Date();
          const weddingDate = new Date();
          
          // Spread weddings across the next 6 months
          weddingDate.setMonth(today.getMonth() + i);
          
          // Vary wedding statuses
          let status: "new" | "planning" | "confirmed" | "completed" | "cancelled";
          if (i === 1) status = "new";
          else if (i === 2) status = "planning";
          else if (i === 3) status = "confirmed";
          else if (i === 4) status = "completed";
          else status = "planning";
          
          // Alternate between routes
          const route = i % 2 === 0 ? "residency" : "banns";
          
          const wedding = await storage.createWedding({
            coupleId: couple.id,
            weddingDate: weddingDate.toISOString(),
            weddingTime: "14:00",
            location: `St. Mary's Church ${i}`,
            officiant: i % 2 === 0 ? "Rev. Johnson" : "Rev. Williams",
            status,
            route,
            music: i % 2 === 0 ? "Traditional organ" : "String quartet",
            flowers: i % 2 === 0,
            bells: i % 3 === 0,
            receptionAtVenue: i % 2 === 1,
            notes: `Special notes for wedding ${i}`,
          });
          
          // Create timeline events based on route
          if (route === "residency") {
            await createResidencyTimelineEvents(wedding.id, weddingDate);
          } else {
            await createBannsTimelineEvents(wedding.id, weddingDate);
          }
          
          // Add sample documents for each wedding
          const documentTypes = ["id", "certificate", "contract", "application"];
          const documentNames = ["ID Document", "Birth Certificate", "Marriage Contract", "Wedding Application"];
          
          for (let j = 0; j < 2; j++) {
            const docType = documentTypes[Math.floor(Math.random() * documentTypes.length)];
            const docName = documentNames[Math.floor(Math.random() * documentNames.length)];
            
            await storage.createDocument({
              weddingId: wedding.id,
              name: `${docName} ${j+1}`,
              type: docType,
              content: {
                fileType: "application/pdf",
                fileName: `${docName.toLowerCase().replace(/\s/g, "_")}_${j+1}.pdf`,
                fileSize: Math.floor(Math.random() * 5000000) + 100000, // Random size between 100KB and 5MB
                uploadDate: new Date().toISOString(),
                description: `Sample ${docName} for wedding ${i}`,
                uploadedBy: "System",
              },
            });
          }
        }
      }
      
      console.log("Mock data initialized successfully");
    } catch (error) {
      console.error("Error initializing mock data:", error);
    }
  }

  // Initialize mock data
  await initializeMockData();
  
  // Import and initialize calendar data
  const { initializeCalendarData } = await import("./init-calendar-data");
  await initializeCalendarData();
  
  // Register Calendar routes
  app.use("/api", calendarRoutes);
  
  // Email notification routes
  
  // Send email notification for a timeline event
  app.post("/api/timeline/:id/send-notification", isAdmin, async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const event = await storage.getTimelineEvent(eventId);
      
      if (!event) {
        return res.status(404).json({ message: "Timeline event not found" });
      }
      
      const success = await sendTimelineEventNotification(event);
      
      if (success) {
        // Update the event to mark reminder as sent
        await storage.updateTimelineEvent(eventId, {
          reminderSent: true,
        });
        
        res.json({ success: true, message: "Notification sent successfully" });
      } else {
        res.status(500).json({ success: false, message: "Failed to send notification" });
      }
    } catch (error) {
      console.error("Error sending timeline notification:", error);
      res.status(500).json({ success: false, message: "Error sending notification", error });
    }
  });
  
  // Send stored message
  app.post("/api/messages/:id/send", isAdmin, async (req, res) => {
    try {
      const messageId = parseInt(req.params.id);
      const message = await storage.getMessage(messageId);
      
      if (!message) {
        return res.status(404).json({ message: "Message not found" });
      }
      
      const success = await sendStoredMessage(message);
      
      if (success) {
        res.json({ success: true, message: "Message sent successfully" });
      } else {
        res.status(500).json({ success: false, message: "Failed to send message" });
      }
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({ success: false, message: "Error sending message", error });
    }
  });
  
  // Manually trigger check for upcoming timeline events and send notifications
  app.post("/api/notifications/send-reminders", isAdmin, async (req, res) => {
    try {
      await checkAndSendTimelineEventReminders();
      res.json({ success: true, message: "Reminders check completed" });
    } catch (error) {
      console.error("Error checking and sending reminders:", error);
      res.status(500).json({ success: false, message: "Error sending reminders", error });
    }
  });
  
  // BannsAttendance routes
  app.get("/api/weddings/:weddingId/banns-attendance", isAuthenticated, async (req, res) => {
    try {
      const weddingId = parseInt(req.params.weddingId);
      const wedding = await storage.getWedding(weddingId);
      
      if (!wedding) {
        return res.status(404).json({ message: "Wedding not found" });
      }
      
      // Only allow banns route weddings
      if (wedding.route !== 'banns') {
        return res.status(400).json({ message: "This wedding does not follow the banns route" });
      }
      
      const user = req.user as any;
      
      // If the user is not an admin, ensure they can only access their own weddings
      if (user.role !== "admin") {
        const couple = await storage.getCoupleByUserId(user.id);
        if (!couple || couple.id !== wedding.coupleId) {
          return res.status(403).json({ message: "You don't have permission to view banns attendance" });
        }
      }
      
      const attendanceRecords = await storage.getBannsAttendanceByWeddingId(weddingId);
      
      // For each attendance record, get the attendees
      const attendanceWithAttendees = await Promise.all(
        attendanceRecords.map(async (record) => {
          const attendees = await storage.getAttendeesByBannsAttendanceId(record.id);
          return {
            ...record,
            attendeesList: attendees,
          };
        })
      );
      
      res.json(attendanceWithAttendees);
    } catch (error) {
      res.status(500).json({ message: "Error retrieving banns attendance records", error });
    }
  });
  
  app.post(
    "/api/weddings/:weddingId/banns-attendance",
    isAdmin,
    validateSchema(insertBannsAttendanceSchema),
    async (req, res) => {
      try {
        const weddingId = parseInt(req.params.weddingId);
        const wedding = await storage.getWedding(weddingId);
        
        if (!wedding) {
          return res.status(404).json({ message: "Wedding not found" });
        }
        
        // Only allow banns route weddings
        if (wedding.route !== 'banns') {
          return res.status(400).json({ message: "This wedding does not follow the banns route" });
        }
        
        const bannsAttendance = await storage.createBannsAttendance({
          ...req.body,
          weddingId,
        });
        
        res.status(201).json(bannsAttendance);
      } catch (error) {
        res.status(500).json({ message: "Error creating banns attendance record", error });
      }
    }
  );
  
  app.patch(
    "/api/banns-attendance/:id",
    isAdmin,
    async (req, res) => {
      try {
        const attendanceId = parseInt(req.params.id);
        const updatedAttendance = await storage.updateBannsAttendance(attendanceId, req.body);
        
        if (!updatedAttendance) {
          return res.status(404).json({ message: "Banns attendance record not found" });
        }
        
        res.json(updatedAttendance);
      } catch (error) {
        res.status(500).json({ message: "Error updating banns attendance record", error });
      }
    }
  );
  
  app.delete("/api/banns-attendance/:id", isAdmin, async (req, res) => {
    try {
      const attendanceId = parseInt(req.params.id);
      const result = await storage.deleteBannsAttendance(attendanceId);
      
      if (!result) {
        return res.status(404).json({ message: "Banns attendance record not found" });
      }
      
      res.json({ message: "Banns attendance record deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Error deleting banns attendance record", error });
    }
  });
  
  // Attendees routes
  app.get("/api/banns-attendance/:bannsAttendanceId/attendees", isAuthenticated, async (req, res) => {
    try {
      const bannsAttendanceId = parseInt(req.params.bannsAttendanceId);
      const bannsAttendance = await storage.getBannsAttendance(bannsAttendanceId);
      
      if (!bannsAttendance) {
        return res.status(404).json({ message: "Banns attendance record not found" });
      }
      
      const user = req.user as any;
      
      // If the user is not an admin, ensure they can only access their own wedding's banns attendance
      if (user.role !== "admin") {
        const wedding = await storage.getWedding(bannsAttendance.weddingId);
        if (!wedding) {
          return res.status(404).json({ message: "Related wedding not found" });
        }
        
        const couple = await storage.getCoupleByUserId(user.id);
        if (!couple || couple.id !== wedding.coupleId) {
          return res.status(403).json({ message: "You don't have permission to view these attendees" });
        }
      }
      
      const attendees = await storage.getAttendeesByBannsAttendanceId(bannsAttendanceId);
      res.json(attendees);
    } catch (error) {
      res.status(500).json({ message: "Error retrieving attendees", error });
    }
  });
  
  app.post(
    "/api/banns-attendance/:bannsAttendanceId/attendees",
    isAdmin,
    validateSchema(insertAttendeeSchema),
    async (req, res) => {
      try {
        const bannsAttendanceId = parseInt(req.params.bannsAttendanceId);
        const bannsAttendance = await storage.getBannsAttendance(bannsAttendanceId);
        
        if (!bannsAttendance) {
          return res.status(404).json({ message: "Banns attendance record not found" });
        }
        
        const attendee = await storage.createAttendee({
          ...req.body,
          bannsAttendanceId,
        });
        
        // Update the attendees count in the banns attendance record
        const attendees = await storage.getAttendeesByBannsAttendanceId(bannsAttendanceId);
        await storage.updateBannsAttendance(bannsAttendanceId, {
          attendees: attendees.length,
        });
        
        res.status(201).json(attendee);
      } catch (error) {
        res.status(500).json({ message: "Error adding attendee", error });
      }
    }
  );
  
  app.patch(
    "/api/attendees/:id",
    isAdmin,
    async (req, res) => {
      try {
        const attendeeId = parseInt(req.params.id);
        const updatedAttendee = await storage.updateAttendee(attendeeId, req.body);
        
        if (!updatedAttendee) {
          return res.status(404).json({ message: "Attendee not found" });
        }
        
        res.json(updatedAttendee);
      } catch (error) {
        res.status(500).json({ message: "Error updating attendee", error });
      }
    }
  );
  
  app.delete("/api/attendees/:id", isAdmin, async (req, res) => {
    try {
      const attendeeId = parseInt(req.params.id);
      const attendee = await storage.getAttendee(attendeeId);
      
      if (!attendee) {
        return res.status(404).json({ message: "Attendee not found" });
      }
      
      // Delete the attendee
      const result = await storage.deleteAttendee(attendeeId);
      
      // Update the attendees count in the banns attendance record
      const attendees = await storage.getAttendeesByBannsAttendanceId(attendee.bannsAttendanceId);
      await storage.updateBannsAttendance(attendee.bannsAttendanceId, {
        attendees: attendees.length,
      });
      
      res.json({ message: "Attendee deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Error deleting attendee", error });
    }
  });
  
  const httpServer = createServer(app);
  
  return httpServer;
}
