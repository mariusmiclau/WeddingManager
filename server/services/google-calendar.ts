import { google, calendar_v3 } from 'googleapis';
import { CalendarEvent, Wedding } from '@shared/schema';
import { storage } from '../storage';

// Get environment variables
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const GOOGLE_REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/api/google-auth-callback';

interface GoogleCalendarCredentials {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expiry_date: number;
}

// Store user tokens in memory for demo (in real app would be in database)
const userTokens: Record<string, GoogleCalendarCredentials> = {};

/**
 * Get OAuth2 client
 */
function getOAuth2Client() {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    throw new Error('Google Calendar credentials not configured');
  }
  
  return new google.auth.OAuth2(
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI
  );
}

/**
 * Generate authentication URL
 */
export function generateAuthUrl(userId?: string): string {
  try {
    const oauth2Client = getOAuth2Client();
    
    const scopes = [
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/calendar.events',
    ];
    
    return oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
      prompt: 'consent', // Force to always get refresh_token
      state: userId, // Pass userId in state to retrieve in callback
    });
  } catch (error) {
    console.error('Error generating Google Auth URL:', error);
    throw error;
  }
}

/**
 * Handle OAuth callback
 */
export async function handleAuthCallback(code: string, state?: string): Promise<GoogleCalendarCredentials> {
  try {
    const oauth2Client = getOAuth2Client();
    const { tokens } = await oauth2Client.getToken(code);
    
    if (!tokens.access_token) {
      throw new Error('No access token returned');
    }
    
    const credentials: GoogleCalendarCredentials = {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token || '',
      token_type: tokens.token_type || 'Bearer',
      expiry_date: tokens.expiry_date || 0,
    };
    
    // Store user token if state (userId) is provided
    if (state) {
      userTokens[state] = credentials;
    }
    
    return credentials;
  } catch (error) {
    console.error('Error handling Google auth callback:', error);
    throw error;
  }
}

/**
 * Get authenticated calendar client
 */
function getCalendarClient(credentials: GoogleCalendarCredentials): calendar_v3.Calendar {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials(credentials);
  
  return google.calendar({
    version: 'v3',
    auth: oauth2Client,
  });
}

/**
 * Create a calendar event in Google Calendar
 */
export async function createGoogleCalendarEvent(
  credentials: GoogleCalendarCredentials, 
  calendarEvent: CalendarEvent,
  calendarId = 'primary',
  attendees: {email: string}[] = []
): Promise<string> {
  try {
    const calendar = getCalendarClient(credentials);
    
    // Create event
    const event: calendar_v3.Schema$Event = {
      summary: calendarEvent.title,
      description: calendarEvent.description || '',
      start: {
        dateTime: new Date(calendarEvent.startDate).toISOString(),
        timeZone: 'UTC',
      },
      end: {
        dateTime: new Date(calendarEvent.endDate).toISOString(),
        timeZone: 'UTC',
      },
      attendees: attendees.length > 0 ? attendees : undefined,
    };
    
    // If all day event, use date instead of dateTime
    if (calendarEvent.allDay) {
      const startDate = new Date(calendarEvent.startDate);
      const endDate = new Date(calendarEvent.endDate);
      
      // For all-day events, Google requires the date format 'YYYY-MM-DD'
      event.start = {
        date: startDate.toISOString().split('T')[0],
        timeZone: 'UTC',
      };
      
      // For all-day events, Google requires the end date to be the next day
      // Adjust end date for all-day events if it's the same as start date
      if (endDate.toDateString() === startDate.toDateString()) {
        const nextDay = new Date(endDate);
        nextDay.setDate(nextDay.getDate() + 1);
        event.end = {
          date: nextDay.toISOString().split('T')[0],
          timeZone: 'UTC',
        };
      } else {
        event.end = {
          date: endDate.toISOString().split('T')[0],
          timeZone: 'UTC',
        };
      }
    }
    
    const response = await calendar.events.insert({
      calendarId,
      requestBody: event,
      sendUpdates: attendees.length > 0 ? 'all' : 'none',
    });
    
    if (!response.data.id) {
      throw new Error('Failed to create Google Calendar event');
    }
    
    return response.data.id;
  } catch (error) {
    console.error('Error creating Google Calendar event:', error);
    throw error;
  }
}

/**
 * Update a calendar event in Google Calendar
 */
