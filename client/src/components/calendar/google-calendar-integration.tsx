import { useState } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar, RefreshCw, Save } from 'lucide-react';
import { useGoogleCalendar } from '@/hooks/use-google-calendar';
import { useAuth } from '@/lib/auth';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Wedding } from '@/lib/types';
import { format } from 'date-fns';
import { toast } from '@/hooks/use-toast';

interface GoogleCalendarIntegrationProps {
  weddings?: Wedding[];
}

export function GoogleCalendarIntegration({ weddings = [] }: GoogleCalendarIntegrationProps) {
  const [selectedWeddingId, setSelectedWeddingId] = useState<number | null>(null);
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  
  const {
    calendarSettings,
    setCalendarSettings,
    saveCalendarSettings,
    isSavingSettings,
    getGoogleAuthUrl,
    isGettingAuthUrl,
    syncWeddingToCalendar,
    isSyncingToCalendar,
    syncFromGoogleCalendar,
    isSyncingFromCalendar,
  } = useGoogleCalendar();
  
  const handleCalendarToggle = (setting: keyof typeof calendarSettings) => {
    setCalendarSettings({
      ...calendarSettings,
      [setting]: !calendarSettings[setting],
    });
  };
  
  const handleSettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveCalendarSettings(calendarSettings);
  };
  
  const handleConnectGoogle = () => {
    // In a real app, we'd handle the OAuth2 flow
    if (!process.env.GOOGLE_CALENDAR_CREDENTIALS) {
      toast({
        title: 'Configuration Required',
        description: 'Google Calendar credentials need to be set up. Please contact the administrator.',
        variant: 'destructive',
      });
      return;
    }
    
    getGoogleAuthUrl();
  };
  
  const handleSyncWedding = (weddingId: number) => {
    if (!calendarSettings.googleCalendarSync) {
      toast({
        title: 'Google Calendar Sync Not Enabled',
        description: 'Please enable Google Calendar sync in settings first.',
        variant: 'destructive',
      });
      return;
    }
    
    syncWeddingToCalendar({
      weddingId,
      calendarId: calendarSettings.googleCalendarId,
    });
  };
  
  const handleSyncFromGoogle = () => {
    if (!calendarSettings.googleCalendarSync) {
      toast({
        title: 'Google Calendar Sync Not Enabled',
        description: 'Please enable Google Calendar sync in settings first.',
        variant: 'destructive',
      });
      return;
    }
    
    // Get events for the next 30 days
    const now = new Date();
    const thirtyDaysLater = new Date();
    thirtyDaysLater.setDate(now.getDate() + 30);
    
    syncFromGoogleCalendar({
      calendarId: calendarSettings.googleCalendarId,
      timeMin: now.toISOString(),
      timeMax: thirtyDaysLater.toISOString(),
    });
  };
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center">
          <Calendar className="h-5 w-5 mr-2" />
          Google Calendar Integration
        </CardTitle>
        <CardDescription>
          Sync your weddings and events with Google Calendar
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="settings">
          <TabsList className="mb-4">
            <TabsTrigger value="settings">Settings</TabsTrigger>
            <TabsTrigger value="sync">Sync</TabsTrigger>
          </TabsList>
          
          <TabsContent value="settings">
            <form onSubmit={handleSettingsSubmit} className="space-y-6">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <Label htmlFor="googleCalendarSync" className="text-base">Google Calendar Sync</Label>
                    <p className="text-sm text-gray-500">Sync events with Google Calendar</p>
                  </div>
                  <Switch 
                    id="googleCalendarSync" 
                    checked={calendarSettings.googleCalendarSync}
                    onCheckedChange={() => handleCalendarToggle("googleCalendarSync")}
                  />
                </div>
                
                {calendarSettings.googleCalendarSync && (
                  <div className="space-y-2">
                    <Label htmlFor="googleCalendarId">Google Calendar ID</Label>
                    <Input 
                      id="googleCalendarId" 
                      value={calendarSettings.googleCalendarId} 
                      onChange={(e) => setCalendarSettings(prev => ({
                        ...prev,
                        googleCalendarId: e.target.value
                      }))} 
                    />
                    <p className="text-sm text-gray-500 mt-1">
                      The ID of your Google Calendar to sync with. Leave empty to use primary calendar.
                    </p>
                  </div>
                )}
                
                <div className="space-y-4 mt-4">
                  <h3 className="text-lg font-medium">Invitation Settings</h3>
                  
                  <div className="flex justify-between items-center">
                    <div>
                      <Label htmlFor="sendInvitesToCouple" className="text-base">Send Invites to Couples</Label>
                      <p className="text-sm text-gray-500">Automatically send calendar invites to couples</p>
                    </div>
                    <Switch 
                      id="sendInvitesToCouple" 
                      checked={calendarSettings.sendInvitesToCouple}
                      onCheckedChange={() => handleCalendarToggle("sendInvitesToCouple")}
                    />
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <div>
                      <Label htmlFor="sendInvitesToOfficiant" className="text-base">Send Invites to Officiants</Label>
                      <p className="text-sm text-gray-500">Automatically send calendar invites to wedding officiants</p>
                    </div>
                    <Switch 
                      id="sendInvitesToOfficiant" 
                      checked={calendarSettings.sendInvitesToOfficiant}
                      onCheckedChange={() => handleCalendarToggle("sendInvitesToOfficiant")}
                    />
                  </div>
                </div>
                
                <div className="pt-4">
                  <Button type="button" variant="outline" onClick={handleConnectGoogle} disabled={isGettingAuthUrl}>
                    {isGettingAuthUrl ? "Connecting..." : "Connect to Google Calendar"}
                  </Button>
                </div>
              </div>
              
              <div className="flex justify-end">
                <Button type="submit" className="flex items-center" disabled={isSavingSettings}>
                  <Save className="h-4 w-4 mr-2" />
                  {isSavingSettings ? "Saving..." : "Save Settings"}
                </Button>
              </div>
            </form>
          </TabsContent>
          
          <TabsContent value="sync">
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-medium">Sync from Google Calendar</h3>
                  <Button 
                    variant="outline" 
                    className="flex items-center"
                    onClick={handleSyncFromGoogle}
                    disabled={isSyncingFromCalendar || !calendarSettings.googleCalendarSync}
                  >
                    <RefreshCw className={`h-4 w-4 mr-2 ${isSyncingFromCalendar ? 'animate-spin' : ''}`} />
                    {isSyncingFromCalendar ? "Syncing..." : "Sync Now"}
                  </Button>
                </div>
                
                <p className="text-sm text-gray-500">
                  Import events from your Google Calendar into the application.
                </p>
              </div>
              
              {isAdmin && weddings && weddings.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Sync Weddings to Google Calendar</h3>
                  
                  <div className="space-y-4">
                    {weddings.map((wedding) => (
                      <div 
                        key={wedding.id}
                        className="rounded-lg border p-4 flex justify-between items-center"
                      >
                        <div>
                          <p className="font-medium">
                            {wedding.couple?.partner1Name} & {wedding.couple?.partner2Name}
                          </p>
                          <p className="text-sm text-gray-500">
                            {format(new Date(wedding.weddingDate), 'PPP')} at {wedding.weddingTime}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => handleSyncWedding(wedding.id)}
                          disabled={isSyncingToCalendar || !calendarSettings.googleCalendarSync}
                        >
                          {selectedWeddingId === wedding.id && isSyncingToCalendar ? "Syncing..." : "Sync to Calendar"}
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {(!weddings || weddings.length === 0) && (
                <div className="p-4 border border-dashed rounded-lg text-center text-gray-500">
                  <p>No weddings found to sync</p>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
      
      <CardFooter className="flex justify-between text-sm text-gray-500">
        <p>Last synced: Never</p>
      </CardFooter>
      
      <Dialog>
        <DialogTrigger asChild>
          <Button className="hidden">Open Dialog</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Success</DialogTitle>
            <DialogDescription>
              Your calendar has been synced.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button>View Calendar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}