import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { 
  ChevronLeft, 
  ChevronRight, 
  CalendarDays, 
  Calendar as CalendarIcon, 
  Clock
} from "lucide-react";
import { format, addMonths, subMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay, isToday } from "date-fns";
import { Wedding, CalendarEvent } from "@/lib/types";

interface CalendarViewProps {
  weddings: Wedding[];
  events: CalendarEvent[];
}

export function CalendarView({ weddings, events }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [currentView, setCurrentView] = useState<"month" | "week" | "day">("month");
  
  const prevMonth = () => {
    setCurrentDate(subMonths(currentDate, 1));
  };
  
  const nextMonth = () => {
    setCurrentDate(addMonths(currentDate, 1));
  };
  
  const goToToday = () => {
    setCurrentDate(new Date());
  };
  
  // Function to get all calendar cells for month view
  const getCalendarCells = () => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);
    
    const rows = [];
    let days = [];
    let day = startDate;
    
    while (day <= endDate) {
      for (let i = 0; i < 7; i++) {
        const cloneDay = day;
        days.push(day);
        day = addDays(day, 1);
      }
      rows.push(days);
      days = [];
    }
    
    return rows;
  };
  
  // Function to find events/weddings for a specific day
  const getDayEvents = (day: Date) => {
    // Find weddings on this day
    const dayWeddings = weddings.filter(wedding => {
      const weddingDate = new Date(wedding.weddingDate);
      return isSameDay(weddingDate, day);
    });
    
    // Find calendar events on this day
    const dayEvents = events.filter(event => {
      const eventStartDate = new Date(event.startDate);
      return isSameDay(eventStartDate, day);
    });
    
    return [...dayWeddings.map(wedding => ({
      id: `wedding-${wedding.id}`,
      title: `${wedding.couple?.partner1Name?.split(' ')[0] || ''} & ${wedding.couple?.partner2Name?.split(' ')[0] || ''} Wedding`,
      type: 'wedding',
      time: wedding.weddingTime,
      color: 'bg-primary-100 text-primary-800',
    })), ...dayEvents.map(event => ({
      id: `event-${event.id}`,
      title: event.title,
      type: 'event',
      time: format(new Date(event.startDate), 'h:mm a'),
      color: event.weddingId ? 'bg-yellow-100 text-yellow-800' : 'bg-blue-100 text-blue-800',
    }))];
  };
  
  return (
    <Card className="shadow rounded-lg">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
        <div className="flex items-center">
          <Button variant="ghost" size="icon" onClick={prevMonth}>
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <h2 className="ml-4 text-lg font-semibold text-gray-900">
            {format(currentDate, "MMMM yyyy")}
          </h2>
          <Button variant="ghost" size="icon" onClick={nextMonth}>
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>
        
        <div className="flex">
          <Button
            variant="outline"
            size="sm"
            onClick={goToToday}
            className="ml-6"
          >
            Today
          </Button>
          <div className="ml-6 flex">
            <Button
              variant={currentView === "month" ? "default" : "outline"}
              size="sm"
              className="rounded-l-md rounded-r-none"
              onClick={() => setCurrentView("month")}
            >
              Month
            </Button>
            <Button
              variant={currentView === "week" ? "default" : "outline"}
              size="sm"
              className="rounded-none"
              onClick={() => setCurrentView("week")}
            >
              Week
            </Button>
            <Button
              variant={currentView === "day" ? "default" : "outline"}
              size="sm"
              className="rounded-r-md rounded-l-none"
              onClick={() => setCurrentView("day")}
            >
              Day
            </Button>
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-7 text-xs leading-6 text-gray-500 border-b border-gray-200">
        <div className="py-2 text-center">Sun</div>
        <div className="py-2 text-center">Mon</div>
        <div className="py-2 text-center">Tue</div>
        <div className="py-2 text-center">Wed</div>
        <div className="py-2 text-center">Thu</div>
        <div className="py-2 text-center">Fri</div>
        <div className="py-2 text-center">Sat</div>
      </div>
      
      <div className="grid grid-cols-7 text-sm">
        {getCalendarCells().map((row, rowIndex) => (
          <React.Fragment key={`row-${rowIndex}`}>
            {row.map((day, dayIndex) => {
              const dayEvents = getDayEvents(day);
              const isCurrentMonth = isSameMonth(day, currentDate);
              const isToday = isSameDay(day, new Date());
              
              return (
                <div 
                  key={`cell-${rowIndex}-${dayIndex}`} 
                  className={`h-32 border border-gray-200 p-1 relative
                    ${!isCurrentMonth ? 'bg-gray-50' : ''}
                    ${isToday ? 'bg-primary-50' : ''}
                  `}
                >
                  <span 
                    className={`flex h-6 w-6 items-center justify-center
                      ${isToday ? 'rounded-full bg-primary-600 text-white' : ''}
                      ${!isCurrentMonth ? 'text-gray-400' : ''}
                    `}
                  >
                    {format(day, "d")}
                  </span>
                  
                  <div className="absolute left-1 right-1 top-7 space-y-1 overflow-y-auto max-h-[calc(100%-35px)]">
                    {dayEvents.map((event, index) => (
                      <div 
                        key={`event-${event.id}-${index}`}
                        className={`${event.color} text-xs p-1 rounded truncate flex items-center`}
                      >
                        {event.type === 'wedding' ? (
                          <CalendarDays className="h-3 w-3 mr-1 flex-shrink-0" />
                        ) : (
                          <Clock className="h-3 w-3 mr-1 flex-shrink-0" />
                        )}
                        <span className="truncate">{event.title}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>
    </Card>
  );
}