export async function updateGoogleCalendarEvent(
  credentials: GoogleCalendarCredentials,
  calendarEvent: CalendarEvent,
  calendarId = 'primary',
  attendees: {email: string}[] = []
): Promise<string> {
  try {
    if (!calendarEvent.googleEventId) {
      throw new Error('No Google Calendar event ID provided');
    }
    
    const calendar = getCalendarClient(credentials);
    
    // Create event
    const event: calendar_v3.Schema$Event = {
      summary: calendarEvent.title,
      description: calendarEvent.description || '',
      start: {
        dateTime: new Date(calendarEvent.startDate).toISOString(),
        timeZone: 'UTC',
      },
      end: {
        dateTime: new Date(calendarEvent.endDate).toISOString(),
        timeZone: 'UTC',
      },
      attendees: attendees.length > 0 ? attendees : undefined,
    };
    
    // If all day event, use date instead of dateTime
    if (calendarEvent.allDay) {
      const startDate = new Date(calendarEvent.startDate);
      const endDate = new Date(calendarEvent.endDate);
      
      event.start = {
        date: startDate.toISOString().split('T')[0],
        timeZone: 'UTC',
      };
      
      // Adjust end date for all-day events if it's the same as start date
      if (endDate.toDateString() === startDate.toDateString()) {
        const nextDay = new Date(endDate);
        nextDay.setDate(nextDay.getDate() + 1);
        event.end = {
          date: nextDay.toISOString().split('T')[0],
          timeZone: 'UTC',
        };
      } else {
        event.end = {
          date: endDate.toISOString().split('T')[0],
          timeZone: 'UTC',
        };
      }
    }
    
    const response = await calendar.events.update({
      calendarId,
      eventId: calendarEvent.googleEventId,
      requestBody: event,
      sendUpdates: attendees.length > 0 ? 'all' : 'none',
    });
    
    if (!response.data.id) {
      throw new Error('Failed to update Google Calendar event');
    }
    
    return response.data.id;
  } catch (error) {
    console.error('Error updating Google Calendar event:', error);
    throw error;
  }
}

/**
 * Delete a calendar event from Google Calendar
 */
export async function deleteGoogleCalendarEvent(
  credentials: GoogleCalendarCredentials,
  eventId: string,
  calendarId = 'primary'
): Promise<boolean> {
  try {
    const calendar = getCalendarClient(credentials);
    
    await calendar.events.delete({
      calendarId,
      eventId,
    });
    
    return true;
  } catch (error) {
    console.error('Error deleting Google Calendar event:', error);
    throw error;
  }
}

/**
 * List events from Google Calendar
 */
export async function listGoogleCalendarEvents(
  credentials: GoogleCalendarCredentials,
  calendarId = 'primary',
  timeMin?: string,
  timeMax?: string
): Promise<calendar_v3.Schema$Event[]> {
  try {
    const calendar = getCalendarClient(credentials);
    
    const response = await calendar.events.list({
      calendarId,
      timeMin: timeMin || new Date().toISOString(),
      timeMax: timeMax,
      singleEvents: true,
      orderBy: 'startTime',
    });
    
    return response.data.items || [];
  } catch (error) {
    console.error('Error listing Google Calendar events:', error);
    throw error;
  }
}

/**
 * Sync a wedding to Google Calendar
 */
