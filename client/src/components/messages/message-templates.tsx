import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageTemplate } from "@/lib/types";
import { Edit, Trash, Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const templateSchema = z.object({
  name: z.string().min(1, "Name is required"),
  subject: z.string().min(1, "Subject is required"),
  content: z.string().min(1, "Content is required"),
});

type TemplateFormValues = z.infer<typeof templateSchema>;

interface MessageTemplatesProps {
  templates: MessageTemplate[];
  onTemplateAction: (templateId: number, action: "use" | "edit" | "delete") => void;
  onAddTemplate: (template: Omit<MessageTemplate, "id" | "createdAt">) => void;
}

export function MessageTemplates({ templates, onTemplateAction, onAddTemplate }: MessageTemplatesProps) {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const { toast } = useToast();
  
  const form = useForm<TemplateFormValues>({
    resolver: zodResolver(templateSchema),
    defaultValues: {
      name: "",
      subject: "",
      content: "",
    },
  });
  
  const handleAddTemplate = (data: TemplateFormValues) => {
    onAddTemplate(data);
    setIsAddDialogOpen(false);
    form.reset();
    toast({
      title: "Template created",
      description: "The message template has been created successfully",
    });
  };
  
  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>Message Templates</CardTitle>
        <CardDescription>
          Pre-configured message templates for common communications with couples.
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((template) => (
            <div
              key={template.id}
              className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-sm"
            >
              <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 flex justify-between items-center">
                <h4 className="font-medium text-gray-900">{template.name}</h4>
                <div className="flex space-x-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => onTemplateAction(template.id, "edit")}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => onTemplateAction(template.id, "delete")}
                  >
                    <Trash className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="p-4">
                <p className="text-sm text-gray-600 line-clamp-3">
                  {template.content}
                </p>
                <div className="mt-3 flex justify-end">
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-primary-600 bg-primary-50 hover:bg-primary-100"
                    onClick={() => onTemplateAction(template.id, "use")}
                  >
                    Use Template
                  </Button>
                </div>
              </div>
            </div>
          ))}
          
          {/* Add New Template Card */}
          <div
            className="border border-dashed border-gray-300 rounded-lg overflow-hidden hover:border-gray-400 flex items-center justify-center p-8 cursor-pointer"
            onClick={() => setIsAddDialogOpen(true)}
          >
            <div className="flex flex-col items-center text-gray-500 hover:text-gray-700">
              <Plus className="h-8 w-8" />
              <span className="mt-2 text-sm font-medium">Add New Template</span>
            </div>
          </div>
        </div>
      </CardContent>
      
      {/* Add Template Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Message Template</DialogTitle>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleAddTemplate)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Template Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Welcome Message" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="subject"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email Subject</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Welcome to St. Mary's Church" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Template Content</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Your message content here..."
                        className="min-h-[200px]"
                        {...field}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">Save Template</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
