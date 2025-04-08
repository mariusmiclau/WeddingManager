import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TimelineEvent } from "@shared/schema";
import { format, isPast, isFuture, isToday } from "date-fns";
import { Check, Plus, Calendar, FileText } from "lucide-react";
import { EmailNotification } from "@/components/notifications/email-notification";
import { CompleteEventButton } from "./complete-event-button";
import { queryClient } from "@/lib/queryClient";

interface WeddingTimelineProps {
  events: TimelineEvent[];
}

export function WeddingTimeline({ events }: WeddingTimelineProps) {
  // Sort events by date
  const sortedEvents = [...events].sort((a, b) => {
    return new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime();
  });
  
  // Find the current or next pending event
  const getCurrentEventIndex = () => {
    const today = new Date();
    
    // First look for a current event
    const currentIndex = sortedEvents.findIndex(event => event.status === "current");
    if (currentIndex !== -1) return currentIndex;
    
    // Then look for the next pending event
    for (let i = 0; i < sortedEvents.length; i++) {
      const eventDate = new Date(sortedEvents[i].eventDate);
      if (sortedEvents[i].status === "pending" && (isToday(eventDate) || isFuture(eventDate))) {
        return i;
      }
    }
    
    return -1;
  };
  
  const currentEventIndex = getCurrentEventIndex();
  
  return (
    <div className="relative">
      <div className="timeline-line"></div>
      
      <div className="space-y-6">
        {sortedEvents.map((event, index) => {
          const eventDate = new Date(event.eventDate);
          const isPastEvent = isPast(eventDate) && !isToday(eventDate);
          const isCurrentEvent = index === currentEventIndex;
          
          // Determine icon and styles based on event status
          let iconComponent;
          let bgColor = "bg-gray-100";
          let borderColor = "border-white";
          
          if (event.status === "completed") {
            iconComponent = <Check className="h-4 w-4 text-green-600" />;
            bgColor = "bg-green-100";
          } else if (isCurrentEvent) {
            iconComponent = <Plus className="h-4 w-4 text-primary-600" />;
            bgColor = "bg-primary-100";
            borderColor = "border-primary-200";
          } else if (event.status === "pending") {
            if (event.title.includes("Wedding")) {
              iconComponent = <Calendar className="h-4 w-4 text-gray-400" />;
            } else if (event.title.includes("Certificate")) {
              iconComponent = <FileText className="h-4 w-4 text-gray-400" />;
            } else {
              iconComponent = <Calendar className="h-4 w-4 text-gray-400" />;
            }
          }
          
          return (
            <div key={event.id} className="relative pl-10">
              <div className={`absolute left-0 flex items-center justify-center w-8 h-8 rounded-full ${bgColor} border-4 ${borderColor} z-10`}>
                {iconComponent}
              </div>
              <div className={`bg-white p-4 rounded-lg shadow-sm ${isCurrentEvent ? 'border-2 border-primary-200' : ''}`}>
                <div className="flex justify-between items-center mb-1">
                  <h4 className="font-medium text-gray-900">{event.title}</h4>
                  <span className="text-xs text-gray-500">
                    {event.status === "completed" 
                      ? "Completed" 
                      : isCurrentEvent 
                        ? <span className="text-primary-600 font-medium">Next Action</span>
                        : "Upcoming"}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mb-1">
                  {format(eventDate, "MMMM d, yyyy")}
                </p>
                <p className="text-sm text-gray-600">{event.description}</p>
                
                {(isCurrentEvent || event.status === "pending") && (
                  <div className="mt-2 flex justify-end space-x-2">
                    <EmailNotification
                      event={event}
                      variant="outline"
                      size="sm"
                      buttonLabel="Send Reminder"
                    />
                    {(isCurrentEvent || (isPastEvent && event.status !== "completed")) && (
                      <CompleteEventButton
                        event={event}
                        variant="outline"
                        size="sm"
                        onSuccess={() => {
                          // Refresh the data after completing an event
                          queryClient.invalidateQueries({ queryKey: ['/api/weddings'] });
                        }}
                      />
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
