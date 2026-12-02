"use client";

import { API_BASE_URL, S3_BUCKET, S3_REGION } from "@/lib/config";
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Loader2,
  Upload,
  Eye,
  Trash2,
  X,
  Image as ImageIcon,
  FileImage,
  ExternalLink,
} from "lucide-react";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";
import { useAuth } from "@/contexts/authContext";
import Image from "next/image";

const BASE_URL = API_BASE_URL;

// AWS S3 Configuration
const AWS_REGION = S3_REGION;
const AWS_S3_BUCKET = S3_BUCKET;
const AWS_S3_BASE_URL = `https://${AWS_S3_BUCKET}.s3.${AWS_REGION}.amazonaws.com`;

interface Media {
  id: string;
  file_name: string; // Changed from 'name'
  path?: string;
  url: string;
  file_size: number;
  file_type: string;
  mime_type?: string;
  alt_text?: string | null;
  created_by?: string;
  createdAt: string;
  updatedAt: string;
}

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface ApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: Media[];
  meta: PaginationMeta;
}

export default function MediaPage() {
  const { auth, getPermissionNames } = useAuth();

  const permissionNames = getPermissionNames();
  const { loading: authLoading } = useAuthGuard();

  const [media, setMedia] = useState<Media[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });

  const [selectedMedia, setSelectedMedia] = useState<Media | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [imageErrors, setImageErrors] = useState<Set<string>>(new Set());
  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());

  // Helper function to get S3 URL for media - UPDATED
  const getS3Url = (mediaItem: Media): string => {
    if (!mediaItem.url) return "";

    console.log("Media item URL:", mediaItem.url); // Debug log

    // If URL is already absolute, return as is
    if (
      mediaItem.url.startsWith("http://") ||
      mediaItem.url.startsWith("https://")
    ) {
      return mediaItem.url;
    }

    // Construct full S3 URL from the relative URL
    // Remove leading slash if present
    const key = mediaItem.url.startsWith("/")
      ? mediaItem.url.substring(1)
      : mediaItem.url;
    const fullUrl = `${AWS_S3_BASE_URL}/${key}`;

    console.log("Constructed S3 URL:", fullUrl); // Debug log
    return fullUrl;
  };

  // Fetch media with pagination
  const fetchMedia = useCallback(
    async (page: number = 1) => {
      try {
        setLoading(true);
        setError("");
        const accessToken = auth.accessToken;

        if (!accessToken) {
          setError("No authentication token found");
          return;
        }

        const response = await fetch(
          `${BASE_URL}/medias?page=${page}&limit=10`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
          }
        );

        if (!response.ok) {
          throw new Error(`Failed to fetch media: ${response.status}`);
        }

        const result: ApiResponse = await response.json();

        console.log("API Response:", result); // Debug log

        if (result.success) {
          setMedia(result.data);
          setPagination(result.meta);

          // Debug: Log first item URL
          if (result.data.length > 0) {
            const firstItem = result.data[0];
            console.log("First media item:", firstItem);
            console.log("Constructed S3 URL:", getS3Url(firstItem));
          }
        } else {
          throw new Error(result.message || "Failed to fetch media");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred");
      } finally {
        setLoading(false);
      }
    },
    [auth.accessToken]
  );

  useEffect(() => {
    if (!authLoading) {
      fetchMedia(pagination.page);
    }
  }, [authLoading, fetchMedia, pagination.page]);

  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      // Validate file type
      const validTypes = [
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/webp",
        "image/svg+xml",
      ];
      if (!validTypes.includes(selectedFile.type)) {
        setError(
          "Please select a valid image file (JPEG, PNG, GIF, WebP, SVG)"
        );
        return;
      }

      // Validate file size (10MB max)
      const maxSize = 10 * 1024 * 1024;
      if (selectedFile.size > maxSize) {
        setError("File size must be less than 10MB");
        return;
      }

      setFile(selectedFile);

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  // Handle upload - UPDATED for new API structure
  const handleUpload = async () => {
    if (!file) {
      setError("Please select a file to upload");
      return;
    }

    try {
      setUploading(true);
      setError("");
      setSuccess("");
      const accessToken = auth.accessToken;

      const formData = new FormData();
      formData.append("media", file);
      // Use the original file name
      formData.append("name", file.name);

      const response = await fetch(`${BASE_URL}/medias`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to upload file");
      }

      const result = await response.json();

      console.log("Upload response:", result); // Debug log

      if (result.success) {
        setSuccess("File uploaded successfully!");
        setFile(null);
        setPreview("");
        setShowUploadModal(false);
        fetchMedia(1); // Refresh to first page
      } else {
        throw new Error(result.message || "Upload failed");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload file");
    } finally {
      setUploading(false);
    }
  };

  // Handle delete
  const handleDelete = async () => {
    if (!selectedMedia) return;

    try {
      setDeleting(true);
      setError("");
      const accessToken = auth.accessToken;

      // Try different delete approaches
      let response;

      // Try bulk delete endpoint
      try {
        response = await fetch(`${BASE_URL}/medias/delete-medias`, {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            mediaIds: [selectedMedia.id],
          }),
        });
      } catch (err) {
        // Try single delete as fallback
        response = await fetch(`${BASE_URL}/medias/${selectedMedia.id}`, {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        });
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error("Delete error:", errorData);
        throw new Error(
          errorData.message || `Failed to delete file: ${response.status}`
        );
      }

      const result = await response.json().catch(() => ({ success: true }));

      if (result.success || response.ok) {
        setSuccess("File deleted successfully!");
        setShowDeleteDialog(false);

        // Remove from state
        setMedia((prev) => prev.filter((item) => item.id !== selectedMedia.id));
        setPagination((prev) => ({
          ...prev,
          total: prev.total - 1,
        }));

        // Clean up
        setImageErrors((prev) => {
          const newSet = new Set(prev);
          newSet.delete(selectedMedia.id);
          return newSet;
        });

        setLoadedImages((prev) => {
          const newSet = new Set(prev);
          newSet.delete(selectedMedia.id);
          return newSet;
        });

        if (showViewModal) {
          setShowViewModal(false);
        }

        setSelectedMedia(null);
      } else {
        throw new Error(result.message || "Delete failed");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete file");
    } finally {
      setDeleting(false);
    }
  };

  // Handle image load events
  const handleImageLoad = (mediaId: string) => {
    setLoadedImages((prev) => new Set(prev).add(mediaId));
    setImageErrors((prev) => {
      const newSet = new Set(prev);
      newSet.delete(mediaId);
      return newSet;
    });
  };

  const handleImageError = (mediaId: string, url: string) => {
    console.error(`Media failed to load: ${url}`);
    setImageErrors((prev) => new Set(prev).add(mediaId));
    setLoadedImages((prev) => {
      const newSet = new Set(prev);
      newSet.delete(mediaId);
      return newSet;
    });
  };

  // Format file size
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Get file icon
  const getFileIcon = (fileType: string) => {
    const type = fileType.toLowerCase();
    if (type.includes("image"))
      return <ImageIcon className="h-12 w-12 text-blue-500" />;
    return <FileImage className="h-12 w-12 text-gray-500" />;
  };

  // Extract file extension
  const getFileExtension = (fileName: string): string => {
    return fileName.split(".").pop()?.toUpperCase() || "FILE";
  };

  // Get mime type from file type
  const getMimeType = (fileType: string): string => {
    if (fileType.includes("/")) {
      return fileType.split("/")[1].toUpperCase();
    }
    return fileType.toUpperCase();
  };

  // Pagination handlers
  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= pagination.totalPages) {
      setPagination((prev) => ({ ...prev, page }));
      fetchMedia(page);
    }
  };

  // Reset file input
  const resetUpload = () => {
    setFile(null);
    setPreview("");
    setError("");
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-10">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Media Gallery</CardTitle>
              <CardDescription>
                Upload and manage your media files. Showing {media.length} of{" "}
                {pagination.total} files.
              </CardDescription>
            </div>
            {permissionNames.includes("create_media") && (
              <Button onClick={() => setShowUploadModal(true)}>
                <Upload className="mr-2 h-4 w-4" />
                Upload Image
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {/* Messages */}
          {error && (
            <div className="mb-4 p-3 bg-destructive/10 text-destructive rounded-md">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-4 p-3 bg-green-50 text-green-700 rounded-md">
              {success}
            </div>
          )}

          {/* Upload Card */}
          <div className="mb-6">
            <div
              className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover:bg-accent transition-colors"
              onClick={() => setShowUploadModal(true)}
            >
              <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">
                Click to upload images
              </h3>
              <p className="text-sm text-muted-foreground">
                Drag and drop or click to browse. Max file size: 10MB
              </p>
              <div className="flex flex-wrap gap-2 justify-center mt-4">
                <Badge variant="secondary">JPG</Badge>
                <Badge variant="secondary">PNG</Badge>
                <Badge variant="secondary">GIF</Badge>
                <Badge variant="secondary">WebP</Badge>
                <Badge variant="secondary">SVG</Badge>
              </div>
            </div>
          </div>

          {/* Gallery Grid */}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : media.length === 0 ? (
            <div className="text-center py-12">
              <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                <Upload className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">
                No images uploaded yet
              </h3>
              <p className="text-muted-foreground mb-6">
                Upload your first image by clicking the upload button above
              </p>
              <Button onClick={() => setShowUploadModal(true)}>
                <Upload className="mr-2 h-4 w-4" />
                Upload Image
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {media.map((item) => {
                  const hasError = imageErrors.has(item.id);
                  const hasLoaded = loadedImages.has(item.id);
                  const s3Url = getS3Url(item);

                  return (
                    <div
                      key={item.id}
                      className="group relative overflow-hidden rounded-lg border bg-card hover:shadow-lg transition-all duration-200"
                    >
                      {/* Image Container */}
                      <div className="aspect-square relative bg-muted">
                        {hasError ? (
                          <div className="w-full h-full flex flex-col items-center justify-center p-4">
                            {getFileIcon(item.file_type)}
                            <div className="mt-2 text-center">
                              <div className="text-xs font-medium">
                                {getFileExtension(item.file_name)}
                              </div>
                              <div className="text-xs text-muted-foreground mt-1">
                                {formatFileSize(item.file_size)}
                              </div>
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              className="mt-4"
                              onClick={() => window.open(s3Url, "_blank")}
                            >
                              <ExternalLink className="h-3 w-3 mr-1" />
                              Open in New Tab
                            </Button>
                          </div>
                        ) : (
                          <>
                            <div className="relative w-full h-full">
                              <Image
                                src={s3Url}
                                alt={item.alt_text || item.file_name}
                                width={222}
                                height={222}
                                className={`object-cover w-full h-full transition-opacity duration-300 ${
                                  hasLoaded ? "opacity-100" : "opacity-0"
                                }`}
                                onLoad={() => handleImageLoad(item.id)}
                                onError={() => handleImageError(item.id, s3Url)}
                                loading="lazy"
                                crossOrigin="anonymous"
                                referrerPolicy="no-referrer"
                              />
                              {!hasLoaded && !hasError && (
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                                </div>
                              )}
                            </div>

                            {/* Overlay with actions */}
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-200">
                              <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                <Button
                                  size="sm"
                                  className="h-8 w-8 p-0 bg-background/90 hover:bg-background"
                                  onClick={() => {
                                    setSelectedMedia(item);
                                    setShowViewModal(true);
                                  }}
                                >
                                  <Eye className="h-4 w-4" />
                                  <span className="sr-only">View</span>
                                </Button>
                                {permissionNames.includes("delete_media") && (
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    className="h-8 w-8 p-0 bg-destructive/90 hover:bg-destructive"
                                    onClick={() => {
                                      setSelectedMedia(item);
                                      setShowDeleteDialog(true);
                                    }}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                    <span className="sr-only">Delete</span>
                                  </Button>
                                )}
                              </div>
                            </div>
                          </>
                        )}
                      </div>

                      {/* File Info */}
                      <div className="p-3">
                        <div className="flex justify-between items-start mb-1">
                          <p
                            className="text-sm font-medium truncate"
                            title={item.file_name}
                          >
                            {item.file_name}
                          </p>
                          <Badge variant="outline" className="text-xs">
                            {getMimeType(item.file_type)}
                          </Badge>
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>{formatFileSize(item.file_size)}</span>
                          <span>{formatDate(item.createdAt)}</span>
                        </div>
                        {hasError && (
                          <div className="mt-1">
                            <Badge variant="destructive" className="text-xs">
                              CORS Error - Use Open Button
                            </Badge>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="mt-8">
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          onClick={() => handlePageChange(pagination.page - 1)}
                          className={
                            pagination.page === 1
                              ? "pointer-events-none opacity-50"
                              : "cursor-pointer"
                          }
                        />
                      </PaginationItem>

                      {Array.from(
                        { length: Math.min(5, pagination.totalPages) },
                        (_, i) => {
                          let pageNum;
                          if (pagination.totalPages <= 5) {
                            pageNum = i + 1;
                          } else if (pagination.page <= 3) {
                            pageNum = i + 1;
                          } else if (
                            pagination.page >=
                            pagination.totalPages - 2
                          ) {
                            pageNum = pagination.totalPages - 4 + i;
                          } else {
                            pageNum = pagination.page - 2 + i;
                          }

                          return (
                            <PaginationItem key={pageNum}>
                              <PaginationLink
                                onClick={() => handlePageChange(pageNum)}
                                isActive={pagination.page === pageNum}
                                className="cursor-pointer"
                              >
                                {pageNum}
                              </PaginationLink>
                            </PaginationItem>
                          );
                        }
                      )}

                      <PaginationItem>
                        <PaginationNext
                          onClick={() => handlePageChange(pagination.page + 1)}
                          className={
                            pagination.page === pagination.totalPages
                              ? "pointer-events-none opacity-50"
                              : "cursor-pointer"
                          }
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                  <div className="text-center text-sm text-muted-foreground mt-2">
                    Page {pagination.page} of {pagination.totalPages} •{" "}
                    {pagination.total} total files
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Upload Modal */}
      <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Upload Image</DialogTitle>
            <DialogDescription>
              Select an image file to upload. Maximum file size: 10MB
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* File Input */}
            <div className="space-y-2">
              <Label htmlFor="file">Image File *</Label>
              <Input
                id="file"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="cursor-pointer"
              />
              <p className="text-xs text-muted-foreground">
                Supported formats: JPEG, PNG, GIF, WebP, SVG
              </p>
            </div>

            {/* Preview */}
            {preview && (
              <div className="space-y-2">
                <Label>Preview</Label>
                <div className="relative aspect-square rounded-lg overflow-hidden border">
                  <Image
                    src={preview}
                    alt="Preview"
                    width={222}
                    height={222}
                    className="object-contain w-full h-full"
                  />
                  {file && (
                    <div className="absolute top-2 right-2">
                      <Badge>{formatFileSize(file.size)}</Badge>
                    </div>
                  )}
                </div>
                {file && (
                  <div className="text-sm">
                    <p className="font-medium">{file.name}</p>
                    <p className="text-muted-foreground">
                      Type: {file.type} • Size: {formatFileSize(file.size)}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex justify-between items-center">
            {preview && (
              <Button
                variant="outline"
                size="sm"
                onClick={resetUpload}
                disabled={uploading}
              >
                <X className="mr-2 h-4 w-4" />
                Change File
              </Button>
            )}
            <div className="flex gap-2 ml-auto">
              <Button
                variant="outline"
                onClick={() => {
                  setShowUploadModal(false);
                  resetUpload();
                }}
                disabled={uploading}
              >
                Cancel
              </Button>
              <Button onClick={handleUpload} disabled={!file || uploading}>
                {uploading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  "Upload"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Modal */}
      <Dialog open={showViewModal} onOpenChange={setShowViewModal}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>View Image</DialogTitle>
            <DialogDescription>{selectedMedia?.file_name}</DialogDescription>
          </DialogHeader>

          {selectedMedia && (
            <div className="space-y-4">
              {/* Full Image */}
              <div className="relative bg-muted rounded-lg overflow-hidden flex justify-center items-center min-h-[400px]">
                {imageErrors.has(selectedMedia.id) ? (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8">
                    {getFileIcon(selectedMedia.file_type)}
                    <div className="text-center mt-4">
                      <p className="font-medium mb-2">
                        CORS Error - Cannot Load Image
                      </p>
                      <p className="text-sm text-muted-foreground mb-4">
                        The image is blocked by CORS policy. Click the button
                        below to open it in a new tab.
                      </p>
                      <Button
                        onClick={() =>
                          window.open(getS3Url(selectedMedia), "_blank")
                        }
                      >
                        <ExternalLink className="mr-2 h-4 w-4" />
                        Open in New Tab
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="relative w-full h-full flex justify-center items-center">
                    <Image
                      src={getS3Url(selectedMedia)}
                      alt={selectedMedia.alt_text || selectedMedia.file_name}
                      width={222}
                      height={222}
                      className="max-w-full max-h-[70vh] object-contain"
                      onError={() =>
                        handleImageError(
                          selectedMedia.id,
                          getS3Url(selectedMedia)
                        )
                      }
                      onLoad={() => handleImageLoad(selectedMedia.id)}
                      crossOrigin="anonymous"
                      referrerPolicy="no-referrer"
                    />
                    {!loadedImages.has(selectedMedia.id) &&
                      !imageErrors.has(selectedMedia.id) && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        </div>
                      )}
                  </div>
                )}
              </div>

              {/* Image Details */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted rounded-lg">
                <div>
                  <p className="text-sm font-medium">File Name</p>
                  <p
                    className="text-sm text-muted-foreground truncate"
                    title={selectedMedia.file_name}
                  >
                    {selectedMedia.file_name}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium">Type</p>
                  <p className="text-sm text-muted-foreground">
                    {getMimeType(selectedMedia.file_type)}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium">Size</p>
                  <p className="text-sm text-muted-foreground">
                    {formatFileSize(selectedMedia.file_size)}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium">Uploaded</p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(selectedMedia.createdAt)}
                  </p>
                </div>
              </div>

              {/* Image URL */}
              <div>
                <p className="text-sm font-medium mb-2">Direct URL</p>
                <div className="flex gap-2">
                  <Input
                    value={getS3Url(selectedMedia)}
                    readOnly
                    className="font-mono text-sm"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard.writeText(getS3Url(selectedMedia));
                      setSuccess("URL copied to clipboard!");
                      setTimeout(() => setSuccess(""), 3000);
                    }}
                  >
                    Copy
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      window.open(getS3Url(selectedMedia), "_blank")
                    }
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button
              variant="destructive"
              onClick={() => {
                setShowViewModal(false);
                setShowDeleteDialog(true);
              }}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
            <Button variant="outline" onClick={() => setShowViewModal(false)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Image</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{selectedMedia?.file_name}"? This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleting}
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
