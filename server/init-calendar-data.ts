import { storage } from "./storage";

/**
 * Initialize sample calendar data in the database
 * This should be called after the basic mock data is initialized
 */
export async function initializeCalendarData() {
  try {
    // Check if we already have calendar events in the database
    const existingEvents = await storage.getAllCalendarEvents();
    if (existingEvents.length > 0) {
      console.log("Calendar data already exists, skipping initialization");
      return;
    }
    
    // Get the existing wedding to attach calendar events to
    const weddings = await storage.getAllWeddings();
    if (weddings.length === 0) {
      console.log("No weddings found, skipping calendar initialization");
      return;
    }
    
    const wedding = weddings[0]; // Use the first wedding
    
    // Create sample calendar events
    const now = new Date();
    const calendarEvents = [
      {
        title: "Venue Booking Confirmation",
        weddingId: wedding.id,
        startDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3, 10, 0), // 3 days from now, 10:00 AM
        endDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3, 11, 0), // 3 days from now, 11:00 AM
        description: "Confirm booking details with the venue",
        allDay: false,
        googleEventId: null,
      },
      {
        title: "Meeting with Florist",
        weddingId: wedding.id,
        startDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 5, 14, 30), // 5 days from now, 2:30 PM
        endDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 5, 15, 30), // 5 days from now, 3:30 PM
        description: "Discuss floral arrangements and bouquets",
        allDay: false,
        googleEventId: null,
      },
      {
        title: "Wedding Rehearsal",
        weddingId: wedding.id,
        startDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 29, 18, 0), // Day before wedding, 6:00 PM
        endDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 29, 19, 30), // Day before wedding, 7:30 PM
        description: "Wedding rehearsal with the bridal party",
        allDay: false,
        googleEventId: null,
      },
      {
        title: "Wedding Day",
        weddingId: wedding.id,
        startDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 30), // Wedding day
        endDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 30), // Wedding day
        description: "Wedding ceremony and reception",
        allDay: true,
        googleEventId: null,
      },
      {
        title: "Marriage Certificate Application",
        weddingId: wedding.id,
        startDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 35, 10, 0), // 5 days after wedding, 10:00 AM
        endDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 35, 11, 0), // 5 days after wedding, 11:00 AM
        description: "Apply for marriage certificate at local registry",
        allDay: false,
        googleEventId: null,
      },
      {
        title: "Catering Tasting Session",
        weddingId: wedding.id,
        startDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 10, 13, 0), // 10 days from now, 1:00 PM
        endDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 10, 14, 30), // 10 days from now, 2:30 PM
        description: "Menu tasting with the caterer",
        allDay: false,
        googleEventId: null,
      },
      {
        title: "Photographer Meeting",
        weddingId: wedding.id,
        startDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 15, 11, 0), // 15 days from now, 11:00 AM
        endDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 15, 12, 0), // 15 days from now, 12:00 PM
        description: "Discuss photography locations and preferred shots",
        allDay: false,
        googleEventId: null,
      },
    ];
    
    for (const event of calendarEvents) {
      await storage.createCalendarEvent(event);
    }
    
    console.log("Calendar data initialized successfully");
  } catch (error) {
    console.error("Error initializing calendar data:", error);
  }
}