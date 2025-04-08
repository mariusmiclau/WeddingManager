import { 
  User, InsertUser, 
  Couple, InsertCouple, 
  Wedding, InsertWedding, 
  MessageTemplate, InsertMessageTemplate, 
  Message, InsertMessage, 
  TimelineEvent, InsertTimelineEvent, 
  CalendarEvent, InsertCalendarEvent, 
  Document, InsertDocument,
  BannsAttendance, InsertBannsAttendance,
  Attendee, InsertAttendee,
  WeddingWithDetails 
} from "@shared/schema";

// Interface for storage operations
export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Couple operations
  getCouple(id: number): Promise<Couple | undefined>;
  getCoupleByUserId(userId: number): Promise<Couple | undefined>;
  createCouple(couple: InsertCouple): Promise<Couple>;
  
  // Wedding operations
  getWedding(id: number): Promise<Wedding | undefined>;
  getWeddingsByCoupleId(coupleId: number): Promise<Wedding[]>;
  getAllWeddings(): Promise<Wedding[]>;
  getWeddingWithDetails(id: number): Promise<WeddingWithDetails | undefined>;
  createWedding(wedding: InsertWedding): Promise<Wedding>;
  updateWedding(id: number, wedding: Partial<Wedding>): Promise<Wedding | undefined>;
  deleteWedding(id: number): Promise<boolean>;
  
  // MessageTemplate operations
  getMessageTemplate(id: number): Promise<MessageTemplate | undefined>;
  getAllMessageTemplates(): Promise<MessageTemplate[]>;
  createMessageTemplate(template: InsertMessageTemplate): Promise<MessageTemplate>;
  updateMessageTemplate(id: number, template: Partial<MessageTemplate>): Promise<MessageTemplate | undefined>;
  deleteMessageTemplate(id: number): Promise<boolean>;
  
  // Message operations
  getMessage(id: number): Promise<Message | undefined>;
  getMessagesByCoupleId(coupleId: number): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  updateMessage(id: number, message: Partial<Message>): Promise<Message | undefined>;
  
  // TimelineEvent operations
  getTimelineEvent(id: number): Promise<TimelineEvent | undefined>;
  getTimelineEventsByWeddingId(weddingId: number): Promise<TimelineEvent[]>;
  createTimelineEvent(event: InsertTimelineEvent): Promise<TimelineEvent>;
  updateTimelineEvent(id: number, event: Partial<TimelineEvent>): Promise<TimelineEvent | undefined>;
  deleteTimelineEvent(id: number): Promise<boolean>;
  
  // CalendarEvent operations
  getCalendarEvent(id: number): Promise<CalendarEvent | undefined>;
  getCalendarEventsByWeddingId(weddingId: number): Promise<CalendarEvent[]>;
  getAllCalendarEvents(): Promise<CalendarEvent[]>;
  createCalendarEvent(event: InsertCalendarEvent): Promise<CalendarEvent>;
  updateCalendarEvent(id: number, event: Partial<CalendarEvent>): Promise<CalendarEvent | undefined>;
  deleteCalendarEvent(id: number): Promise<boolean>;
  
  // Document operations
  getDocument(id: number): Promise<Document | undefined>;
  getDocumentsByWeddingId(weddingId: number): Promise<Document[]>;
  createDocument(document: InsertDocument): Promise<Document>;
  updateDocument(id: number, document: Partial<Document>): Promise<Document | undefined>;
  deleteDocument(id: number): Promise<boolean>;
  
  // BannsAttendance operations
  getBannsAttendance(id: number): Promise<BannsAttendance | undefined>;
  getBannsAttendanceByWeddingId(weddingId: number): Promise<BannsAttendance[]>;
  createBannsAttendance(bannsAttendance: InsertBannsAttendance): Promise<BannsAttendance>;
  updateBannsAttendance(id: number, bannsAttendance: Partial<BannsAttendance>): Promise<BannsAttendance | undefined>;
  deleteBannsAttendance(id: number): Promise<boolean>;
  
  // Attendee operations
  getAttendee(id: number): Promise<Attendee | undefined>;
  getAttendeesByBannsAttendanceId(bannsAttendanceId: number): Promise<Attendee[]>;
  createAttendee(attendee: InsertAttendee): Promise<Attendee>;
  updateAttendee(id: number, attendee: Partial<Attendee>): Promise<Attendee | undefined>;
  deleteAttendee(id: number): Promise<boolean>;
}

