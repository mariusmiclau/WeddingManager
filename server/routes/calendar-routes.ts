import { Router, Request, Response } from 'express';
import { storage } from '../storage';
import { 
  generateAuthUrl, 
  handleAuthCallback,
  syncWeddingToGoogleCalendar,
  importEventsFromGoogleCalendar,
  createGoogleCalendarEvent,
  updateGoogleCalendarEvent,
  deleteGoogleCalendarEvent
} from '../services/google-calendar';
import { validateSchema } from './validation';
import { insertCalendarEventSchema } from '@shared/schema';

const router = Router();

/**
 * Get all calendar events
 */
router.get('/calendar-events', async (req: Request, res: Response) => {
  try {
    const events = await storage.getAllCalendarEvents();
    
    // Expand each event with wedding information if requested
    if (req.query.expand === 'wedding') {
      const eventsWithWedding = await Promise.all(
        events.map(async (event) => {
          if (event.weddingId) {
            const wedding = await storage.getWedding(event.weddingId);
            if (wedding) {
              const couple = await storage.getCouple(wedding.coupleId);
              return { 
                ...event, 
                wedding: { 
                  ...wedding, 
                  couple 
                } 
              };
            }
          }
          return event;
        })
      );
      
      return res.json(eventsWithWedding);
    }
    
    res.json(events);
  } catch (error) {
    console.error('Error fetching calendar events:', error);
    res.status(500).json({ message: 'Error fetching calendar events', error });
  }
});

/**
 * Get calendar events for a specific wedding
 */
router.get('/calendar-events/wedding/:weddingId', async (req: Request, res: Response) => {
  try {
    const weddingId = parseInt(req.params.weddingId);
    const events = await storage.getCalendarEventsByWeddingId(weddingId);
    res.json(events);
  } catch (error) {
    console.error('Error fetching calendar events for wedding:', error);
    res.status(500).json({ message: 'Error fetching calendar events for wedding', error });
  }
});

/**
 * Create a new calendar event
 */
router.post('/calendar-events', validateSchema(insertCalendarEventSchema), async (req: Request, res: Response) => {
  try {
    const { syncToGoogle, ...eventData } = req.body;
    
    // Create the event in our database
    const createdEvent = await storage.createCalendarEvent(eventData);
    
    // If syncToGoogle is true and we have credentials, sync to Google Calendar
    if (syncToGoogle && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
      try {
        // In a real app, we'd get the user's credentials from storage
        // For this demo, we'll skip the actual Google Calendar sync
        console.log('Would sync event to Google Calendar if credentials were available');
      } catch (googleError) {
        console.error('Error syncing to Google Calendar:', googleError);
        // We still return success since the event was created in our system
      }
    }
    
    res.status(201).json(createdEvent);
  } catch (error) {
    console.error('Error creating calendar event:', error);
    res.status(500).json({ message: 'Error creating calendar event', error });
  }
});

/**
 * Update a calendar event
 */
router.patch('/calendar-events/:id', async (req: Request, res: Response) => {
  try {
    const eventId = parseInt(req.params.id);
    const { syncToGoogle, ...updateData } = req.body;
    
    // Update the event in our database
    const updatedEvent = await storage.updateCalendarEvent(eventId, updateData);
    
    if (!updatedEvent) {
      return res.status(404).json({ message: 'Calendar event not found' });
    }
    
    // If syncToGoogle is true and we have credentials, sync to Google Calendar
    if (syncToGoogle && updatedEvent.googleEventId && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
      try {
        // In a real app, we'd get the user's credentials from storage
        // For this demo, we'll skip the actual Google Calendar sync
        console.log('Would update event in Google Calendar if credentials were available');
      } catch (googleError) {
        console.error('Error updating Google Calendar event:', googleError);
        // We still return success since the event was updated in our system
      }
    }
    
    res.json(updatedEvent);
  } catch (error) {
    console.error('Error updating calendar event:', error);
    res.status(500).json({ message: 'Error updating calendar event', error });
  }
});

/**
 * Delete a calendar event
 */
