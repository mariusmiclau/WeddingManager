import { MailService } from '@sendgrid/mail';
import { TimelineEvent, Message } from '../../shared/schema';
import { storage } from '../storage';

// Initialize SendGrid
const mailService = new MailService();
mailService.setApiKey(process.env.SENDGRID_API_KEY || '');

// Email configurations
const FROM_EMAIL = 'weddings@stmarys.church'; // Use your actual domain here
const DEFAULT_SUBJECT = 'Wedding Information Update';

/**
 * Send an email using SendGrid
 */
export async function sendEmail(
  to: string,
  subject: string,
  content: string,
  isHtml: boolean = true
): Promise<boolean> {
  try {
    await mailService.send({
      to,
      from: FROM_EMAIL,
      subject,
      ...(isHtml ? { html: content } : { text: content }),
    });
    return true;
  } catch (error) {
    console.error('SendGrid email error:', error);
    return false;
  }
}

/**
 * Send an email notification for a timeline event
 */
export async function sendTimelineEventNotification(
  event: TimelineEvent
): Promise<boolean> {
  try {
    // Get the wedding and couple details
    const wedding = await storage.getWedding(event.weddingId);
    if (!wedding) {
      console.error(`Wedding not found for timeline event ${event.id}`);
      return false;
    }

    const couple = await storage.getCouple(wedding.coupleId);
    if (!couple) {
      console.error(`Couple not found for wedding ${wedding.id}`);
      return false;
    }

    // Create email content
    const eventDate = new Date(event.eventDate).toLocaleDateString();
    const subject = `Wedding Timeline: ${event.title}`;
    const content = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4a5568;">Wedding Timeline Reminder</h2>
        <p>Dear ${couple.partner1Name} and ${couple.partner2Name},</p>
        <p>This is a reminder about an upcoming event in your wedding timeline:</p>
        <div style="background-color: #f7fafc; border-left: 4px solid #4299e1; padding: 1rem; margin: 1rem 0;">
          <h3 style="margin-top: 0; color: #2b6cb0;">${event.title}</h3>
          <p><strong>Date:</strong> ${eventDate}</p>
          ${event.description ? `<p><strong>Details:</strong> ${event.description}</p>` : ''}
        </div>
        <p>Your wedding is scheduled for ${new Date(wedding.weddingDate).toLocaleDateString()} at ${wedding.weddingTime}.</p>
        <p>If you have any questions, please don't hesitate to contact us.</p>
        <p>Regards,<br>St. Mary's Church Wedding Team</p>
      </div>
    `;

    // Send email to both partners
    const partner1Sent = await sendEmail(couple.partner1Email, subject, content);
    const partner2Sent = await sendEmail(couple.partner2Email, subject, content);

    return partner1Sent && partner2Sent;
  } catch (error) {
    console.error('Error sending timeline event notification:', error);
    return false;
  }
}

/**
 * Send a stored message
 */
export async function sendStoredMessage(message: Message): Promise<boolean> {
  try {
    // Get the couple details
    const couple = await storage.getCouple(message.coupleId);
    if (!couple) {
      console.error(`Couple not found for message ${message.id}`);
      return false;
    }

    // Send the message
    let success = false;
    if (message.type === 'email') {
      // Send to both partners
      const partner1Sent = await sendEmail(couple.partner1Email, message.subject, message.content);
      const partner2Sent = await sendEmail(couple.partner2Email, message.subject, message.content);
      success = partner1Sent && partner2Sent;
    } else if (message.type === 'sms') {
      // SMS functionality would be implemented here
      console.warn('SMS functionality not implemented yet');
      success = false;
    }

    // If message was sent successfully, update its status
    if (success) {
      await storage.updateMessage(message.id, {
        status: 'sent',
        sentAt: new Date(),
      });
    }

    return success;
  } catch (error) {
    console.error('Error sending stored message:', error);
    return false;
  }
}

/**
 * Check for upcoming timeline events and send notifications
 * This should be called daily by a scheduled job
 */
export async function checkAndSendTimelineEventReminders(): Promise<void> {
  try {
    // Get all weddings
    const weddings = await storage.getAllWeddings();
    
    for (const wedding of weddings) {
      // Get all pending timeline events for this wedding
      const events = await storage.getTimelineEventsByWeddingId(wedding.id);
      const pendingEvents = events.filter(event => event.status === 'pending' && !event.reminderSent);
      
      for (const event of pendingEvents) {
        const eventDate = new Date(event.eventDate);
        const now = new Date();
        const daysUntilEvent = Math.ceil((eventDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        
        // Send notification 7 days before the event
        if (daysUntilEvent <= 7 && daysUntilEvent > 0) {
          console.log(`Sending notification for event ${event.id} - ${event.title}`);
          const sent = await sendTimelineEventNotification(event);
          
          if (sent) {
            // Update the event to mark reminder as sent
            await storage.updateTimelineEvent(event.id, {
              reminderSent: true,
            });
          }
        }
      }
    }
  } catch (error) {
    console.error('Error checking and sending timeline event reminders:', error);
  }
}