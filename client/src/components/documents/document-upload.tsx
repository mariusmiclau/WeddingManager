import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { Upload, X, FileText, Check } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';

interface DocumentUploadProps {
  weddingId: number;
  onSuccess?: () => void;
}

// Extend File type to include preview property
interface FileWithPreview extends File {
  preview?: string;
}

export const DocumentUpload = ({ weddingId, onSuccess }: DocumentUploadProps) => {
  const [files, setFiles] = useState<FileWithPreview[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const onDrop = useCallback((acceptedFiles: File[]) => {
    // Create preview URLs for images
    const filesWithPreview = acceptedFiles.map(file => 
      Object.assign(file, {
        preview: file.type.startsWith('image/') 
          ? URL.createObjectURL(file) 
          : undefined
      }) as FileWithPreview
    );
    setFiles(prev => [...prev, ...filesWithPreview]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop,
    maxSize: 10485760, // 10MB
    accept: {
      'image/*': ['.jpg', '.jpeg', '.png', '.gif'],
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
  });

  const removeFile = (index: number) => {
    const newFiles = [...files];
    // Revoke the preview URL to prevent memory leaks
    if (newFiles[index].preview) {
      URL.revokeObjectURL(newFiles[index].preview as string);
    }
    newFiles.splice(index, 1);
    setFiles(newFiles);
  };

  const getFileIcon = (file: FileWithPreview) => {
    if (file.type.startsWith('image/')) {
      return file.preview ? (
        <img 
          src={file.preview} 
          alt={file.name} 
          className="h-10 w-10 object-cover rounded" 
        />
      ) : <FileText className="h-10 w-10 text-gray-400" />;
    }
    return <FileText className="h-10 w-10 text-gray-400" />;
  };

  const uploadFiles = async () => {
    if (files.length === 0) return;
    
    setUploading(true);
    setProgress(0);
    
    const totalFiles = files.length;
    let uploadedCount = 0;
    let errors = 0;
    
    for (const file of files) {
      try {
        // Read file contents
        const fileContents = await readFileAsDataURL(file);
        
        // Create document metadata
        const documentData = {
          name: file.name,
          type: getDocumentType(file),
          content: {
            fileType: file.type,
            fileName: file.name,
            fileSize: file.size,
            fileData: fileContents,
            uploadDate: new Date().toISOString(),
            description: `Uploaded document: ${file.name}`,
            uploadedBy: "User",
          },
        };
        
        // Upload to server
        await apiRequest('POST', `/api/weddings/${weddingId}/documents`, documentData);
        
        uploadedCount++;
        setProgress(Math.round((uploadedCount / totalFiles) * 100));
      } catch (error) {
        console.error('Error uploading file:', error);
        errors++;
      }
    }
    
    // Clean up file previews
    files.forEach(file => {
      if (file.preview) {
        URL.revokeObjectURL(file.preview);
      }
    });
    
    // Show result toast
    if (errors === 0) {
      toast({
        title: 'Success',
        description: `${uploadedCount} document(s) uploaded successfully.`,
        variant: 'default',
      });
      // Reset file list
      setFiles([]);
      // Refresh document list
      queryClient.invalidateQueries({ queryKey: [`/api/weddings/${weddingId}/documents`] });
      if (onSuccess) onSuccess();
    } else {
      toast({
        title: 'Upload Incomplete',
        description: `${uploadedCount} uploaded, ${errors} failed.`,
        variant: 'destructive',
      });
    }
    
    setUploading(false);
  };

  // Helper functions
  const readFileAsDataURL = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const getDocumentType = (file: File): string => {
    if (file.type.startsWith('image/')) return 'id';
    if (file.type === 'application/pdf') return 'certificate';
    return 'application';
  };

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
          isDragActive ? 'border-primary bg-primary/5' : 'border-gray-300 hover:border-primary/50'
        }`}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center justify-center space-y-2">
          <Upload className="h-10 w-10 text-gray-400" />
          <p className="text-sm font-medium">
            {isDragActive
              ? 'Drop the files here...'
              : 'Drag & drop files here, or click to select'}
          </p>
          <p className="text-xs text-gray-500">
            Supports: Images, PDF, Word (max 10MB)
          </p>
        </div>
      </div>

      {files.length > 0 && (
        <div className="space-y-4">
          <div className="space-y-2">
            {files.map((file, index) => (
              <div 
                key={index} 
                className="flex items-center p-2 border rounded-md bg-gray-50"
              >
                {getFileIcon(file)}
                <div className="ml-3 flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {file.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {(file.size / 1024).toFixed(2)} KB
                  </p>
                </div>
                <button 
                  onClick={() => removeFile(index)}
                  className="ml-2 text-gray-400 hover:text-red-500"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            ))}
          </div>

          {uploading ? (
            <div className="space-y-2">
              <Progress value={progress} />
              <p className="text-xs text-center text-gray-500">
                Uploading... {progress}%
              </p>
            </div>
          ) : (
            <div className="flex justify-end">
              <Button onClick={uploadFiles} disabled={files.length === 0}>
                <Upload className="h-4 w-4 mr-2" />
                Upload {files.length} file{files.length !== 1 ? 's' : ''}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};