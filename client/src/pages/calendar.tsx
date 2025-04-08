import { useState } from "react";
import { CalendarView } from "@/components/calendar/calendar-view";
import { useQuery } from "@tanstack/react-query";
import { Wedding, CalendarEvent } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GoogleCalendarIntegration } from "@/components/calendar/google-calendar-integration";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarIcon, Plus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CalendarEventForm } from "@/components/calendar/calendar-event-form";
import { useAuth } from "@/lib/auth";

export default function Calendar() {
  const { toast } = useToast();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [newEventDialogOpen, setNewEventDialogOpen] = useState(false);
  
  // Fetch weddings data
  const { data: weddings, isLoading: weddingsLoading, error: weddingsError } = useQuery<Wedding[]>({
    queryKey: ["/api/weddings"],
  });
  
  // Fetch calendar events data
  const { 
    data: calendarEvents, 
    isLoading: eventsLoading, 
    error: eventsError 
  } = useQuery<CalendarEvent[]>({
    queryKey: ["/api/calendar-events"],
  });
  
  // Handle errors
  if (weddingsError || eventsError) {
    toast({
      title: "Error",
      description: "Failed to load calendar data. Please try again.",
      variant: "destructive",
    });
  }
  
  const isLoading = weddingsLoading || eventsLoading;
  
  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight flex items-center">
          <CalendarIcon className="h-6 w-6 mr-2" />
          Calendar
        </h1>
        
        {isAdmin && (
          <Dialog open={newEventDialogOpen} onOpenChange={setNewEventDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="flex items-center">
                <Plus className="h-4 w-4 mr-2" />
                Add Event
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[625px]">
              <DialogHeader>
                <DialogTitle>Add Calendar Event</DialogTitle>
                <DialogDescription>
                  Create a new calendar event. Events can be synced with Google Calendar.
                </DialogDescription>
              </DialogHeader>
              <CalendarEventForm 
                weddings={weddings || []}
                onSuccess={() => setNewEventDialogOpen(false)}
                onCancel={() => setNewEventDialogOpen(false)}
              />
            </DialogContent>
          </Dialog>
        )}
      </div>
      
      <Tabs defaultValue="calendar" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="calendar">Calendar View</TabsTrigger>
          <TabsTrigger value="integration">Google Calendar Integration</TabsTrigger>
        </TabsList>
        
        <TabsContent value="calendar">
          {isLoading ? (
            <div className="bg-white rounded-lg shadow h-[600px] animate-pulse"></div>
          ) : (
            <CalendarView
              weddings={weddings || []}
              events={calendarEvents || []}
            />
          )}
        </TabsContent>
        
        <TabsContent value="integration">
          <GoogleCalendarIntegration weddings={weddings || []} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
