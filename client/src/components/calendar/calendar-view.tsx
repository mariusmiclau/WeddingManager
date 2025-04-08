import { useState, useEffect } from 'react';
import { format, addMonths, subMonths, addDays, startOfMonth, startOfWeek, endOfWeek, endOfMonth, isSameMonth, isSameDay, parseISO } from 'date-fns';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ChevronLeft, ChevronRight, Edit, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Wedding, CalendarEvent } from '@/lib/types';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { CalendarEventForm } from './calendar-event-form';
import { useAuth } from '@/lib/auth';
import { useGoogleCalendar } from '@/hooks/use-google-calendar';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

interface CalendarViewProps {
  weddings: Wedding[];
  events: CalendarEvent[];
}

export function CalendarView({ weddings, events }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [showDeleteAlert, setShowDeleteAlert] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<number | null>(null);

  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const { deleteCalendarEvent, isDeletingEvent } = useGoogleCalendar();

  // Get events for the selected date
  const selectedDateEvents = events.filter(event => {
    if (!selectedDate) return false;
    const eventDate = new Date(event.startDate);
    return isSameDay(eventDate, selectedDate);
  });

  // Get current month events for badge rendering
  const currentMonthEvents = events.filter(event => {
    const eventDate = new Date(event.startDate);
    return isSameMonth(eventDate, currentDate);
  });

  // Navigation methods
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  
  // Get calendar header
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  // Generate calendar rows
  const generateCalendarRows = () => {
    const rows = [];
    let days = [];
    let day = startDate;

    // Create week header
    const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const header = (
      <div className="grid grid-cols-7 text-center mb-2">
        {weekDays.map((weekDay) => (
          <div key={weekDay} className="text-sm font-medium">
            {weekDay}
          </div>
        ))}
      </div>
    );
    
    // Create days
    while (day <= endDate) {
      for (let i = 0; i < 7; i++) {
        // Get events for this day
        const dayEvents = currentMonthEvents.filter(event => {
          const eventDate = new Date(event.startDate);
          return isSameDay(eventDate, day);
        });
        
        days.push(
          <div
            key={day.toString()}
            className={cn(
              "h-24 sm:h-28 md:h-32 p-1 border relative overflow-hidden",
              !isSameMonth(day, monthStart) && "text-gray-400 bg-gray-50",
              isSameDay(day, new Date()) && "bg-blue-50 border-blue-200",
              selectedDate && isSameDay(day, selectedDate) && "bg-blue-100 border-blue-300",
              "hover:bg-blue-50 cursor-pointer transition-colors"
            )}
            onClick={() => setSelectedDate(day)}
          >
            <div className="text-right">
              <span className="text-sm">{format(day, 'd')}</span>
            </div>
            <div className="overflow-y-auto max-h-20 space-y-1 mt-1">
              {dayEvents.slice(0, 3).map((event) => (
                <div 
                  key={event.id} 
                  className="text-xs p-1 rounded truncate bg-blue-500 text-white"
                  title={event.title}
                >
                  {event.title}
                </div>
              ))}
              {dayEvents.length > 3 && (
                <div className="text-xs text-gray-500 px-1">
                  +{dayEvents.length - 3} more
                </div>
              )}
            </div>
          </div>
        );
        day = addDays(day, 1);
      }
      rows.push(
        <div key={day.toString()} className="grid grid-cols-7">
          {days}
        </div>
      );
      days = [];
    }

    return (
      <div className="space-y-1">
        {header}
        {rows}
      </div>
    );
  };

  const handleEditEvent = (event: CalendarEvent) => {
    setEditingEvent(event);
    setIsFormOpen(true);
  };

  const handleDeleteEvent = (eventId: number) => {
    setEventToDelete(eventId);
    setShowDeleteAlert(true);
  };

  const confirmDeleteEvent = () => {
    if (eventToDelete) {
      deleteCalendarEvent(eventToDelete);
      setEventToDelete(null);
      setShowDeleteAlert(false);
    }
  };

  const handleFormClose = () => {
    setEditingEvent(null);
    setIsFormOpen(false);
  };

  const getWeddingForEvent = (event: CalendarEvent) => {
    return weddings.find(w => w.id === event.weddingId);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex justify-between items-center">
            <CardTitle>{format(currentDate, 'MMMM yyyy')}</CardTitle>
            <div className="flex items-center space-x-2">
              <Button variant="outline" size="icon" onClick={prevMonth}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={nextMonth}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {generateCalendarRows()}
        </CardContent>
      </Card>

      {selectedDate && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Events for {format(selectedDate, 'MMMM d, yyyy')}</CardTitle>
            <CardDescription>
              {selectedDateEvents.length === 0
                ? "No events scheduled for this day"
                : `${selectedDateEvents.length} event${selectedDateEvents.length !== 1 ? 's' : ''} scheduled`}
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-4">
              {selectedDateEvents.map((event) => {
                const wedding = getWeddingForEvent(event);
                return (
                  <div key={event.id} className="p-4 border rounded-lg">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-lg font-medium">{event.title}</h3>
                        {event.description && (
                          <p className="text-sm text-gray-500 mt-1">{event.description}</p>
                        )}
                        <div className="flex items-center mt-2 space-x-2">
                          <div className="flex items-center">
                            <span className="text-sm text-gray-600">
                              {event.allDay 
                                ? 'All day' 
                                : `${format(new Date(event.startDate), 'h:mm a')} - ${format(new Date(event.endDate), 'h:mm a')}`
                              }
                            </span>
                          </div>
                          {wedding && (
                            <Badge variant="outline" className="ml-2">
                              {wedding.couple?.partner1Name} & {wedding.couple?.partner2Name}
                            </Badge>
                          )}
                          {event.googleEventId && (
                            <Badge variant="outline" className="bg-blue-50">
                              Google Calendar
                            </Badge>
                          )}
                        </div>
                      </div>
                      {isAdmin && (
                        <div className="flex items-center space-x-2">
                          <Button variant="ghost" size="icon" onClick={() => handleEditEvent(event)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDeleteEvent(event.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              
              {isAdmin && (
                <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                  <DialogTrigger asChild>
                    <Button className="w-full">
                      Add Event on {selectedDate ? format(selectedDate, 'MMM d, yyyy') : ''}
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[625px]">
                    <DialogHeader>
                      <DialogTitle>
                        {editingEvent ? 'Edit Event' : 'Add New Event'}
                      </DialogTitle>
                      <DialogDescription>
                        {editingEvent 
                          ? 'Update the event details below' 
                          : `Create a new event on ${format(selectedDate, 'MMMM d, yyyy')}`
                        }
                      </DialogDescription>
                    </DialogHeader>
                    <CalendarEventForm
                      event={editingEvent || undefined}
                      weddings={weddings}
                      onSuccess={handleFormClose}
                      onCancel={handleFormClose}
                    />
                  </DialogContent>
                </Dialog>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <AlertDialog open={showDeleteAlert} onOpenChange={setShowDeleteAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this calendar event. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDeleteEvent}
              disabled={isDeletingEvent}
            >
              {isDeletingEvent ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}