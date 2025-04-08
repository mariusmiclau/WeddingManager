import { 
  format, 
  formatDistance, 
  formatRelative, 
  isAfter, 
  isBefore, 
  isEqual, 
  parseISO, 
  differenceInDays,
  addDays,
  addMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  isWithinInterval
} from 'date-fns';

/**
 * Formats a date string to a human-readable format
 * @param dateString ISO date string
 * @param formatStr Optional format string
 * @returns Formatted date string
 */
export const formatDate = (dateString: string, formatStr = 'MMMM d, yyyy'): string => {
  try {
    const date = parseISO(dateString);
    return format(date, formatStr);
  } catch (error) {
    console.error('Error formatting date:', error);
    return 'Invalid date';
  }
};

/**
 * Returns a relative time string (e.g., "5 days ago")
 * @param dateString ISO date string
 * @param baseDate Optional base date, defaults to now
 * @returns Relative time string
 */
export const getRelativeTimeFromNow = (dateString: string, baseDate = new Date()): string => {
  try {
    const date = parseISO(dateString);
    return formatDistance(date, baseDate, { addSuffix: true });
  } catch (error) {
    console.error('Error calculating relative time:', error);
    return 'Unknown time';
  }
};

/**
 * Calculates the number of days remaining until a date
 * @param dateString ISO date string
 * @returns Number of days remaining
 */
export const getDaysRemaining = (dateString: string): number => {
  try {
    const targetDate = parseISO(dateString);
    const today = new Date();
    
    // Set both dates to start of day for accurate day calculation
    today.setHours(0, 0, 0, 0);
    targetDate.setHours(0, 0, 0, 0);
    
    return differenceInDays(targetDate, today);
  } catch (error) {
    console.error('Error calculating days remaining:', error);
    return 0;
  }
};

/**
 * Determines if a date is in the past
 * @param dateString ISO date string
 * @returns boolean
 */
export const isDatePast = (dateString: string): boolean => {
  try {
    const date = parseISO(dateString);
    return isBefore(date, new Date());
  } catch (error) {
    console.error('Error checking if date is past:', error);
    return false;
  }
};

/**
 * Determines if a date is in the future
 * @param dateString ISO date string
 * @returns boolean
 */
export const isDateFuture = (dateString: string): boolean => {
  try {
    const date = parseISO(dateString);
    return isAfter(date, new Date());
  } catch (error) {
    console.error('Error checking if date is future:', error);
    return false;
  }
};

/**
 * Gets all days for a month view calendar
 * @param year Year
 * @param month Month (0-indexed, 0 = January)
 * @returns Array of dates for the calendar view
 */
export const getCalendarDays = (year: number, month: number): Date[] => {
  try {
    const date = new Date(year, month);
    const monthStart = startOfMonth(date);
    const monthEnd = endOfMonth(date);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);
    
    return eachDayOfInterval({ start: startDate, end: endDate });
  } catch (error) {
    console.error('Error generating calendar days:', error);
    return [];
  }
};

/**
 * Creates a date object from date and time strings
 * @param dateString Date in 'YYYY-MM-DD' format
 * @param timeString Time in 'HH:MM' format
 * @returns Date object
 */
export const createDateTimeFromStrings = (dateString: string, timeString: string): Date => {
  try {
    const [year, month, day] = dateString.split('-').map(Number);
    const [hours, minutes] = timeString.split(':').map(Number);
    
    return new Date(year, month - 1, day, hours, minutes);
  } catch (error) {
    console.error('Error creating date time from strings:', error);
    return new Date();
  }
};

/**
 * Returns a formatted time from a date string
 * @param dateString ISO date string
 * @returns Formatted time string (e.g., "2:30 PM")
 */
export const formatTime = (dateString: string): string => {
  try {
    const date = parseISO(dateString);
    return format(date, 'h:mm a');
  } catch (error) {
    console.error('Error formatting time:', error);
    return 'Invalid time';
  }
};

/**
 * Checks if a date is within a specific month
 * @param date Date to check
 * @param year Year of the month
 * @param month Month (0-indexed, 0 = January)
 * @returns boolean
 */
export const isDateInMonth = (date: Date, year: number, month: number): boolean => {
  const monthDate = new Date(year, month);
  return isSameMonth(date, monthDate);
};

/**
 * Get an appropriate time period description for a date
 * @param dateString ISO date string
 * @returns Description string
 */
export const getTimePeriodDescription = (dateString: string): string => {
  try {
    const date = parseISO(dateString);
    const now = new Date();
    const daysRemaining = differenceInDays(date, now);
    
    if (isToday(date)) return 'Today';
    if (daysRemaining === 1) return 'Tomorrow';
    if (daysRemaining === -1) return 'Yesterday';
    if (daysRemaining > 0 && daysRemaining < 7) return `In ${daysRemaining} days`;
    if (daysRemaining < 0 && daysRemaining > -7) return `${Math.abs(daysRemaining)} days ago`;
    
    return formatDate(dateString);
  } catch (error) {
    console.error('Error getting time period description:', error);
    return 'Unknown date';
  }
};
