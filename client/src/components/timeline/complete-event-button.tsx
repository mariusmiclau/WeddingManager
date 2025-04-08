import { useState } from "react";
import { Button } from "@/components/ui/button";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { TimelineEvent } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { Check, RefreshCw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface CompleteEventButtonProps {
  event: TimelineEvent;
  onSuccess?: () => void;
  variant?: "outline" | "ghost" | "link" | "default" | "destructive" | "secondary";
  size?: "default" | "sm" | "lg" | "icon";
  showIcon?: boolean;
}

export function CompleteEventButton({
  event,
  onSuccess,
  variant = "default",
  size = "default",
  showIcon = true,
}: CompleteEventButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();

  const handleCompleteEvent = async () => {
    try {
      setIsLoading(true);
      const response = await apiRequest(`/api/timeline/${event.id}`, "PATCH", 
        JSON.stringify({
          status: "completed"
        })
      );

      if (response.ok) {
        toast({
          title: "Success",
          description: "Event marked as completed",
          variant: "default",
        });
        
        // Invalidate queries to refresh the data
        queryClient.invalidateQueries({ queryKey: ["/api/weddings"] });
        
        if (onSuccess) {
          onSuccess();
        }
        setIsOpen(false);
      } else {
        const error = await response.json();
        throw new Error(error.message || "Failed to complete event");
      }
    } catch (error) {
      console.error("Error completing event:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to complete event",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Don't show the button if the event is already completed
  if (event.status === "completed") {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button 
          variant={variant} 
          size={size}
          disabled={isLoading}
          className="bg-green-100 text-green-800 hover:bg-green-200 border-green-300"
        >
          {showIcon && <Check className="mr-2 h-4 w-4" />}
          Mark Complete
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Complete Timeline Event</DialogTitle>
          <DialogDescription>
            Are you sure you want to mark this event as completed? This will progress the wedding to its next step.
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
              onClick={handleCompleteEvent}
              disabled={isLoading}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Completing...
                </>
              ) : (
                <>
                  <Check className="mr-2 h-4 w-4" />
                  Mark as Completed
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}