// In-memory storage implementation
export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private couples: Map<number, Couple>;
  private weddings: Map<number, Wedding>;
  private messageTemplates: Map<number, MessageTemplate>;
  private messages: Map<number, Message>;
  private timelineEvents: Map<number, TimelineEvent>;
  private calendarEvents: Map<number, CalendarEvent>;
  private documents: Map<number, Document>;
  private bannsAttendances: Map<number, BannsAttendance>;
  private attendees: Map<number, Attendee>;
  
  private userIdCounter: number;
  private coupleIdCounter: number;
  private weddingIdCounter: number;
  private messageTemplateIdCounter: number;
  private messageIdCounter: number;
  private timelineEventIdCounter: number;
  private calendarEventIdCounter: number;
  private documentIdCounter: number;
  private bannsAttendanceIdCounter: number;
  private attendeeIdCounter: number;
  
  constructor() {
    this.users = new Map();
    this.couples = new Map();
    this.weddings = new Map();
    this.messageTemplates = new Map();
    this.messages = new Map();
    this.timelineEvents = new Map();
    this.calendarEvents = new Map();
    this.documents = new Map();
    this.bannsAttendances = new Map();
    this.attendees = new Map();
    
    this.userIdCounter = 1;
    this.coupleIdCounter = 1;
    this.weddingIdCounter = 1;
    this.messageTemplateIdCounter = 1;
    this.messageIdCounter = 1;
    this.timelineEventIdCounter = 1;
    this.calendarEventIdCounter = 1;
    this.documentIdCounter = 1;
    this.bannsAttendanceIdCounter = 1;
    this.attendeeIdCounter = 1;
    
    // Create admin user
    this.createUser({
      username: 'admin',
      password: 'admin123',
      email: 'admin@example.com',
      fullName: 'System Admin',
      role: 'admin',
    });
    
    // Create sample message templates
    this.createMessageTemplate({
      name: 'Welcome Message',
      subject: 'Welcome to St. Mary\'s Church!',
      content: 'Welcome to St. Mary\'s Church! We\'re delighted that you\'ve chosen our church for your wedding. This message contains important information about next steps...',
    });
    
    this.createMessageTemplate({
      name: 'Document Reminder',
      subject: 'Wedding Document Reminder',
      content: 'This is a friendly reminder that we still need the following documents from you for your upcoming wedding: [DOCUMENT_LIST]. Please submit these at your earliest convenience...',
    });
    
    this.createMessageTemplate({
      name: 'Meeting Confirmation',
      subject: 'Meeting Confirmation',
      content: 'This message confirms our meeting on [DATE] at [TIME] at St. Mary\'s Church. During this meeting, we\'ll discuss [MEETING_PURPOSE]. Please let us know if you need to reschedule...',
    });
    
    this.createMessageTemplate({
      name: 'Final Preparations',
      subject: 'Final Wedding Preparations',
      content: 'With your wedding day approaching, here are some final details to remember: [DETAILS]. Please arrive at the church at least [TIME] before the ceremony starts...',
    });
  }
  
  // User operations
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }
  
  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username.toLowerCase() === username.toLowerCase(),
    );
  }
  
  async createUser(user: InsertUser): Promise<User> {
    const id = this.userIdCounter++;
    const newUser: User = { 
      ...user, 
      id,
      createdAt: new Date(),
    };
    this.users.set(id, newUser);
    return newUser;
  }
  
  // Couple operations
  async getCouple(id: number): Promise<Couple | undefined> {
    return this.couples.get(id);
  }
  
  async getCoupleByUserId(userId: number): Promise<Couple | undefined> {
    return Array.from(this.couples.values()).find(
      (couple) => couple.userId === userId,
    );
  }
  
  async createCouple(couple: InsertCouple): Promise<Couple> {
    const id = this.coupleIdCounter++;
    const newCouple: Couple = { 
      ...couple, 
      id,
      createdAt: new Date(),
    };
    this.couples.set(id, newCouple);
    return newCouple;
  }
  
  // Wedding operations
  async getWedding(id: number): Promise<Wedding | undefined> {
    return this.weddings.get(id);
  }
  
  async getWeddingsByCoupleId(coupleId: number): Promise<Wedding[]> {
    return Array.from(this.weddings.values()).filter(
      (wedding) => wedding.coupleId === coupleId,
    );
  }
  
  async getAllWeddings(): Promise<Wedding[]> {
    return Array.from(this.weddings.values());
  }
  
  async getWeddingWithDetails(id: number): Promise<WeddingWithDetails | undefined> {
    const wedding = this.weddings.get(id);
    if (!wedding) return undefined;
    
    const couple = this.couples.get(wedding.coupleId);
    if (!couple) return undefined;
    
    const timelineEvents = await this.getTimelineEventsByWeddingId(id);
    
    return {
      ...wedding,
      couple,
      timelineEvents,
    };
  }
  
  async createWedding(wedding: InsertWedding): Promise<Wedding> {
    const id = this.weddingIdCounter++;
    const newWedding: Wedding = { 
      ...wedding, 
      id,
      createdAt: new Date(),
    };
    this.weddings.set(id, newWedding);
    return newWedding;
  }
  
  async updateWedding(id: number, weddingUpdate: Partial<Wedding>): Promise<Wedding | undefined> {
    const wedding = this.weddings.get(id);
    if (!wedding) return undefined;
    
    const updatedWedding = { ...wedding, ...weddingUpdate };
    this.weddings.set(id, updatedWedding);
    return updatedWedding;
  }
  
  async deleteWedding(id: number): Promise<boolean> {
    return this.weddings.delete(id);
  }
  
  // MessageTemplate operations
  async getMessageTemplate(id: number): Promise<MessageTemplate | undefined> {
    return this.messageTemplates.get(id);
  }
  
  async getAllMessageTemplates(): Promise<MessageTemplate[]> {
    return Array.from(this.messageTemplates.values());
  }
  
  async createMessageTemplate(template: InsertMessageTemplate): Promise<MessageTemplate> {
    const id = this.messageTemplateIdCounter++;
    const newTemplate: MessageTemplate = { 
      ...template, 
      id,
      createdAt: new Date(),
    };
    this.messageTemplates.set(id, newTemplate);
    return newTemplate;
  }
  
  async updateMessageTemplate(id: number, templateUpdate: Partial<MessageTemplate>): Promise<MessageTemplate | undefined> {
    const template = this.messageTemplates.get(id);
    if (!template) return undefined;
    
    const updatedTemplate = { ...template, ...templateUpdate };
    this.messageTemplates.set(id, updatedTemplate);
    return updatedTemplate;
  }
  
  async deleteMessageTemplate(id: number): Promise<boolean> {
    return this.messageTemplates.delete(id);
  }
  
  // Message operations
  async getMessage(id: number): Promise<Message | undefined> {
    return this.messages.get(id);
  }
  
  async getMessagesByCoupleId(coupleId: number): Promise<Message[]> {
    return Array.from(this.messages.values()).filter(
      (message) => message.coupleId === coupleId,
    );
  }
  
  async createMessage(message: InsertMessage): Promise<Message> {
    const id = this.messageIdCounter++;
    const newMessage: Message = { 
      ...message, 
      id,
      createdAt: new Date(),
      sentAt: message.status === 'sent' ? new Date() : undefined,
    };
    this.messages.set(id, newMessage);
    return newMessage;
  }
  
  async updateMessage(id: number, messageUpdate: Partial<Message>): Promise<Message | undefined> {
    const message = this.messages.get(id);
    if (!message) return undefined;
    
    // If status is changing to sent, update the sentAt date
    if (messageUpdate.status === 'sent' && message.status !== 'sent') {
      messageUpdate.sentAt = new Date();
    }
    
    const updatedMessage = { ...message, ...messageUpdate };
    this.messages.set(id, updatedMessage);
    return updatedMessage;
  }
  
  // TimelineEvent operations
  async getTimelineEvent(id: number): Promise<TimelineEvent | undefined> {
    return this.timelineEvents.get(id);
  }
  
  async getTimelineEventsByWeddingId(weddingId: number): Promise<TimelineEvent[]> {
    return Array.from(this.timelineEvents.values()).filter(
      (event) => event.weddingId === weddingId,
    );
  }
  
  async createTimelineEvent(event: InsertTimelineEvent): Promise<TimelineEvent> {
    const id = this.timelineEventIdCounter++;
    const newEvent: TimelineEvent = { 
      ...event, 
      id,
      createdAt: new Date(),
    };
    this.timelineEvents.set(id, newEvent);
    return newEvent;
  }
  
  async updateTimelineEvent(id: number, eventUpdate: Partial<TimelineEvent>): Promise<TimelineEvent | undefined> {
    const event = this.timelineEvents.get(id);
    if (!event) return undefined;
    
    const updatedEvent = { ...event, ...eventUpdate };
    this.timelineEvents.set(id, updatedEvent);
    return updatedEvent;
  }
  
  async deleteTimelineEvent(id: number): Promise<boolean> {
    return this.timelineEvents.delete(id);
  }
  
  // CalendarEvent operations
  async getCalendarEvent(id: number): Promise<CalendarEvent | undefined> {
    return this.calendarEvents.get(id);
  }
  
  async getCalendarEventsByWeddingId(weddingId: number): Promise<CalendarEvent[]> {
    return Array.from(this.calendarEvents.values()).filter(
      (event) => event.weddingId === weddingId,
    );
  }
  
  async getAllCalendarEvents(): Promise<CalendarEvent[]> {
    return Array.from(this.calendarEvents.values());
  }
  
  async createCalendarEvent(event: InsertCalendarEvent): Promise<CalendarEvent> {
    const id = this.calendarEventIdCounter++;
    const newEvent: CalendarEvent = { 
      ...event, 
      id,
      createdAt: new Date(),
    };
    this.calendarEvents.set(id, newEvent);
    return newEvent;
  }
  
  async updateCalendarEvent(id: number, eventUpdate: Partial<CalendarEvent>): Promise<CalendarEvent | undefined> {
    const event = this.calendarEvents.get(id);
    if (!event) return undefined;
    
    const updatedEvent = { ...event, ...eventUpdate };
    this.calendarEvents.set(id, updatedEvent);
    return updatedEvent;
  }
  
  async deleteCalendarEvent(id: number): Promise<boolean> {
    return this.calendarEvents.delete(id);
  }
  
  // Document operations
  async getDocument(id: number): Promise<Document | undefined> {
    return this.documents.get(id);
  }
  
  async getDocumentsByWeddingId(weddingId: number): Promise<Document[]> {
    return Array.from(this.documents.values()).filter(
      (document) => document.weddingId === weddingId,
    );
  }
  
  async createDocument(document: InsertDocument): Promise<Document> {
    const id = this.documentIdCounter++;
    const newDocument: Document = { 
      ...document, 
      id,
      createdAt: new Date(),
    };
    this.documents.set(id, newDocument);
    return newDocument;
  }
  
  async updateDocument(id: number, documentUpdate: Partial<Document>): Promise<Document | undefined> {
    const document = this.documents.get(id);
    if (!document) return undefined;
    
    const updatedDocument = { ...document, ...documentUpdate };
    this.documents.set(id, updatedDocument);
    return updatedDocument;
  }
  
  async deleteDocument(id: number): Promise<boolean> {
    return this.documents.delete(id);
  }
  
  // BannsAttendance operations
  async getBannsAttendance(id: number): Promise<BannsAttendance | undefined> {
    return this.bannsAttendances.get(id);
  }
  
  async getBannsAttendanceByWeddingId(weddingId: number): Promise<BannsAttendance[]> {
    return Array.from(this.bannsAttendances.values()).filter(
      (attendance) => attendance.weddingId === weddingId,
    );
  }
  
  async createBannsAttendance(bannsAttendance: InsertBannsAttendance): Promise<BannsAttendance> {
    const id = this.bannsAttendanceIdCounter++;
    const newBannsAttendance: BannsAttendance = { 
      ...bannsAttendance, 
      id,
      createdAt: new Date(),
    };
    this.bannsAttendances.set(id, newBannsAttendance);
    return newBannsAttendance;
  }
  
  async updateBannsAttendance(id: number, bannsAttendanceUpdate: Partial<BannsAttendance>): Promise<BannsAttendance | undefined> {
    const bannsAttendance = this.bannsAttendances.get(id);
    if (!bannsAttendance) return undefined;
    
    const updatedBannsAttendance = { ...bannsAttendance, ...bannsAttendanceUpdate };
    this.bannsAttendances.set(id, updatedBannsAttendance);
    return updatedBannsAttendance;
  }
  
  async deleteBannsAttendance(id: number): Promise<boolean> {
    // Also delete all attendees associated with this bannsAttendance
    const attendees = await this.getAttendeesByBannsAttendanceId(id);
    for (const attendee of attendees) {
      await this.deleteAttendee(attendee.id);
    }
    return this.bannsAttendances.delete(id);
  }
  
  // Attendee operations
  async getAttendee(id: number): Promise<Attendee | undefined> {
    return this.attendees.get(id);
  }
  
  async getAttendeesByBannsAttendanceId(bannsAttendanceId: number): Promise<Attendee[]> {
    return Array.from(this.attendees.values()).filter(
      (attendee) => attendee.bannsAttendanceId === bannsAttendanceId,
    );
  }
  
  async createAttendee(attendee: InsertAttendee): Promise<Attendee> {
    const id = this.attendeeIdCounter++;
    const newAttendee: Attendee = { 
      ...attendee, 
      id,
      createdAt: new Date(),
    };
    this.attendees.set(id, newAttendee);
    return newAttendee;
  }
  
  async updateAttendee(id: number, attendeeUpdate: Partial<Attendee>): Promise<Attendee | undefined> {
    const attendee = this.attendees.get(id);
    if (!attendee) return undefined;
    
    const updatedAttendee = { ...attendee, ...attendeeUpdate };
    this.attendees.set(id, updatedAttendee);
    return updatedAttendee;
  }
  
  async deleteAttendee(id: number): Promise<boolean> {
    return this.attendees.delete(id);
  }
}

export const storage = new MemStorage();