export async function syncWeddingToGoogleCalendar(
  credentials: GoogleCalendarCredentials,
  weddingId: number,
  calendarId = 'primary',
  sendInvitesToCouple = false,
  sendInvitesToOfficiant = false
): Promise<{ success: boolean; createdEvents: number }> {
  try {
    // Get wedding details
    const wedding = await storage.getWedding(weddingId);
    if (!wedding) {
      throw new Error('Wedding not found');
    }
    
    // Get couple details
    const couple = await storage.getCouple(wedding.coupleId);
    if (!couple) {
      throw new Error('Couple not found');
    }
    
    // Create attendees list
    const attendees: {email: string}[] = [];
    
    if (sendInvitesToCouple) {
      if (couple.partner1Email) attendees.push({ email: couple.partner1Email });
      if (couple.partner2Email) attendees.push({ email: couple.partner2Email });
    }
    
    if (sendInvitesToOfficiant && wedding.officiant) {
      // In a real app, we'd store the officiant's email
      // For this demo, we'll skip adding the officiant to attendees
    }
    
    // Create main wedding event
    const weddingDate = new Date(wedding.weddingDate + 'T' + wedding.weddingTime);
    const weddingEndDate = new Date(weddingDate);
    weddingEndDate.setHours(weddingEndDate.getHours() + 2); // Assume 2 hour ceremony
    
    const weddingEvent: CalendarEvent = {
      id: 0, // Will be set by storage
      title: `Wedding: ${couple.partner1Name} & ${couple.partner2Name}`,
      description: wedding.notes || '',
      startDate: weddingDate,
      endDate: weddingEndDate,
      allDay: false,
      weddingId: wedding.id,
      createdAt: null,
      googleEventId: null,
    };
    
    // Check if event already exists
    const existingEvents = await storage.getCalendarEventsByWeddingId(weddingId);
    const mainWeddingEvent = existingEvents.find(e => 
      e.title.includes('Wedding:') && 
      new Date(e.startDate).toDateString() === weddingDate.toDateString()
    );
    
    let createdEvents = 0;
    
    if (mainWeddingEvent) {
      // Update existing event
      weddingEvent.id = mainWeddingEvent.id;
      
      // If already has Google event ID, update it
      if (mainWeddingEvent.googleEventId) {
        weddingEvent.googleEventId = mainWeddingEvent.googleEventId;
        await updateGoogleCalendarEvent(credentials, weddingEvent, calendarId, attendees);
      } else {
        // Create new Google event and update local record
        const googleEventId = await createGoogleCalendarEvent(credentials, weddingEvent, calendarId, attendees);
        await storage.updateCalendarEvent(mainWeddingEvent.id, {
          googleEventId,
        });
      }
    } else {
      // Create new event
      const googleEventId = await createGoogleCalendarEvent(credentials, weddingEvent, calendarId, attendees);
      const createdEvent = await storage.createCalendarEvent({
        ...weddingEvent,
        googleEventId,
      });
      createdEvents++;
    }
    
    // Create events for timeline events
    const timelineEvents = await storage.getTimelineEventsByWeddingId(weddingId);
    
    for (const timelineEvent of timelineEvents) {
      const timelineDate = new Date(timelineEvent.eventDate);
      const timelineEndDate = new Date(timelineDate);
      timelineEndDate.setHours(timelineEndDate.getHours() + 1); // Assume 1 hour events
      
      const calEvent: CalendarEvent = {
        id: 0,
        title: timelineEvent.title,
        description: timelineEvent.description || '',
        startDate: timelineDate,
        endDate: timelineEndDate,
        allDay: false,
        weddingId: wedding.id,
        createdAt: null,
        googleEventId: null,
      };
      
      // Check if calendar event already exists for this timeline event
      const existingCalendarEvent = existingEvents.find(e => 
        e.title === timelineEvent.title && 
        new Date(e.startDate).toDateString() === timelineDate.toDateString()
      );
      
      if (existingCalendarEvent) {
        // Update existing event
        calEvent.id = existingCalendarEvent.id;
        
        // If already has Google event ID, update it
        if (existingCalendarEvent.googleEventId) {
          calEvent.googleEventId = existingCalendarEvent.googleEventId;
          await updateGoogleCalendarEvent(credentials, calEvent, calendarId, attendees);
        } else {
          // Create new Google event and update local record
          const googleEventId = await createGoogleCalendarEvent(credentials, calEvent, calendarId, attendees);
          await storage.updateCalendarEvent(existingCalendarEvent.id, {
            googleEventId,
          });
        }
      } else {
        // Create new event
        const googleEventId = await createGoogleCalendarEvent(credentials, calEvent, calendarId, attendees);
        await storage.createCalendarEvent({
          ...calEvent,
          googleEventId,
        });
        createdEvents++;
      }
    }
    
    return { success: true, createdEvents };
  } catch (error) {
    console.error('Error syncing wedding to Google Calendar:', error);
    throw error;
  }
}

/**
 * Import events from Google Calendar
 */
export async function importEventsFromGoogleCalendar(
  credentials: GoogleCalendarCredentials,
  calendarId = 'primary',
  weddingId?: number,
  timeMin?: string,
  timeMax?: string
): Promise<{ success: boolean; importedEvents: number }> {
  try {
    // Get events from Google Calendar
    const googleEvents = await listGoogleCalendarEvents(
      credentials,
      calendarId,
      timeMin,
      timeMax
    );
    
    let importedEvents = 0;
    
    // Process each event
    for (const googleEvent of googleEvents) {
      if (!googleEvent.id || !googleEvent.summary) {
        continue; // Skip events without ID or title
      }
      
      // Check if event already exists in our system
      const existingEvents = await storage.getAllCalendarEvents();
      const existingEvent = existingEvents.find(e => e.googleEventId === googleEvent.id);
      
      if (existingEvent) {
        // Event already imported, update it if needed
        continue;
      }
      
      // Determine start and end dates
      let startDate: Date;
      let endDate: Date;
      let isAllDay = false;
      
      if (googleEvent.start?.dateTime) {
        // Regular event with time
        startDate = new Date(googleEvent.start.dateTime);
        endDate = googleEvent.end?.dateTime 
          ? new Date(googleEvent.end.dateTime)
          : new Date(startDate.getTime() + 60 * 60 * 1000); // Default 1 hour
      } else if (googleEvent.start?.date) {
        // All day event
        isAllDay = true;
        startDate = new Date(googleEvent.start.date);
        
        if (googleEvent.end?.date) {
          // Google returns the day after for all-day events
          endDate = new Date(googleEvent.end.date);
          endDate.setDate(endDate.getDate() - 1); // Adjust back one day
        } else {
          endDate = new Date(startDate);
        }
      } else {
        // Skip events without proper dates
        continue;
      }
      
      // Create new calendar event
      const newEvent: Omit<CalendarEvent, 'id' | 'createdAt'> = {
        title: googleEvent.summary,
        description: googleEvent.description || null,
        startDate,
        endDate,
        allDay: isAllDay,
        weddingId: weddingId || 0, // 0 means general event not tied to a specific wedding
        googleEventId: googleEvent.id,
      };
      
      await storage.createCalendarEvent(newEvent);
      importedEvents++;
    }
    
    return { success: true, importedEvents };
  } catch (error) {
    console.error('Error importing events from Google Calendar:', error);
    throw error;
  }
}