import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Document as WeddingDocument } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { Trash2, FileText, Image, File, FileArchive, Download, Eye } from 'lucide-react';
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";

interface DocumentListProps {
  weddingId: number;
}

export const DocumentList = ({ weddingId }: DocumentListProps) => {
  const [documentToDelete, setDocumentToDelete] = useState<number | null>(null);
  const [previewDocument, setPreviewDocument] = useState<WeddingDocument | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch documents
  const { data: documents, isLoading, error } = useQuery<WeddingDocument[]>({
    queryKey: [`/api/weddings/${weddingId}/documents`],
  });

  // Delete document mutation
  const deleteDocumentMutation = useMutation({
    mutationFn: async (documentId: number) => {
      const response = await apiRequest('DELETE', `/api/documents/${documentId}`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Document deleted successfully',
        variant: 'default',
      });
      queryClient.invalidateQueries({ queryKey: [`/api/weddings/${weddingId}/documents`] });
      setDocumentToDelete(null);
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to delete document',
        variant: 'destructive',
      });
      console.error('Error deleting document:', error);
    },
  });

  // Function to handle document deletion
  const handleDeleteDocument = () => {
    if (documentToDelete !== null) {
      deleteDocumentMutation.mutate(documentToDelete);
    }
  };

  // Function to get icon based on document type
  const getDocumentIcon = (document: WeddingDocument) => {
    const fileType = document.content?.fileType as string || '';
    
    if (fileType.startsWith('image/')) {
      return <Image className="h-5 w-5" />;
    } else if (fileType === 'application/pdf') {
      return <FileText className="h-5 w-5" />;
    } else if (fileType.includes('wordprocessing') || fileType.includes('msword')) {
      return <File className="h-5 w-5" />;
    } else {
      return <FileArchive className="h-5 w-5" />;
    }
  };

  // Function to download document
  const downloadDocument = (document: WeddingDocument) => {
    const fileData = document.content?.fileData;
    const fileName = document.content?.fileName || document.name;
    
    if (!fileData) return;
    
    const link = window.document.createElement('a');
    link.href = fileData as string;
    link.download = fileName as string;
    window.document.body.appendChild(link);
    link.click();
    window.document.body.removeChild(link);
  };

  // Function to preview document
  const previewDocumentFile = (document: WeddingDocument) => {
    setPreviewDocument(document);
  };

  if (isLoading) {
    return (
      <div className="p-4 text-center">
        <div className="animate-pulse bg-gray-200 h-10 w-full rounded mb-4"></div>
        <div className="animate-pulse bg-gray-200 h-10 w-full rounded mb-4"></div>
        <div className="animate-pulse bg-gray-200 h-10 w-full rounded"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 text-center text-red-500">
        Error loading documents. Please try again.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {documents && documents.length > 0 ? (
        <div className="rounded-md border">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Document
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Size
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {documents.map((document) => (
                <tr key={document.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      {getDocumentIcon(document)}
                      <div className="ml-2">
                        <div className="text-sm font-medium text-gray-900">
                          {document.name}
                        </div>
                        <div className="text-xs text-gray-500">
                          {new Date((document.content?.uploadDate as string) || document.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                      {document.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {document.content?.fileSize ? `${(document.content.fileSize as number / 1024).toFixed(2)} KB` : 'Unknown'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      {document.content?.fileData && document.content.fileType?.startsWith('image/') && (
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          onClick={() => previewDocumentFile(document)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      )}
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        onClick={() => downloadDocument(document)}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        className="text-red-500 hover:text-red-700" 
                        onClick={() => setDocumentToDelete(document.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center p-8 border border-dashed rounded-md">
          <FileText className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No documents</h3>
          <p className="mt-1 text-sm text-gray-500">
            Upload documents to securely store and manage them.
          </p>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={documentToDelete !== null} onOpenChange={(open) => !open && setDocumentToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the document.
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

      {/* Document Preview Dialog */}
      <Dialog open={previewDocument !== null} onOpenChange={(open) => !open && setPreviewDocument(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{previewDocument?.name}</DialogTitle>
            <DialogDescription>
              {previewDocument?.content?.description || 'Document preview'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="overflow-hidden rounded-md border max-h-[500px] flex items-center justify-center bg-gray-100">
            {previewDocument?.content?.fileData && (
              <img 
                src={previewDocument.content.fileData as string} 
                alt={previewDocument.name}
                className="max-w-full max-h-[480px] object-contain" 
              />
            )}
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => previewDocument && downloadDocument(previewDocument)}
            >
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
            <DialogClose asChild>
              <Button type="button">Close</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};