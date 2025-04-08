import { useState } from "react";
import { MessageTemplates } from "@/components/messages/message-templates";
import { RecentMessages } from "@/components/messages/recent-messages";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MessageTemplate, Message, Couple } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function Messages() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [viewMessageId, setViewMessageId] = useState<number | null>(null);
  const [useTemplateId, setUseTemplateId] = useState<number | null>(null);
  const [selectedCoupleId, setSelectedCoupleId] = useState<number | null>(null);

  // Fetch templates
  const { data: templates, isLoading: templatesLoading } = useQuery<MessageTemplate[]>({
    queryKey: ["/api/message-templates"],
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to load message templates. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Fetch couples (for admin to select recipient)
  const { data: couples } = useQuery<Couple[]>({
    queryKey: ["/api/couples"],
    enabled: user?.role === "admin",
    queryFn: async () => {
      // This is a mock since we don't have the actual endpoint
      return [];
    },
  });

  // Get the current user's couple ID if they are a couple
  const { data: userCouple } = useQuery<Couple>({
    queryKey: ["/api/user/couple"],
    enabled: user?.role === "couple",
    queryFn: async () => {
      // This would be the actual endpoint in a real implementation
      return null;
    },
  });

  // Determine the couple ID for message fetching
  const coupleId = user?.role === "couple" ? userCouple?.id : selectedCoupleId;

  // Fetch messages
  const { data: messages, isLoading: messagesLoading } = useQuery<(Message & { couple?: Couple })[]>({
    queryKey: ["/api/couples", coupleId, "messages"],
    enabled: !!coupleId || user?.role === "admin",
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to load messages. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Get the viewed message
  const viewedMessage = viewMessageId ? messages?.find(m => m.id === viewMessageId) : null;

  // Get the used template
  const usedTemplate = useTemplateId ? templates?.find(t => t.id === useTemplateId) : null;

  // Add template mutation
  const addTemplateMutation = useMutation({
    mutationFn: async (template: Omit<MessageTemplate, "id" | "createdAt">) => {
      const response = await apiRequest("POST", "/api/message-templates", template);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/message-templates"] });
      toast({
        title: "Success",
        description: "Message template has been created successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create message template. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Template action handler
  const handleTemplateAction = (templateId: number, action: "use" | "edit" | "delete") => {
    if (action === "use") {
      setUseTemplateId(templateId);
    } else if (action === "edit") {
      // Handle edit in a full implementation
      toast({
        title: "Not Implemented",
        description: "Template editing is not implemented in this demo",
      });
    } else if (action === "delete") {
      // Handle delete in a full implementation
      toast({
        title: "Not Implemented",
        description: "Template deletion is not implemented in this demo",
      });
    }
  };

  // Add template handler
  const handleAddTemplate = (template: Omit<MessageTemplate, "id" | "createdAt">) => {
    addTemplateMutation.mutate(template);
  };

  // View message handler
  const handleViewMessage = (messageId: number) => {
    setViewMessageId(messageId);
  };

  // Send message handler
  const handleSendMessage = () => {
    // This would handle sending the message in a full implementation
    setUseTemplateId(null);
    toast({
      title: "Success",
      description: "Message has been sent successfully",
    });
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Message Templates Section */}
      {templatesLoading ? (
        <div className="mb-6 bg-white rounded-lg shadow h-64 animate-pulse"></div>
      ) : (
        <MessageTemplates
          templates={templates || []}
          onTemplateAction={handleTemplateAction}
          onAddTemplate={handleAddTemplate}
        />
      )}

      {/* Recent Messages Section */}
      {messagesLoading ? (
        <div className="bg-white rounded-lg shadow h-64 animate-pulse"></div>
      ) : (
        <RecentMessages
          messages={messages || []}
          onViewMessage={handleViewMessage}
        />
      )}

      {/* View Message Dialog */}
      <Dialog open={!!viewMessageId} onOpenChange={(open) => !open && setViewMessageId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Message Details</DialogTitle>
          </DialogHeader>
          
          {viewedMessage && (
            <div className="space-y-4">
              <div>
                <Label>Recipient</Label>
                <div className="text-sm mt-1">
                  {viewedMessage.couple 
                    ? `${viewedMessage.couple.partner1Name} & ${viewedMessage.couple.partner2Name}` 
                    : `Couple #${viewedMessage.coupleId}`}
                </div>
              </div>
              
              <div>
                <Label>Subject</Label>
                <div className="text-sm mt-1">{viewedMessage.subject}</div>
              </div>
              
              <div>
                <Label>Content</Label>
                <div className="text-sm mt-1 bg-gray-50 p-3 rounded-md whitespace-pre-wrap">
                  {viewedMessage.content}
                </div>
              </div>
              
              <div className="flex justify-between">
                <div>
                  <Label>Type</Label>
                  <div className="text-sm mt-1">{viewedMessage.type.toUpperCase()}</div>
                </div>
                
                <div>
                  <Label>Sent</Label>
                  <div className="text-sm mt-1">
                    {viewedMessage.sentAt 
                      ? new Date(viewedMessage.sentAt).toLocaleString() 
                      : "Not sent yet"}
                  </div>
                </div>
                
                <div>
                  <Label>Status</Label>
                  <div className="text-sm mt-1 capitalize">{viewedMessage.status}</div>
                </div>
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button onClick={() => setViewMessageId(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Use Template Dialog */}
      <Dialog open={!!useTemplateId} onOpenChange={(open) => !open && setUseTemplateId(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Send Message</DialogTitle>
            <DialogDescription>
              Use this template to send a message to a couple.
            </DialogDescription>
          </DialogHeader>
          
          {usedTemplate && (
            <div className="space-y-4">
              {user?.role === "admin" && (
                <div>
                  <Label htmlFor="couple">Recipient</Label>
                  <Select 
                    onValueChange={(value) => setSelectedCoupleId(Number(value))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a couple" />
                    </SelectTrigger>
                    <SelectContent>
                      {couples?.map((couple) => (
                        <SelectItem key={couple.id} value={couple.id.toString()}>
                          {couple.partner1Name} & {couple.partner2Name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              
              <div>
                <Label htmlFor="subject">Subject</Label>
                <Input id="subject" defaultValue={usedTemplate.subject} />
              </div>
              
              <div>
                <Label htmlFor="content">Content</Label>
                <Textarea id="content" className="min-h-[200px]" defaultValue={usedTemplate.content} />
              </div>
              
              <div>
                <Label htmlFor="type">Message Type</Label>
                <Select defaultValue="email">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="sms">SMS</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          
          <DialogFooter className="flex justify-between">
            <Button variant="outline" onClick={() => setUseTemplateId(null)}>
              Cancel
            </Button>
            <Button onClick={handleSendMessage}>Send Message</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