router.delete('/calendar-events/:id', async (req: Request, res: Response) => {
  try {
    const eventId = parseInt(req.params.id);
    
    // Get the event first to check if it has a Google Calendar ID
    const event = await storage.getCalendarEvent(eventId);
    
    if (!event) {
      return res.status(404).json({ message: 'Calendar event not found' });
    }
    
    // Delete from Google Calendar if it has a Google Calendar ID
    if (event.googleEventId && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
      try {
        // In a real app, we'd get the user's credentials from storage
        // For this demo, we'll skip the actual Google Calendar deletion
        console.log('Would delete event from Google Calendar if credentials were available');
      } catch (googleError) {
        console.error('Error deleting Google Calendar event:', googleError);
        // We still proceed with deleting from our system
      }
    }
    
    // Delete from our database
    const result = await storage.deleteCalendarEvent(eventId);
    
    if (!result) {
      return res.status(500).json({ message: 'Failed to delete calendar event' });
    }
    
    res.json({ message: 'Calendar event deleted successfully' });
  } catch (error) {
    console.error('Error deleting calendar event:', error);
    res.status(500).json({ message: 'Error deleting calendar event', error });
  }
});

/**
 * Sync a wedding to Google Calendar
 */
router.post('/weddings/:id/sync-to-calendar', async (req: Request, res: Response) => {
  try {
    const weddingId = parseInt(req.params.id);
    const { calendarId } = req.body;
    
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      return res.status(500).json({ 
        message: 'Google Calendar integration not configured',
        details: 'Missing OAuth credentials' 
      });
    }
    
    // In a real app, we'd get the user's credentials from storage
    // For this demo, we'll return success without actual sync
    
    // For a real implementation:
    // const result = await syncWeddingToGoogleCalendar(credentials, weddingId, calendarId);
    
    res.json({ 
      success: true, 
      message: 'Wedding would be synced to Google Calendar if OAuth credentials were configured',
      createdEvents: 0 
    });
  } catch (error) {
    console.error('Error syncing wedding to Google Calendar:', error);
    res.status(500).json({ message: 'Error syncing wedding to Google Calendar', error });
  }
});

/**
 * Sync events from Google Calendar
 */
router.post('/sync-from-google-calendar', async (req: Request, res: Response) => {
  try {
    const { weddingId, calendarId, timeMin, timeMax } = req.body;
    
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      return res.status(500).json({ 
        message: 'Google Calendar integration not configured',
        details: 'Missing OAuth credentials' 
      });
    }
    
    // In a real app, we'd get the user's credentials from storage
    // For this demo, we'll return success without actual sync
    
    // For a real implementation:
    // const result = await importEventsFromGoogleCalendar(credentials, calendarId, weddingId, timeMin, timeMax);
    
    res.json({ 
      success: true, 
      message: 'Events would be imported from Google Calendar if OAuth credentials were configured',
      events: [],
      importedEvents: 0 
    });
  } catch (error) {
    console.error('Error syncing from Google Calendar:', error);
    res.status(500).json({ message: 'Error syncing from Google Calendar', error });
  }
});

/**
 * Get Google Calendar authentication URL
 */
router.get('/google-auth-url', (req: Request, res: Response) => {
  try {
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      return res.status(500).json({ 
        message: 'Google Calendar integration not configured',
        details: 'Missing OAuth credentials' 
      });
    }
    
    // Get the user ID from the authenticated user
    const userId = (req.user as any)?.id;
    
    // Generate auth URL
    // For a real implementation:
    // const authUrl = generateAuthUrl(userId);
    
    res.json({ 
      message: 'Auth URL would be generated if OAuth credentials were configured',
      authUrl: null
    });
  } catch (error) {
    console.error('Error generating Google auth URL:', error);
    res.status(500).json({ message: 'Error generating Google auth URL', error });
  }
});

/**
 * Handle Google Calendar authentication callback
 */
router.get('/google-auth-callback', async (req: Request, res: Response) => {
  try {
    const { code, state } = req.query;
    
    if (!code || typeof code !== 'string') {
      return res.status(400).json({ message: 'Missing code parameter' });
    }
    
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      return res.status(500).json({ 
        message: 'Google Calendar integration not configured',
        details: 'Missing OAuth credentials' 
      });
    }
    
    // For a real implementation:
    // const credentials = await handleAuthCallback(code, state as string);
    
    // In a real app, we'd store the credentials in the database associated with the user
    
    // Redirect to calendar page
    res.redirect('/calendar?auth=success');
  } catch (error) {
    console.error('Error handling Google auth callback:', error);
    res.status(500).json({ message: 'Error handling Google auth callback', error });
  }
});

/**
 * Update calendar settings
 */
router.post('/calendar-settings', async (req: Request, res: Response) => {
  try {
    const settings = req.body;
    
    // In a real app, we'd store these settings in the database
    // For this demo, we'll just return success
    
    res.json({ 
      success: true, 
      message: 'Calendar settings would be saved in a real implementation',
      settings 
    });
  } catch (error) {
    console.error('Error updating calendar settings:', error);
    res.status(500).json({ message: 'Error updating calendar settings', error });
  }
});

export default router;