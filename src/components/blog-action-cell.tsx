"use client";

import { API_BASE_URL, API_ORIGIN, S3_BUCKET, S3_REGION } from "@/lib/config";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button as UIButton } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Check, Image as ImageIcon, Loader2, MoreHorizontal, Search, X } from "lucide-react";
import Image from "next/image";

interface Blog {
  id: string;
  title: string;
  content: string;
  tags: string[];
  status: "published" | "draft";
  category: {
    id: string;
    title: string;
  };
  thumbnail?: string;
}

interface BlogCategory {
  id: string;
  title: string;
  is_active: boolean;
}

interface Media {
  id: string;
  file_name: string;
  url: string;
  file_type: string;
  file_size: number;
  createdAt: string;
}

interface BlogActionCellProps {
  blog: Blog;
  onBlogUpdated: () => void;
  categories?: BlogCategory[];
}

// AWS S3 Configuration for media
const AWS_REGION = S3_REGION;
const AWS_S3_BUCKET = S3_BUCKET;
const AWS_S3_BASE_URL = `https://${AWS_S3_BUCKET}.s3.${AWS_REGION}.amazonaws.com`;

export function BlogActionCell({ blog, onBlogUpdated, categories = [] }: BlogActionCellProps) {
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showMediaSelector, setShowMediaSelector] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMedias, setLoadingMedias] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [medias, setMedias] = useState<Media[]>([]);
  const [mediaSearchTerm, setMediaSearchTerm] = useState("");

  const [formData, setFormData] = useState({
    title: blog.title,
    content: blog.content,
    tags: blog.tags || [],
    status: blog.status,
    category: blog.category?.id || "",
    thumbnail: blog.thumbnail || "",
    tagInput: "",
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Get S3 URL for media
  const getS3Url = (url: string): string => {
    if (!url) return "";
    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url;
    }
    const key = url.startsWith("/") ? url.substring(1) : url;
    return `${AWS_S3_BASE_URL}/${key}`;
  };

  // Fetch medias for thumbnail selection
  const fetchMedias = async () => {
    try {
      setLoadingMedias(true);
      const accessToken = localStorage.getItem("accessToken") || "";
      
      const mediasResponse = await fetch(
        `${API_BASE_URL}/medias?limit=100`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (mediasResponse.ok) {
        const mediasResult = await mediasResponse.json();
        if (mediasResult.success) {
          setMedias(mediasResult.data);
        }
      }
    } catch (err) {
      console.error("Failed to fetch medias:", err);
    } finally {
      setLoadingMedias(false);
    }
  };

  // Initialize medias when edit dialog opens
  const handleEditClick = () => {
    setShowEditDialog(true);
    fetchMedias();
  };

  // Validate form
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.title.trim()) {
      errors.title = "Title is required";
    }

    if (!formData.content.trim()) {
      errors.content = "Content is required";
    }

    if (!formData.category) {
      errors.category = "Category is required";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle tag input
  const handleTagInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && formData.tagInput.trim()) {
      e.preventDefault();
      const newTag = formData.tagInput.trim();
      if (!formData.tags.includes(newTag)) {
        setFormData((prev) => ({
          ...prev,
          tags: [...prev.tags, newTag],
          tagInput: "",
        }));
      }
    }
  };

  // Remove tag
  const removeTag = (tagToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((tag) => tag !== tagToRemove),
    }));
  };

  // Handle media selection
  const handleMediaSelect = (url: string) => {
    setFormData(prev => ({ ...prev, thumbnail: url }));
    setShowMediaSelector(false);
  };

  // Filter image medias
  const getImageMedias = () => {
    return medias.filter(mediaItem => {
      if (!mediaItem || !mediaItem.file_type) return false;
      const isImage = mediaItem.file_type.startsWith("image/");
      const matchesSearch = !mediaSearchTerm || 
        (mediaItem.file_name && mediaItem.file_name.toLowerCase().includes(mediaSearchTerm.toLowerCase())) ||
        (mediaItem.url && mediaItem.url.toLowerCase().includes(mediaSearchTerm.toLowerCase()));
      return isImage && matchesSearch;
    });
  };

  // Handle update blog
  const handleUpdateBlog = async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const accessToken = localStorage.getItem("accessToken") || "";

      // Prepare data in the exact format
      const requestData = {
        title: formData.title,
        content: formData.content,
        tags: formData.tags,
        status: formData.status,
        category: formData.category,
        thumbnail: formData.thumbnail,
      };

      console.log("Updating blog with data:", requestData);

      const response = await fetch(
        `${API_BASE_URL}/blogs/${blog.id}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestData),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update blog");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Blog updated successfully!");
        onBlogUpdated();
        setTimeout(() => {
          setShowEditDialog(false);
        }, 1500);
      } else {
        throw new Error(result.message || "Failed to update blog");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update blog");
    } finally {
      setLoading(false);
    }
  };

  // Handle delete blog
  const handleDeleteBlog = async () => {
    try {
      setLoading(true);
      setError("");
      
      const accessToken = localStorage.getItem("accessToken") || "";

      const response = await fetch(
        `${API_BASE_URL}/blogs/${blog.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete blog");
      }

      const result = await response.json();

      if (result.success) {
        onBlogUpdated();
        setShowDeleteDialog(false);
      } else {
        throw new Error(result.message || "Failed to delete blog");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete blog");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Open menu</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Actions</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleEditClick}>
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-red-600"
            onClick={() => setShowDeleteDialog(true)}
          >
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Blog Post</DialogTitle>
            <DialogDescription>
              Update blog post details.
            </DialogDescription>
          </DialogHeader>

          {/* Error and Success Messages */}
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

          <div className="space-y-6 py-4">
            {/* Basic Information */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-title">Title *</Label>
                <Input
                  id="edit-title"
                  placeholder="Blog title"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                />
                {formErrors.title && (
                  <p className="text-sm text-destructive">{formErrors.title}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-content">Content *</Label>
                <Textarea
                  id="edit-content"
                  placeholder="Blog content"
                  value={formData.content}
                  onChange={(e) =>
                    setFormData({ ...formData, content: e.target.value })
                  }
                  rows={6}
                />
                {formErrors.content && (
                  <p className="text-sm text-destructive">{formErrors.content}</p>
                )}
              </div>
            </div>

            {/* Category and Status */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-category">Category *</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) =>
                    setFormData({ ...formData, category: value })
                  }
                >
                  <SelectTrigger id="edit-category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {formErrors.category && (
                  <p className="text-sm text-destructive">{formErrors.category}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Status</Label>
                <div className="flex items-center space-x-2 pt-6">
                  <Switch
                    id="edit-status"
                    checked={formData.status === "published"}
                    onCheckedChange={(checked) =>
                      setFormData({
                        ...formData,
                        status: checked ? "published" : "draft",
                      })
                    }
                  />
                  <Label htmlFor="edit-status" className="cursor-pointer">
                    {formData.status === "published" ? "Published" : "Draft"}
                  </Label>
                </div>
              </div>
            </div>

            {/* Thumbnail Selection */}
            <div className="space-y-2">
              <Label htmlFor="edit-thumbnail">Thumbnail</Label>
              
              <div className="space-y-4">
                <UIButton
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setShowMediaSelector(true)}
                  type="button"
                  disabled={loadingMedias}
                >
                  <ImageIcon className="h-4 w-4 mr-2" />
                  {formData.thumbnail ? (
                    <div className="flex items-center gap-2">
                      <span className="truncate">
                        {medias.find((m) => m.url === formData.thumbnail)?.file_name || "Selected"}
                      </span>
                    </div>
                  ) : (
                    "Select from Media Library"
                  )}
                </UIButton>
                
                {formData.thumbnail ? (
                  <div className="space-y-2">
                    <div className="relative h-40 w-full rounded-md overflow-hidden border bg-muted">
                      <Image
                        src={getS3Url(formData.thumbnail)}
                        alt="Selected thumbnail"
                        fill
                        className="object-cover"
                        sizes="400px"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-muted-foreground truncate max-w-xs">
                        {medias.find(m => m.url === formData.thumbnail)?.file_name || formData.thumbnail}
                      </p>
                      <UIButton
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setFormData({ ...formData, thumbnail: "" })}
                      >
                        <X className="h-4 w-4" />
                      </UIButton>
                    </div>
                  </div>
                ) : (
                  <div className="h-40 w-full border-2 border-dashed rounded-md flex flex-col items-center justify-center">
                    <ImageIcon className="h-10 w-10 text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">No thumbnail selected</p>
                  </div>
                )}
              </div>
            </div>

            {/* Tags */}
            <div className="space-y-2">
              <Label htmlFor="edit-tags">Tags</Label>
              <Input
                id="edit-tags"
                placeholder="Press Enter to add tags"
                value={formData.tagInput}
                onChange={(e) =>
                  setFormData({ ...formData, tagInput: e.target.value })
                }
                onKeyDown={handleTagInput}
              />
              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {formData.tags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="outline"
                      className="flex items-center gap-1"
                    >
                      {tag}
                      <button
                        onClick={() => removeTag(tag)}
                        className="ml-1 hover:text-destructive"
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowEditDialog(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button onClick={handleUpdateBlog} disabled={loading}>
              {loading && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Update Blog
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Media Selector Modal for Edit */}
      <Dialog open={showMediaSelector} onOpenChange={setShowMediaSelector}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Select Thumbnail</DialogTitle>
            <DialogDescription>
              Choose an image from your media library
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search images..."
                value={mediaSearchTerm}
                onChange={(e) => setMediaSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <ScrollArea className="h-[400px]">
              {loadingMedias ? (
                <div className="flex justify-center items-center h-64">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              ) : getImageMedias().length === 0 ? (
                <div className="text-center py-12">
                  <ImageIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">No images found</h3>
                  <p className="text-muted-foreground">
                    {mediaSearchTerm ? "No images match your search" : "No images in your media library"}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 p-1">
                  {getImageMedias().map((mediaItem) => {
                    const imageUrl = getS3Url(mediaItem.url);
                    const fileName = mediaItem.file_name || "Unnamed";
                    const isSelected = formData.thumbnail === mediaItem.url;
                    
                    return (
                      <div
                        key={mediaItem.id}
                        className={`relative h-48 rounded-lg overflow-hidden border-2 cursor-pointer transition-all hover:scale-[1.02] ${
                          isSelected 
                            ? "border-primary ring-2 ring-primary/20" 
                            : "border-transparent hover:border-primary/50"
                        }`}
                        onClick={() => handleMediaSelect(mediaItem.url)}
                      >
                        {imageUrl ? (
                          <Image
                            src={imageUrl}
                            alt={fileName}
                            fill
                            className="object-cover"
                            sizes="(max-width: 200px) 100vw, 200px"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.style.display = 'none';
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-muted">
                            <ImageIcon className="h-12 w-12 text-muted-foreground" />
                          </div>
                        )}
                        
                        {isSelected && (
                          <div className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full p-1">
                            <Check className="h-4 w-4" />
                          </div>
                        )}
                        
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3">
                          <span className="text-sm text-white font-medium block truncate">
                            {fileName}
                          </span>
                          <span className="text-xs text-white/80 block">
                            {mediaItem.file_type.split('/')[1]?.toUpperCase() || 'IMAGE'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowMediaSelector(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                setFormData(prev => ({ ...prev, thumbnail: "" }));
                setShowMediaSelector(false);
              }}
              variant="destructive"
            >
              Clear Selection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Blog Post</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the blog post "
              <span className="font-medium">{blog.title}</span>"?
              <br />
              <span className="text-destructive mt-2 block">
                This action cannot be undone.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loading}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteBlog}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={loading}
            >
              {loading && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}