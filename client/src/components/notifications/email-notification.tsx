import { useState } from "react";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/queryClient";
import { TimelineEvent } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { Send, RefreshCw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface EmailNotificationProps {
  event: TimelineEvent;
  onSuccess?: () => void;
  buttonLabel?: string;
  variant?: "outline" | "ghost" | "link" | "default" | "destructive" | "secondary";
  size?: "default" | "sm" | "lg" | "icon";
  showIcon?: boolean;
}

export function EmailNotification({
  event,
  onSuccess,
  buttonLabel = "Send Notification",
  variant = "default",
  size = "default",
  showIcon = true,
}: EmailNotificationProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();

  const handleSendNotification = async () => {
    try {
      setIsLoading(true);
      const response = await apiRequest(`/api/timeline/${event.id}/send-notification`, "POST");

      if (response.ok) {
        toast({
          title: "Success",
          description: "Email notification sent successfully",
          variant: "default",
        });
        if (onSuccess) {
          onSuccess();
        }
        setIsOpen(false);
      } else {
        const error = await response.json();
        throw new Error(error.message || "Failed to send notification");
      }
    } catch (error) {
      console.error("Error sending notification:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to send notification",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button 
          variant={variant} 
          size={size}
          disabled={event.reminderSent || isLoading}
        >
          {showIcon && (event.reminderSent ? <RefreshCw className="mr-2 h-4 w-4" /> : <Send className="mr-2 h-4 w-4" />)}
          {event.reminderSent ? "Resend Notification" : buttonLabel}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Send Email Notification</DialogTitle>
          <DialogDescription>
            This will send an email notification to both partners about the "{event.title}" event.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <h3 className="font-medium">Event Details</h3>
            <div className="rounded-md bg-slate-50 p-3 text-sm">
              <p className="font-semibold">{event.title}</p>
              <p className="text-slate-500">Date: {new Date(event.eventDate).toLocaleDateString()}</p>
              {event.description && (
                <p className="mt-2 text-slate-600">{event.description}</p>
              )}
              <p className="mt-2 text-xs text-slate-400">
                {event.reminderSent ? "Reminder already sent" : "No reminder sent yet"}
              </p>
            </div>
          </div>
          <div className="flex justify-end space-x-2">
            <Button
              variant="outline"
              onClick={() => setIsOpen(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSendNotification}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Send Notification
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface SendAllRemindersButtonProps {
  onSuccess?: () => void;
}

export function SendAllRemindersButton({ onSuccess }: SendAllRemindersButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSendAllReminders = async () => {
    try {
      setIsLoading(true);
      const response = await apiRequest("/api/notifications/send-reminders", "POST");

      if (response.ok) {
        toast({
          title: "Success",
          description: "All due reminders have been sent",
          variant: "default",
        });
        if (onSuccess) {
          onSuccess();
        }
      } else {
        const error = await response.json();
        throw new Error(error.message || "Failed to send reminders");
      }
    } catch (error) {
      console.error("Error sending reminders:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to send reminders",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button onClick={handleSendAllReminders} disabled={isLoading}>
      {isLoading ? (
        <>
          <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
          Sending...
        </>
      ) : (
        <>
          <Send className="mr-2 h-4 w-4" />
          Send All Due Reminders
        </>
      )}
    </Button>
  );
}