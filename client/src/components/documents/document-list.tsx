import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Document } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { FileIcon, Download, Trash2, FileText, Calendar, Info } from "lucide-react";
import { DocumentUpload } from "./document-upload";

interface DocumentListProps {
  weddingId: number;
}

export function DocumentList({ weddingId }: DocumentListProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [documentToDelete, setDocumentToDelete] = useState<number | null>(null);

  // Fetch documents for this wedding
  const { data: documents, isLoading, error } = useQuery<Document[]>({
    queryKey: [`/api/weddings/${weddingId}/documents`],
  });

  // Handle document deletion
  const handleDeleteDocument = async () => {
    if (!documentToDelete) return;
    
    try {
      await apiRequest(
        'DELETE',
        `/api/documents/${documentToDelete}`
      );
      
      toast({
        title: "Success",
        description: "Document deleted successfully",
      });
      
      // Invalidate the documents query to refetch
      queryClient.invalidateQueries({
        queryKey: [`/api/weddings/${weddingId}/documents`]
      });
    } catch (error) {
      console.error("Error deleting document:", error);
      toast({
        title: "Error",
        description: "There was a problem deleting the document. Please try again.",
        variant: "destructive",
      });
    } finally {
      setDocumentToDelete(null);
    }
  };

  // Simulate document download
  const handleDownload = (document: Document) => {
    toast({
      title: "Download Started",
      description: `Downloading ${document.name}...`,
    });
    
    // In a real app, this would trigger an actual download
    // For this demo, we'll just show a success message after a short delay
    setTimeout(() => {
      toast({
        title: "Download Complete",
        description: `${document.name} has been downloaded.`,
      });
    }, 1500);
  };

  // Document type display map
  const documentTypeMap: Record<string, { label: string, color: string }> = {
    id: { label: "ID Document", color: "bg-blue-100 text-blue-800" },
    certificate: { label: "Certificate", color: "bg-green-100 text-green-800" },
    contract: { label: "Contract", color: "bg-purple-100 text-purple-800" },
    application: { label: "Application", color: "bg-yellow-100 text-yellow-800" },
    other: { label: "Other", color: "bg-gray-100 text-gray-800" }
  };

  // Format file size for display
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">Documents</h3>
        <DocumentUpload weddingId={weddingId} />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div 
              key={i} 
              className="h-36 animate-pulse bg-gray-100 rounded-lg"
            ></div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-red-50 p-4 rounded-md text-red-800">
          Error loading documents. Please try again.
        </div>
      ) : documents && documents.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {documents.map((document) => {
            const fileInfo = document.content as any;
            const docType = document.type in documentTypeMap 
              ? documentTypeMap[document.type] 
              : documentTypeMap.other;
              
            return (
              <Card key={document.id} className="overflow-hidden">
                <CardHeader className="p-4 pb-2 bg-gray-50">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center">
                      <FileIcon className="h-5 w-5 mr-2 text-gray-500" />
                      <CardTitle className="text-base truncate">{document.name}</CardTitle>
                    </div>
                    <Badge className={docType.color}>{docType.label}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-3">
                  <div className="mb-3 text-xs text-gray-500 flex items-center">
                    <FileText className="h-3.5 w-3.5 mr-1" />
                    <span>{fileInfo.fileName}</span>
                  </div>
                  
                  <div className="flex justify-between text-xs text-gray-500 mb-3">
                    <div className="flex items-center">
                      <Info className="h-3.5 w-3.5 mr-1" />
                      <span>{formatFileSize(fileInfo.fileSize)}</span>
                    </div>
                    <div className="flex items-center">
                      <Calendar className="h-3.5 w-3.5 mr-1" />
                      <span>
                        {new Date(fileInfo.uploadDate).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  
                  {fileInfo.description && (
                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">{fileInfo.description}</p>
                  )}
                  
                  <div className="flex justify-end space-x-2 mt-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="text-xs"
                      onClick={() => handleDownload(document)}
                    >
                      <Download className="h-3.5 w-3.5 mr-1" />
                      Download
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={() => setDocumentToDelete(document.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" />
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-8 text-center">
          <FileText className="h-12 w-12 mx-auto text-gray-400 mb-4" />
          <h4 className="text-lg font-medium text-gray-900 mb-1">No Documents Yet</h4>
          <p className="text-gray-600 mb-4">
            Upload important documents related to this wedding.
          </p>
          <DocumentUpload weddingId={weddingId} />
        </div>
      )}

      {/* Delete confirmation dialog */}
      <AlertDialog open={documentToDelete !== null} onOpenChange={(open) => !open && setDocumentToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Document</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this document? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteDocument}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}