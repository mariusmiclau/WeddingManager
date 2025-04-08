import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { Save, Bell, Key, User, Users, Calendar } from "lucide-react";

export default function Settings() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("account");
  
  // Form state
  const [accountForm, setAccountForm] = useState({
    fullName: user?.fullName || "",
    email: user?.email || "",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    smsNotifications: false,
    weddingReminders: true,
    systemUpdates: true,
  });
  
  const [calendarSettings, setCalendarSettings] = useState({
    googleCalendarSync: true,
    googleCalendarId: "c_652eff44f5e9533ede4712196a06c5181b27fd3e76f203bafc834b21a005635d@group.calendar.google.com",
    sendInvitesToCouple: true,
    sendInvitesToOfficiant: true,
  });
  
  // Only show team settings for admin
  const isAdmin = user?.role === "admin";
  
  // Handle account form change
  const handleAccountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setAccountForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };
  
  // Handle notification toggle
  const handleNotificationToggle = (setting: string) => {
    setNotificationSettings((prev) => ({
      ...prev,
      [setting]: !prev[setting as keyof typeof prev],
    }));
  };
  
  // Handle calendar toggle
  const handleCalendarToggle = (setting: string) => {
    setCalendarSettings((prev) => ({
      ...prev,
      [setting]: !prev[setting as keyof typeof prev],
    }));
  };
  
  // Handle account form submit
  const handleAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (accountForm.newPassword !== accountForm.confirmPassword) {
      toast({
        title: "Error",
        description: "New passwords do not match",
        variant: "destructive",
      });
      return;
    }
    
    // Here we would send the updated account info to the server
    toast({
      title: "Success",
      description: "Account settings updated successfully",
    });
  };
  
  // Handle notification settings submit
  const handleNotificationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Here we would send the updated notification settings to the server
    toast({
      title: "Success",
      description: "Notification settings updated successfully",
    });
  };
  
  // Handle calendar settings submit
  const handleCalendarSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Here we would send the updated calendar settings to the server
    toast({
      title: "Success",
      description: "Calendar settings updated successfully",
    });
  };
  
  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <Card>
        <CardHeader>
          <CardTitle>Settings</CardTitle>
          <CardDescription>
            Manage your account, notification preferences, and system settings.
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <Tabs defaultValue="account" value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-6">
              <TabsTrigger value="account" className="flex items-center">
                <User className="h-4 w-4 mr-2" />
                Account
              </TabsTrigger>
              <TabsTrigger value="notifications" className="flex items-center">
                <Bell className="h-4 w-4 mr-2" />
                Notifications
              </TabsTrigger>
              <TabsTrigger value="calendar" className="flex items-center">
                <Calendar className="h-4 w-4 mr-2" />
                Calendar
              </TabsTrigger>
              {isAdmin && (
                <TabsTrigger value="team" className="flex items-center">
                  <Users className="h-4 w-4 mr-2" />
                  Team
                </TabsTrigger>
              )}
            </TabsList>
            
            {/* Account Settings */}
            <TabsContent value="account">
              <form onSubmit={handleAccountSubmit} className="space-y-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Personal Information</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="fullName">Full Name</Label>
                      <Input 
                        id="fullName" 
                        name="fullName" 
                        value={accountForm.fullName} 
                        onChange={handleAccountChange} 
                      />
                    </div>
                    <div>
                      <Label htmlFor="email">Email Address</Label>
                      <Input 
                        id="email" 
                        name="email" 
                        type="email" 
                        value={accountForm.email} 
                        onChange={handleAccountChange} 
                      />
                    </div>
                  </div>
                </div>
                
                <Separator />
                
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Change Password</h3>
                  
                  <div>
                    <Label htmlFor="currentPassword">Current Password</Label>
                    <Input 
                      id="currentPassword" 
                      name="currentPassword" 
                      type="password" 
                      value={accountForm.currentPassword} 
                      onChange={handleAccountChange} 
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="newPassword">New Password</Label>
                      <Input 
                        id="newPassword" 
                        name="newPassword" 
                        type="password" 
                        value={accountForm.newPassword} 
                        onChange={handleAccountChange} 
                      />
                    </div>
                    <div>
                      <Label htmlFor="confirmPassword">Confirm New Password</Label>
                      <Input 
                        id="confirmPassword" 
                        name="confirmPassword" 
                        type="password" 
                        value={accountForm.confirmPassword} 
                        onChange={handleAccountChange} 
                      />
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-end">
                  <Button type="submit" className="flex items-center">
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </Button>
                </div>
              </form>
            </TabsContent>
            
            {/* Notification Settings */}
            <TabsContent value="notifications">
              <form onSubmit={handleNotificationSubmit} className="space-y-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Notification Preferences</h3>
                  
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <Label htmlFor="emailNotifications" className="text-base">Email Notifications</Label>
                        <p className="text-sm text-gray-500">Receive updates via email</p>
                      </div>
                      <Switch 
                        id="emailNotifications" 
                        checked={notificationSettings.emailNotifications}
                        onCheckedChange={() => handleNotificationToggle("emailNotifications")}
                      />
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <div>
                        <Label htmlFor="smsNotifications" className="text-base">SMS Notifications</Label>
                        <p className="text-sm text-gray-500">Receive updates via text message</p>
                      </div>
                      <Switch 
                        id="smsNotifications" 
                        checked={notificationSettings.smsNotifications}
                        onCheckedChange={() => handleNotificationToggle("smsNotifications")}
                      />
                    </div>
                  </div>
                </div>
                
                <Separator />
                
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Notification Types</h3>
                  
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <Label htmlFor="weddingReminders" className="text-base">Wedding Reminders</Label>
                        <p className="text-sm text-gray-500">Notifications about upcoming wedding events and deadlines</p>
                      </div>
                      <Switch 
                        id="weddingReminders" 
                        checked={notificationSettings.weddingReminders}
                        onCheckedChange={() => handleNotificationToggle("weddingReminders")}
                      />
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <div>
                        <Label htmlFor="systemUpdates" className="text-base">System Updates</Label>
                        <p className="text-sm text-gray-500">Notifications about system updates and maintenance</p>
                      </div>
                      <Switch 
                        id="systemUpdates" 
                        checked={notificationSettings.systemUpdates}
                        onCheckedChange={() => handleNotificationToggle("systemUpdates")}
                      />
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-end">
                  <Button type="submit" className="flex items-center">
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </Button>
                </div>
              </form>
            </TabsContent>
            
            {/* Calendar Settings */}
            <TabsContent value="calendar">
              <form onSubmit={handleCalendarSubmit} className="space-y-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Calendar Integration</h3>
                  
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
                    <div>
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
                        The ID of your Google Calendar to sync with
                      </p>
                    </div>
                  )}
                </div>
                
                <Separator />
                
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Calendar Event Settings</h3>
                  
                  <div className="space-y-4">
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
                </div>
                
                <div className="flex justify-end">
                  <Button type="submit" className="flex items-center">
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </Button>
                </div>
              </form>
            </TabsContent>
            
            {/* Team Settings (Admin Only) */}
            {isAdmin && (
              <TabsContent value="team">
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-medium">Team Members</h3>
                    <Button size="sm">Add Team Member</Button>
                  </div>
                  
                  <div className="border rounded-md">
                    <div className="p-4 border-b flex justify-between items-center">
                      <div>
                        <h4 className="font-medium">Admin User</h4>
                        <p className="text-sm text-gray-500">admin@example.com</p>
                      </div>
                      <Badge>Admin</Badge>
                    </div>
                    
                    <div className="p-4 border-b flex justify-between items-center">
                      <div>
                        <h4 className="font-medium">Rev. John Smith</h4>
                        <p className="text-sm text-gray-500">john.smith@example.com</p>
                      </div>
                      <Badge variant="outline">Officiant</Badge>
                    </div>
                    
                    <div className="p-4 flex justify-between items-center">
                      <div>
                        <h4 className="font-medium">Rev. Sarah Johnson</h4>
                        <p className="text-sm text-gray-500">sarah.johnson@example.com</p>
                      </div>
                      <Badge variant="outline">Officiant</Badge>
                    </div>
                  </div>
                  
                  <p className="text-sm text-gray-500">
                    Note: Team management functionality is not fully implemented in this demo.
                  </p>
                </div>
              </TabsContent>
            )}
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

function Badge({ children, variant = "default" }: { children: React.ReactNode; variant?: "default" | "outline" }) {
  return (
    <span className={`px-2 py-1 text-xs font-medium rounded-full ${variant === "default" ? "bg-primary-100 text-primary-800" : "border border-gray-200 text-gray-700"}`}>
      {children}
    </span>
  );
}
