import { useState } from "react";
import { CalendarView } from "@/components/calendar/calendar-view";
import { useQuery } from "@tanstack/react-query";
import { Wedding, CalendarEvent } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";

export default function Calendar() {
  const { toast } = useToast();
  
  // Fetch weddings data
  const { data: weddings, isLoading: weddingsLoading, error: weddingsError } = useQuery<Wedding[]>({
    queryKey: ["/api/weddings"],
  });
  
  // Fetch calendar events data - this would be implemented in a real API
  const { data: calendarEvents, isLoading: eventsLoading, error: eventsError } = useQuery<CalendarEvent[]>({
    queryKey: ["/api/calendar-events"],
    queryFn: async () => {
      // For the demo, return empty array since we don't have a real endpoint
      return [];
    },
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
    <div className="p-4 sm:p-6 lg:p-8">
      {isLoading ? (
        <div className="bg-white rounded-lg shadow h-[600px] animate-pulse"></div>
      ) : (
        <CalendarView
          weddings={weddings || []}
          events={calendarEvents || []}
        />
      )}
    </div>
  );
}
