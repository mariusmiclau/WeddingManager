import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { Wedding, CalendarEvent } from '@/lib/types';

interface GoogleCalendarSettings {
  googleCalendarSync: boolean;
  googleCalendarId?: string;
  sendInvitesToCouple: boolean;
  sendInvitesToOfficiant: boolean;
}

interface SyncWeddingToCalendarParams {
  weddingId: number;
  email?: string;
  calendarId?: string;
}

interface SyncFromGoogleCalendarParams {
  weddingId?: number;
  email?: string;
  calendarId?: string;
  timeMin?: string;
  timeMax?: string;
}

export function useGoogleCalendar() {
  const [calendarSettings, setCalendarSettings] = useState<GoogleCalendarSettings>({
    googleCalendarSync: false,
    googleCalendarId: '',
    sendInvitesToCouple: false,
    sendInvitesToOfficiant: false,
  });
  
  const queryClient = useQueryClient();
  
  // Fetch calendar settings
  const { isLoading: isLoadingSettings } = useQuery<GoogleCalendarSettings>({
    queryKey: ['/api/calendar-settings'],
    queryFn: async () => {
      try {
        // For the demo, return the local state since we don't have a real endpoint yet
        return calendarSettings;
      } catch (error) {
        console.error('Error fetching calendar settings:', error);
        return calendarSettings;
      }
    },
    onSuccess: (data) => {
      setCalendarSettings(data);
    },
  });
  
  // Save calendar settings
  const { mutate: saveCalendarSettings, isPending: isSavingSettings } = useMutation({
    mutationFn: async (settings: GoogleCalendarSettings) => {
      return apiRequest('/api/calendar-settings', {
        method: 'POST',
        data: settings,
      });
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Calendar settings saved',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/calendar-settings'] });
    },
    onError: (error) => {
      console.error('Error saving calendar settings:', error);
      toast({
        title: 'Error',
        description: 'Failed to save calendar settings',
        variant: 'destructive',
      });
    },
  });
  
  // Get Google authentication URL
  const { mutate: getGoogleAuthUrl, isPending: isGettingAuthUrl } = useMutation({
    mutationFn: async (redirectUri?: string) => {
      return apiRequest('/api/google-auth-url', {
        method: 'GET',
        params: { redirectUri },
      });
    },
    onSuccess: (data) => {
      if (data.authUrl) {
        // In a real app, we would redirect to this URL for OAuth flow
        window.open(data.authUrl, '_blank');
      } else {
        toast({
          title: 'Error',
          description: 'No authentication URL returned',
          variant: 'destructive',
        });
      }
    },
    onError: (error) => {
      console.error('Error getting Google auth URL:', error);
      toast({
        title: 'Error',
        description: 'Failed to get Google authentication URL',
        variant: 'destructive',
      });
    },
  });
  
  // Sync a wedding to Google Calendar
  const { mutate: syncWeddingToCalendar, isPending: isSyncingToCalendar } = useMutation({
    mutationFn: async (params: SyncWeddingToCalendarParams) => {
      return apiRequest(`/api/weddings/${params.weddingId}/sync-to-calendar`, {
        method: 'POST',
        data: {
          email: params.email,
          calendarId: params.calendarId || calendarSettings.googleCalendarId,
        },
      });
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Wedding synced to Google Calendar',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/calendar-events'] });
    },
    onError: (error) => {
      console.error('Error syncing wedding to calendar:', error);
      toast({
        title: 'Error',
        description: 'Failed to sync wedding to Google Calendar',
        variant: 'destructive',
      });
    },
  });
  
  // Sync events from Google Calendar
  const { mutate: syncFromGoogleCalendar, isPending: isSyncingFromCalendar } = useMutation({
    mutationFn: async (params: SyncFromGoogleCalendarParams) => {
      return apiRequest('/api/sync-from-google-calendar', {
        method: 'POST',
        data: {
          weddingId: params.weddingId,
          email: params.email,
          calendarId: params.calendarId || calendarSettings.googleCalendarId,
          timeMin: params.timeMin,
          timeMax: params.timeMax,
        },
      });
    },
    onSuccess: (data) => {
      toast({
        title: 'Success',
        description: `Synced ${data.events?.length || 0} events from Google Calendar`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/calendar-events'] });
    },
    onError: (error) => {
      console.error('Error syncing from Google Calendar:', error);
      toast({
        title: 'Error',
        description: 'Failed to sync events from Google Calendar',
        variant: 'destructive',
      });
    },
  });
  
  // Create a calendar event
  const { mutate: createCalendarEvent, isPending: isCreatingEvent } = useMutation({
    mutationFn: async (event: Omit<CalendarEvent, 'id' | 'createdAt'> & { syncToGoogle?: boolean }) => {
      return apiRequest('/api/calendar-events', {
        method: 'POST',
        data: event,
      });
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Calendar event created',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/calendar-events'] });
    },
    onError: (error) => {
      console.error('Error creating calendar event:', error);
      toast({
        title: 'Error',
        description: 'Failed to create calendar event',
        variant: 'destructive',
      });
    },
  });
  
  // Update a calendar event
  const { mutate: updateCalendarEvent, isPending: isUpdatingEvent } = useMutation({
    mutationFn: async ({ id, ...event }: CalendarEvent & { syncToGoogle?: boolean }) => {
      return apiRequest(`/api/calendar-events/${id}`, {
        method: 'PATCH',
        data: event,
      });
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Calendar event updated',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/calendar-events'] });
    },
    onError: (error) => {
      console.error('Error updating calendar event:', error);
      toast({
        title: 'Error',
        description: 'Failed to update calendar event',
        variant: 'destructive',
      });
    },
  });
  
  // Delete a calendar event
  const { mutate: deleteCalendarEvent, isPending: isDeletingEvent } = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/calendar-events/${id}`, {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Calendar event deleted',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/calendar-events'] });
    },
    onError: (error) => {
      console.error('Error deleting calendar event:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete calendar event',
        variant: 'destructive',
      });
    },
  });
  
  return {
    calendarSettings,
    setCalendarSettings,
    isLoadingSettings,
    saveCalendarSettings,
    isSavingSettings,
    getGoogleAuthUrl,
    isGettingAuthUrl,
    syncWeddingToCalendar,
    isSyncingToCalendar,
    syncFromGoogleCalendar,
    isSyncingFromCalendar,
    createCalendarEvent,
    isCreatingEvent,
    updateCalendarEvent,
    isUpdatingEvent,
    deleteCalendarEvent,
    isDeletingEvent,
  };
}