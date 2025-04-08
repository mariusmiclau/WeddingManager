import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { CalendarIcon, ClockIcon } from 'lucide-react';
import { format, set } from 'date-fns';
import { CalendarEvent, Wedding } from '@/lib/types';
import { useGoogleCalendar } from '@/hooks/use-google-calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface CalendarEventFormProps {
  event?: CalendarEvent;
  weddings?: Wedding[];
  onSuccess?: () => void;
  onCancel?: () => void;
}

const formSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  startDate: z.date(),
  startTime: z.string(),
  endDate: z.date(),
  endTime: z.string(),
  allDay: z.boolean().default(false),
  weddingId: z.coerce.number(),
  syncToGoogle: z.boolean().default(true),
});

type FormValues = z.infer<typeof formSchema>;

export function CalendarEventForm({ event, weddings = [], onSuccess, onCancel }: CalendarEventFormProps) {
  const [isTimePickerOpen, setIsTimePickerOpen] = useState(false);
  
  const { 
    createCalendarEvent, 
    isCreatingEvent, 
    updateCalendarEvent, 
    isUpdatingEvent,
    calendarSettings,
  } = useGoogleCalendar();
  
  // Prepare default values from event if provided
  const defaultValues: Partial<FormValues> = event 
    ? {
        title: event.title,
        description: event.description || '',
        startDate: new Date(event.startDate),
        startTime: format(new Date(event.startDate), 'HH:mm'),
        endDate: new Date(event.endDate),
        endTime: format(new Date(event.endDate), 'HH:mm'),
        allDay: event.allDay || false,
        weddingId: event.weddingId,
        syncToGoogle: !!calendarSettings.googleCalendarSync,
      }
    : {
        title: '',
        description: '',
        startDate: new Date(),
        startTime: '09:00',
        endDate: new Date(),
        endTime: '10:00',
        allDay: false,
        weddingId: weddings?.[0]?.id || 0,
        syncToGoogle: !!calendarSettings.googleCalendarSync,
      };
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });
  
  const allDay = form.watch('allDay');
  
  const onSubmit = (values: FormValues) => {
    // Combine date and time
    const startDateTime = combineDateAndTime(values.startDate, values.startTime);
    const endDateTime = combineDateAndTime(values.endDate, values.endTime);
    
    if (event) {
      // Update existing event
      updateCalendarEvent({
        id: event.id,
        title: values.title,
        description: values.description || null,
        startDate: startDateTime,
        endDate: endDateTime,
        allDay: values.allDay,
        weddingId: values.weddingId,
        createdAt: event.createdAt,
        googleEventId: event.googleEventId,
        syncToGoogle: values.syncToGoogle,
      });
    } else {
      // Create new event
      createCalendarEvent({
        title: values.title,
        description: values.description || null,
        startDate: startDateTime,
        endDate: endDateTime,
        allDay: values.allDay,
        weddingId: values.weddingId,
        syncToGoogle: values.syncToGoogle,
      });
    }
    
    if (onSuccess) {
      onSuccess();
    }
  };
  
  // Helper function to combine date and time
  const combineDateAndTime = (date: Date, time: string): Date => {
    const [hours, minutes] = time.split(':').map(Number);
    return set(date, { hours, minutes, seconds: 0, milliseconds: 0 });
  };
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Event Title</FormLabel>
              <FormControl>
                <Input placeholder="Enter event title" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Enter event description (optional)" 
                  className="resize-none" 
                  {...field} 
                  value={field.value || ''}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="weddingId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Wedding</FormLabel>
              <Select
                onValueChange={field.onChange}
                value={field.value.toString()}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a wedding" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="0">None (General event)</SelectItem>
                  {weddings.map((wedding) => (
                    <SelectItem key={wedding.id} value={wedding.id.toString()}>
                      {wedding.couple?.partner1Name} & {wedding.couple?.partner2Name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="flex flex-col space-y-4 sm:flex-row sm:space-x-4 sm:space-y-0">
          <FormField
            control={form.control}
            name="startDate"
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormLabel>Start Date</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant={"outline"}
                        className={cn(
                          "pl-3 text-left font-normal",
                          !field.value && "text-muted-foreground"
                        )}
                      >
                        {field.value ? (
                          format(field.value, "PPP")
                        ) : (
                          <span>Pick a date</span>
                        )}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />
          
          {!allDay && (
            <FormField
              control={form.control}
              name="startTime"
              render={({ field }) => (
                <FormItem className="flex-1">
                  <FormLabel>Start Time</FormLabel>
                  <div className="relative">
                    <FormControl>
                      <Input
                        type="time"
                        {...field}
                      />
                    </FormControl>
                    <ClockIcon className="absolute right-3 top-2.5 h-4 w-4 opacity-50" />
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
        </div>
        
        <div className="flex flex-col space-y-4 sm:flex-row sm:space-x-4 sm:space-y-0">
          <FormField
            control={form.control}
            name="endDate"
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormLabel>End Date</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant={"outline"}
                        className={cn(
                          "pl-3 text-left font-normal",
                          !field.value && "text-muted-foreground"
                        )}
                      >
                        {field.value ? (
                          format(field.value, "PPP")
                        ) : (
                          <span>Pick a date</span>
                        )}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />
          
          {!allDay && (
            <FormField
              control={form.control}
              name="endTime"
              render={({ field }) => (
                <FormItem className="flex-1">
                  <FormLabel>End Time</FormLabel>
                  <div className="relative">
                    <FormControl>
                      <Input
                        type="time"
                        {...field}
                      />
                    </FormControl>
                    <ClockIcon className="absolute right-3 top-2.5 h-4 w-4 opacity-50" />
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
        </div>
        
        <FormField
          control={form.control}
          name="allDay"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>All day event</FormLabel>
                <FormDescription>
                  Event will be scheduled for the entire day
                </FormDescription>
              </div>
            </FormItem>
          )}
        />
        
        {calendarSettings.googleCalendarSync && (
          <FormField
            control={form.control}
            name="syncToGoogle"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel>Sync to Google Calendar</FormLabel>
                  <FormDescription>
                    This event will be synced to your connected Google Calendar
                  </FormDescription>
                </div>
              </FormItem>
            )}
          />
        )}
        
        <div className="flex justify-end space-x-2">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button 
            type="submit"
            disabled={isCreatingEvent || isUpdatingEvent}
          >
            {isCreatingEvent || isUpdatingEvent ? 'Saving...' : event ? 'Update Event' : 'Create Event'}
          </Button>
        </div>
      </form>
    </Form>
  );
}