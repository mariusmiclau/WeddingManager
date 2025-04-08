import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { UploadCloud } from "lucide-react";

interface DocumentUploadProps {
  weddingId: number;
}

export function DocumentUpload({ weddingId }: DocumentUploadProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [documentName, setDocumentName] = useState("");
  const [documentType, setDocumentType] = useState("");
  const [documentDescription, setDocumentDescription] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      
      // Auto-populate name if not already set
      if (!documentName) {
        setDocumentName(file.name.split('.')[0]);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedFile) {
      toast({
        title: "Error",
        description: "Please select a file to upload",
        variant: "destructive",
      });
      return;
    }
    
    if (!documentName || !documentType) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }
    
    setIsUploading(true);
    
    try {
      // In a real app, we'd create a FormData object and append the file
      // Since we're using mock data with in-memory storage, we'll simulate file data
      
      // Read the file as base64 to simulate file content
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          // Create document in the backend
          await apiRequest(
            'POST',
            `/api/weddings/${weddingId}/documents`,
            {
              name: documentName,
              type: documentType,
              content: {
                fileType: selectedFile.type,
                fileName: selectedFile.name,
                fileSize: selectedFile.size,
                uploadDate: new Date().toISOString(),
                description: documentDescription,
                uploadedBy: "User", // In a real app, this would come from the authenticated user
                // In a real implementation, we'd use the base64 data or store on a server
                fileData: selectedFile.size < 10000 ? reader.result : "file_too_large_for_preview"
              }
            }
          );
          
          toast({
            title: "Success",
            description: "Document uploaded successfully",
          });
          
          // Reset form and close dialog
          setDocumentName("");
          setDocumentType("");
          setDocumentDescription("");
          setSelectedFile(null);
          setIsOpen(false);
          
          // Invalidate the documents query to refetch
          queryClient.invalidateQueries({
            queryKey: [`/api/weddings/${weddingId}/documents`]
          });
        } catch (error) {
          console.error("Error uploading document:", error);
          toast({
            title: "Error",
            description: "There was a problem uploading the document. Please try again.",
            variant: "destructive",
          });
        } finally {
          setIsUploading(false);
        }
      };
      
      // Start reading the file as DataURL (base64)
      if (selectedFile.size < 5000000) { // Limit to ~5MB for demo
        reader.readAsDataURL(selectedFile);
      } else {
        // For large files, don't actually read the content in this demo
        // Create a synthetic event for the onloadend handler
        const event = {
          target: {
            result: "file_too_large_for_preview"
          }
        } as any;
        reader.onloadend(event);
      }
    } catch (error) {
      console.error("Error processing file:", error);
      toast({
        title: "Error",
        description: "There was a problem processing the file. Please try again.",
        variant: "destructive",
      });
      setIsUploading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <UploadCloud className="h-4 w-4" />
          Upload Document
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Upload Document</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid w-full gap-2">
            <Label htmlFor="document-file">Select File</Label>
            <Input 
              id="document-file" 
              type="file" 
              onChange={handleFileChange}
              className="cursor-pointer"
            />
            {selectedFile && (
              <p className="text-sm text-muted-foreground">
                {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
              </p>
            )}
          </div>
          
          <div className="grid w-full gap-2">
            <Label htmlFor="document-name">Document Name *</Label>
            <Input 
              id="document-name" 
              type="text" 
              value={documentName}
              onChange={(e) => setDocumentName(e.target.value)}
              placeholder="ID Document, Birth Certificate, etc."
              required
            />
          </div>
          
          <div className="grid w-full gap-2">
            <Label htmlFor="document-type">Document Type *</Label>
            <Select value={documentType} onValueChange={setDocumentType} required>
              <SelectTrigger id="document-type">
                <SelectValue placeholder="Select document type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="id">ID Document</SelectItem>
                <SelectItem value="certificate">Certificate</SelectItem>
                <SelectItem value="contract">Contract</SelectItem>
                <SelectItem value="application">Application</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="grid w-full gap-2">
            <Label htmlFor="document-description">Description (Optional)</Label>
            <Textarea 
              id="document-description" 
              value={documentDescription}
              onChange={(e) => setDocumentDescription(e.target.value)}
              placeholder="Additional information about this document..."
              rows={3}
            />
          </div>
          
          <DialogFooter className="sm:justify-end">
            <DialogClose asChild>
              <Button type="button" variant="secondary" disabled={isUploading}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={isUploading}>
              {isUploading ? "Uploading..." : "Upload"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}