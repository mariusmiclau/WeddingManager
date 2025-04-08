import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FileText, Download, Copy, Edit, Plus, X, Trash } from "lucide-react";

interface DocumentTemplate {
  id: number;
  name: string;
  type: string;
  content: any;
  createdAt: string;
}

export default function Templates() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("ceremony-scripts");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<DocumentTemplate | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // Fetch document templates
  const { data: documentTemplates, isLoading } = useQuery<DocumentTemplate[]>({
    queryKey: ["/api/document-templates"],
    queryFn: async () => {
      // This is a placeholder since we don't have actual API
      // In a real implementation, this would call the API
      return [
        {
          id: 1,
          name: "Traditional Wedding Ceremony",
          type: "ceremony-script",
          content: { /* template content would be here */ },
          createdAt: new Date().toISOString()
        },
        {
          id: 2,
          name: "Contemporary Wedding Ceremony",
          type: "ceremony-script",
          content: { /* template content would be here */ },
          createdAt: new Date().toISOString()
        },
        {
          id: 3,
          name: "Standard Marriage Certificate",
          type: "certificate",
          content: { /* template content would be here */ },
          createdAt: new Date().toISOString()
        },
        {
          id: 4,
          name: "Wedding Fee Invoice",
          type: "invoice",
          content: { /* template content would be here */ },
          createdAt: new Date().toISOString()
        },
      ];
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to load document templates. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Filter templates by type
  const filteredTemplates = documentTemplates?.filter(template => {
    switch (activeTab) {
      case "ceremony-scripts":
        return template.type === "ceremony-script";
      case "certificates":
        return template.type === "certificate";
      case "invoices":
        return template.type === "invoice";
      default:
        return true;
    }
  });

  // Save template mutation
  const saveTemplateMutation = useMutation({
    mutationFn: async (template: DocumentTemplate) => {
      // This would be the actual API call in a real implementation
      return template;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/document-templates"] });
      setIsDialogOpen(false);
      toast({
        title: "Success",
        description: "Template has been saved successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save template. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete template mutation
  const deleteTemplateMutation = useMutation({
    mutationFn: async (templateId: number) => {
      // This would be the actual API call in a real implementation
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/document-templates"] });
      setIsDeleteDialogOpen(false);
      toast({
        title: "Success",
        description: "Template has been deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete template. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle template creation
  const handleCreateTemplate = () => {
    setSelectedTemplate(null);
    setIsDialogOpen(true);
  };

  // Handle template edit
  const handleEditTemplate = (template: DocumentTemplate) => {
    setSelectedTemplate(template);
    setIsDialogOpen(true);
  };

  // Handle template deletion prompt
  const handleDeletePrompt = (template: DocumentTemplate) => {
    setSelectedTemplate(template);
    setIsDeleteDialogOpen(true);
  };

  // Handle template deletion confirmation
  const handleDeleteConfirm = () => {
    if (selectedTemplate) {
      deleteTemplateMutation.mutate(selectedTemplate.id);
    }
  };

  // Handle save template
  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    
    const template = {
      id: selectedTemplate?.id || Math.floor(Math.random() * 1000),
      name: formData.get("name") as string,
      type: formData.get("type") as string,
      content: formData.get("content") as any, // In a real app, this would be structured content
      createdAt: new Date().toISOString()
    };

    saveTemplateMutation.mutate(template);
  };

  // Document type map for UI display
  const documentTypeMap = {
    "ceremony-script": "Ceremony Script",
    "certificate": "Certificate",
    "invoice": "Invoice"
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Document Templates</CardTitle>
            <CardDescription>
              Create and manage templates for wedding ceremonies, certificates, and other documents.
            </CardDescription>
          </div>
          <Button onClick={handleCreateTemplate}>
            <Plus className="h-4 w-4 mr-2" />
            New Template
          </Button>
        </CardHeader>
        
        <CardContent>
          <Tabs defaultValue="ceremony-scripts" value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-6">
              <TabsTrigger value="ceremony-scripts">Ceremony Scripts</TabsTrigger>
              <TabsTrigger value="certificates">Certificates</TabsTrigger>
              <TabsTrigger value="invoices">Invoices</TabsTrigger>
            </TabsList>
            
            <TabsContent value={activeTab}>
              {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-48 bg-gray-100 rounded-lg animate-pulse"></div>
                  ))}
                </div>
              ) : filteredTemplates && filteredTemplates.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredTemplates.map((template) => (
                    <div 
                      key={template.id}
                      className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-sm"
                    >
                      <div className="bg-gray-50 px-4 py-3 border-b border-gray-200 flex justify-between items-center">
                        <h3 className="font-medium text-gray-900 truncate">{template.name}</h3>
                        <div className="flex space-x-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleEditTemplate(template)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleDeletePrompt(template)}
                          >
                            <Trash className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      
                      <div className="p-4 flex flex-col h-32">
                        <div className="flex-1 flex items-center justify-center bg-gray-50 rounded-md">
                          <FileText className="h-12 w-12 text-gray-300" />
                        </div>
                        
                        <div className="mt-3 flex justify-end space-x-2">
                          <Button variant="outline" size="sm">
                            <Copy className="h-4 w-4 mr-1" />
                            Use
                          </Button>
                          <Button variant="outline" size="sm">
                            <Download className="h-4 w-4 mr-1" />
                            Export
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-gray-50 rounded-lg">
                  <FileText className="h-12 w-12 mx-auto text-gray-400 mb-3" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No templates found</h3>
                  <p className="text-gray-500 mb-4">
                    Create a new template to get started.
                  </p>
                  <Button onClick={handleCreateTemplate}>
                    <Plus className="h-4 w-4 mr-2" />
                    New Template
                  </Button>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Template Editor Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {selectedTemplate ? "Edit Template" : "Create New Template"}
            </DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSaveTemplate} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Template Name</Label>
                <Input 
                  id="name" 
                  name="name" 
                  defaultValue={selectedTemplate?.name || ""} 
                  required 
                />
              </div>
              <div>
                <Label htmlFor="type">Template Type</Label>
                <select 
                  id="type" 
                  name="type"
                  className="w-full rounded-md border border-input bg-background px-3 h-10" 
                  defaultValue={selectedTemplate?.type || "ceremony-script"}
                >
                  <option value="ceremony-script">Ceremony Script</option>
                  <option value="certificate">Certificate</option>
                  <option value="invoice">Invoice</option>
                </select>
              </div>
            </div>
            
            <div>
              <Label htmlFor="content">Template Content</Label>
              <Textarea 
                id="content" 
                name="content" 
                className="min-h-[300px] font-mono"
                defaultValue={selectedTemplate?.content ? JSON.stringify(selectedTemplate.content, null, 2) : ""}
                placeholder="Enter template content here..."
                required 
              />
              <p className="text-sm text-gray-500 mt-1">
                For this demo, enter content as text. In a real implementation, this would be a structured editor.
              </p>
            </div>
            
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                {selectedTemplate ? "Update Template" : "Create Template"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Template</DialogTitle>
          </DialogHeader>
          
          <p>Are you sure you want to delete the template "{selectedTemplate?.name}"?</p>
          <p className="text-gray-500 text-sm">This action cannot be undone.</p>
          
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              type="button" 
              variant="destructive" 
              onClick={handleDeleteConfirm}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
