"use client";

import { API_BASE_URL, S3_BUCKET, S3_REGION } from "@/lib/config";
import { useState, useEffect, useCallback } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Plus,
  FileText,
  Eye,
  EyeOff,
  Tag as TagIcon,
  Edit,
  Trash2,
  Check,
  X,
  Search,
  Image as ImageIcon,
  Calendar,
} from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";
import { ScrollArea } from "@/components/ui/scroll-area";
import Image from "next/image";
import Link from "next/link";

const BASE_URL =
  API_BASE_URL;

// AWS S3 Configuration for media
const AWS_REGION = S3_REGION;
const AWS_S3_BUCKET = S3_BUCKET;
const AWS_S3_BASE_URL = `https://${AWS_S3_BUCKET}.s3.${AWS_REGION}.amazonaws.com`;

// Interfaces
interface Blog {
  id: string;
  title: string;
  content: string;
  thumbnail: string;
  tags: string[];
  status: "published" | "draft" | "unpublished";
  category: string;
  createdAt: string;
  updatedAt: string;
  categoryDetails?: BlogCategory;
}

interface BlogCategory {
  id: string;
  title: string;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Media {
  id: string;
  file_name: string;
  url: string;
  file_type: string;
  file_size: number;
  createdAt: string;
}

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface BlogsApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: Blog[];
  meta: PaginationMeta;
}

interface CategoriesApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: BlogCategory[];
  meta: PaginationMeta;
}

interface MediasApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: Media[];
  meta: PaginationMeta;
}

export default function ManageBlogsPage() {
  const { auth, getPermissionNames } = useAuth();

  const permissionNames = getPermissionNames();

  const { loading: authLoading } = useAuthGuard();

  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [medias, setMedias] = useState<Media[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [loadingMedias, setLoadingMedias] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showMediaSelector, setShowMediaSelector] = useState(false);

  const [selectedBlog, setSelectedBlog] = useState<Blog | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    thumbnail: "",
    tags: [] as string[],
    status: "draft" as "draft" | "published" | "unpublished",
    category: "",
    tagInput: "",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [mediaSearchTerm, setMediaSearchTerm] = useState("");

  // Fetch all blogs
  const fetchBlogs = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      const blogsResponse = await fetch(
        `${BASE_URL}/blogs/?sortOrder=DESC&page=${pagination.page}&limit=${pagination.limit}`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!blogsResponse.ok) {
        throw new Error(`Failed to fetch blogs: ${blogsResponse.status}`);
      }

      const blogsResult: BlogsApiResponse = await blogsResponse.json();

      if (blogsResult.success) {
        setBlogs(blogsResult.data);
        setPagination(blogsResult.meta);
      } else {
        throw new Error(blogsResult.message || "Failed to fetch blogs");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken, pagination.page, pagination.limit]);

  // Fetch categories
  const fetchCategories = useCallback(async () => {
    try {
      setLoadingCategories(true);
      const accessToken = auth.accessToken;

      if (!accessToken) return;

      const categoriesResponse = await fetch(
        `${BASE_URL}/blog-categories?limit=100`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (categoriesResponse.ok) {
        const categoriesResult: CategoriesApiResponse =
          await categoriesResponse.json();
        if (categoriesResult.success) {
          setCategories(categoriesResult.data);
        }
      }
    } catch (err) {
      console.error("Failed to fetch categories:", err);
    } finally {
      setLoadingCategories(false);
    }
  }, [auth.accessToken]);

  // Fetch medias for thumbnail selection
  const fetchMedias = useCallback(async () => {
    try {
      setLoadingMedias(true);
      const accessToken = auth.accessToken;

      if (!accessToken) return;

      const mediasResponse = await fetch(`${BASE_URL}/medias?limit=100`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (mediasResponse.ok) {
        const mediasResult: MediasApiResponse = await mediasResponse.json();
        if (mediasResult.success) {
          setMedias(mediasResult.data);
        }
      }
    } catch (err) {
      console.error("Failed to fetch medias:", err);
    } finally {
      setLoadingMedias(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    if (!authLoading) {
      fetchBlogs();
      fetchCategories();
      fetchMedias();
    }
  }, [authLoading, fetchBlogs, fetchCategories, fetchMedias]);

  // Get S3 URL for media
  const getS3Url = (url: string): string => {
    if (!url) return "";
    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url;
    }
    const key = url.startsWith("/") ? url.substring(1) : url;
    return `${AWS_S3_BASE_URL}/${key}`;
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

    // Validate status is one of the allowed values
    const validStatuses = ["draft", "published", "unpublished"];
    if (!validStatuses.includes(formData.status)) {
      errors.status = "Status must be draft, published, or unpublished";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle create
  const handleCreate = async () => {
    if (!validateForm()) return;

    try {
      setIsSubmitting(true);
      setError("");

      // Prepare request data with proper enum values
      const requestData = {
        title: formData.title,
        content: formData.content,
        thumbnail: formData.thumbnail || null,
        tags: formData.tags,
        status: formData.status, // This should be "draft", "published", or "unpublished"
        category: formData.category,
      };

      console.log(
        "Creating blog with data:",
        JSON.stringify(requestData, null, 2)
      );

      const response = await fetch(`${BASE_URL}/blogs`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error("Backend error:", errorData);
        throw new Error(
          errorData.message ||
            errorData.errors?.[0]?.message ||
            "Failed to create blog"
        );
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Blog created successfully!");
        setShowCreateModal(false);
        resetForm();
        fetchBlogs();
      } else {
        throw new Error(result.message || "Failed to create blog");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create blog");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle update
  const handleUpdate = async () => {
    if (!selectedBlog || !validateForm()) return;

    try {
      setIsSubmitting(true);
      setError("");

      const requestData = {
        title: formData.title,
        content: formData.content,
        thumbnail: formData.thumbnail || null,
        tags: formData.tags,
        status: formData.status,
        category: formData.category,
      };

      console.log(
        "Updating blog with data:",
        JSON.stringify(requestData, null, 2)
      );

      const response = await fetch(`${BASE_URL}/blogs/${selectedBlog.id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error("Backend error:", errorData);
        throw new Error(
          errorData.message ||
            errorData.errors?.[0]?.message ||
            "Failed to update blog"
        );
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Blog updated successfully!");
        setShowEditModal(false);
        resetForm();
        fetchBlogs();
      } else {
        throw new Error(result.message || "Failed to update blog");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update blog");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle delete
  const handleDelete = async () => {
    if (!selectedBlog) return;

    try {
      setIsSubmitting(true);
      setError("");

      const response = await fetch(`${BASE_URL}/blogs/${selectedBlog.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete blog");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Blog deleted successfully!");
        setShowDeleteDialog(false);

        setBlogs((prev) => prev.filter((blog) => blog.id !== selectedBlog.id));
        setPagination((prev) => ({
          ...prev,
          total: prev.total - 1,
        }));

        setSelectedBlog(null);
      } else {
        throw new Error(result.message || "Failed to delete blog");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete blog");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      title: "",
      content: "",
      thumbnail: "",
      tags: [],
      status: "draft",
      category: "",
      tagInput: "",
    });
    setFormErrors({});
    setSelectedBlog(null);
  };

  // Open edit modal
  const openEditModal = (blog: Blog) => {
    setSelectedBlog(blog);
    setFormData({
      title: blog.title,
      content: blog.content,
      thumbnail: blog.thumbnail || "",
      tags: blog.tags || [],
      status: blog.status,
      category: blog.category,
      tagInput: "",
    });
    setFormErrors({});
    setShowEditModal(true);
  };

  // Open delete dialog
  const openDeleteDialog = (blog: Blog) => {
    setSelectedBlog(blog);
    setShowDeleteDialog(true);
  };

  // Get category title by ID
  const getCategoryTitle = (categoryId: string) => {
    const category = categories.find((c) => c.id === categoryId);
    return category ? category.title : "Uncategorized";
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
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

  // Filter image medias
  const getImageMedias = () => {
    return medias.filter((mediaItem) => {
      if (!mediaItem || !mediaItem.file_type) return false;
      const isImage = mediaItem.file_type.startsWith("image/");
      const matchesSearch =
        !mediaSearchTerm ||
        (mediaItem.file_name &&
          mediaItem.file_name
            .toLowerCase()
            .includes(mediaSearchTerm.toLowerCase())) ||
        (mediaItem.url &&
          mediaItem.url.toLowerCase().includes(mediaSearchTerm.toLowerCase()));
      return isImage && matchesSearch;
    });
  };

  // Handle media selection
  const handleMediaSelect = (url: string) => {
    setFormData((prev) => ({ ...prev, thumbnail: url }));
    setShowMediaSelector(false);
  };

  // Filter blogs by search term
  const filteredBlogs = blogs.filter(
    (blog) =>
      blog.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      blog.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getCategoryTitle(blog.category)
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
  );

  // Pagination handlers
  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= pagination.totalPages) {
      setPagination((prev) => ({ ...prev, page }));
      fetchBlogs();
    }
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
      
      {/* prerequisite */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Prerequisites</CardTitle>
              <CardDescription className="text-destructive mt-2">
                Blog Categories and Images
              </CardDescription>
            </div>
            <div className="flex gap-2">
              {/* blog categories redirect */}
              <Link target="_blank" href="/dashboard/blogCategories">
              <Button variant={"outline"}>
                Go to blog categories
                </Button>
              </Link>
              {/* Medias redirect */}
              <Link target="_blank" href="/dashboard/Medias">
              <Button variant={"outline"}>
                Go to Medias
                </Button>
              </Link>
            </div>
              
          </div>
        </CardHeader>
        <CardContent>

        </CardContent>
      </Card>


      {/* main content */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Blog Management</CardTitle>
              <CardDescription>
                Manage your blog posts. Showing {filteredBlogs.length} of{" "}
                {pagination.total} blogs.
              </CardDescription>
            </div>
            {permissionNames.includes("create_blog") && (
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Create Blog
            </Button>
            )}
          </div>

          {/* Search Bar */}
          <div className="mt-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search blogs by title, content, or category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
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

          {/* Blogs Table */}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : filteredBlogs.length === 0 ? (
            <div className="text-center py-12">
              <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                <FileText className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">No blogs found</h3>
              <p className="text-muted-foreground mb-6">
                {searchTerm
                  ? "No blogs match your search. Try a different term."
                  : "Create your first blog by clicking the button above"}
              </p>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Blog
              </Button>
            </div>
          ) : (
            <>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Thumbnail</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Tags</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Updated</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredBlogs.map((blog) => {
                      const thumbnailUrl = getS3Url(blog.thumbnail);

                      return (
                        <TableRow key={blog.id}>
                          <TableCell>
                            {thumbnailUrl ? (
                              <div className="relative h-16 w-24 rounded-md overflow-hidden">
                                <Image
                                  src={thumbnailUrl}
                                  alt={blog.title}
                                  fill
                                  className="object-cover"
                                  sizes="96px"
                                  onError={(e) => {
                                    const target = e.target as HTMLImageElement;
                                    target.style.display = "none";
                                  }}
                                />
                              </div>
                            ) : (
                              <div className="h-16 w-24 bg-muted rounded-md flex items-center justify-center">
                                <ImageIcon className="h-6 w-6 text-muted-foreground" />
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="font-medium">
                            <div>
                              <div className="font-medium">{blog.title}</div>
                              <div className="text-xs text-muted-foreground line-clamp-2 max-w-md">
                                {blog.content}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">
                              {getCategoryTitle(blog.category)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              {blog.status === "published" ? (
                                <>
                                  <Eye className="h-4 w-4 text-green-600 mr-2" />
                                  <Badge variant="default">Published</Badge>
                                </>
                              ) : blog.status === "draft" ? (
                                <>
                                  <EyeOff className="h-4 w-4 text-gray-600 mr-2" />
                                  <Badge variant="outline">Draft</Badge>
                                </>
                              ) : (
                                <>
                                  <EyeOff className="h-4 w-4 text-red-600 mr-2" />
                                  <Badge variant="destructive">
                                    Unpublished
                                  </Badge>
                                </>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1 max-w-xs">
                              {blog.tags?.slice(0, 2).map((tag, index) => (
                                <Badge
                                  key={index}
                                  variant="outline"
                                  className="text-xs"
                                >
                                  {tag}
                                </Badge>
                              ))}
                              {blog.tags?.length > 2 && (
                                <Badge variant="secondary" className="text-xs">
                                  +{blog.tags.length - 2}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {formatDate(blog.createdAt)}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {formatDate(blog.updatedAt)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              {permissionNames.includes("update_blog") && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openEditModal(blog)}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                              )}
                              {permissionNames.includes("delete_blog") && (
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => openDeleteDialog(blog)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="mt-8">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      Page {pagination.page} of {pagination.totalPages} •{" "}
                      {pagination.total} total blogs
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange(pagination.page - 1)}
                        disabled={pagination.page === 1}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange(pagination.page + 1)}
                        disabled={pagination.page === pagination.totalPages}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Create Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Blog</DialogTitle>
            <DialogDescription>
              Add a new blog post to your website.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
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
                <Label htmlFor="content">Content *</Label>
                <Textarea
                  id="content"
                  placeholder="Blog content"
                  value={formData.content}
                  onChange={(e) =>
                    setFormData({ ...formData, content: e.target.value })
                  }
                  rows={6}
                />
                {formErrors.content && (
                  <p className="text-sm text-destructive">
                    {formErrors.content}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category">Blog Category *</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) =>
                      setFormData({ ...formData, category: value })
                    }
                    disabled={loadingCategories}
                  >
                    <SelectTrigger id="category">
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
                    <p className="text-sm text-destructive">
                      {formErrors.category}
                    </p>
                  )}
                  {loadingCategories && (
                    <p className="text-xs text-muted-foreground">
                      Loading categories...
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="status">Status *</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(
                      value: "draft" | "published" | "unpublished"
                    ) => setFormData({ ...formData, status: value })}
                  >
                    <SelectTrigger id="status">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                      <SelectItem value="unpublished">Unpublished</SelectItem>
                    </SelectContent>
                  </Select>
                  {formErrors.status && (
                    <p className="text-sm text-destructive">
                      {formErrors.status}
                    </p>
                  )}
                </div>
              </div>

              {/* Thumbnail Selection */}
              <div className="space-y-2">
                <Label htmlFor="thumbnail">Thumbnail</Label>

                <div className="space-y-4">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => setShowMediaSelector(true)}
                    type="button"
                  >
                    <ImageIcon className="h-4 w-4 mr-2" />
                    {formData.thumbnail ? (
                      <div className="flex items-center gap-2">
                        <span className="truncate">
                          {medias.find((m) => m.url === formData.thumbnail)
                            ?.file_name || "Selected"}
                        </span>
                      </div>
                    ) : (
                      "Select from Media Library"
                    )}
                  </Button>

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
                            target.style.display = "none";
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-muted-foreground truncate max-w-xs">
                          {medias.find((m) => m.url === formData.thumbnail)
                            ?.file_name || formData.thumbnail}
                        </p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setFormData({ ...formData, thumbnail: "" })
                          }
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="h-40 w-full border-2 border-dashed rounded-md flex flex-col items-center justify-center">
                      <ImageIcon className="h-10 w-10 text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground">
                        No thumbnail selected
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Tags */}
              <div className="space-y-2">
                <Label htmlFor="tags">Tags</Label>
                <div className="relative">
                  <TagIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="tags"
                    placeholder="Press Enter to add tags"
                    value={formData.tagInput}
                    onChange={(e) =>
                      setFormData({ ...formData, tagInput: e.target.value })
                    }
                    onKeyDown={handleTagInput}
                    className="pl-10"
                  />
                </div>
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
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowCreateModal(false);
                resetForm();
              }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Create Blog
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Blog</DialogTitle>
            <DialogDescription>
              Update blog details for: {selectedBlog?.title}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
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
                  <p className="text-sm text-destructive">
                    {formErrors.content}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-category">Category *</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) =>
                      setFormData({ ...formData, category: value })
                    }
                    disabled={loadingCategories}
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
                    <p className="text-sm text-destructive">
                      {formErrors.category}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-status">Status *</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(
                      value: "draft" | "published" | "unpublished"
                    ) => setFormData({ ...formData, status: value })}
                  >
                    <SelectTrigger id="edit-status">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                      <SelectItem value="unpublished">Unpublished</SelectItem>
                    </SelectContent>
                  </Select>
                  {formErrors.status && (
                    <p className="text-sm text-destructive">
                      {formErrors.status}
                    </p>
                  )}
                </div>
              </div>

              {/* Thumbnail Selection */}
              <div className="space-y-2">
                <Label htmlFor="edit-thumbnail">Thumbnail</Label>

                <div className="space-y-4">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => setShowMediaSelector(true)}
                    type="button"
                  >
                    <ImageIcon className="h-4 w-4 mr-2" />
                    {formData.thumbnail ? (
                      <div className="flex items-center gap-2">
                        <span className="truncate">
                          {medias.find((m) => m.url === formData.thumbnail)
                            ?.file_name || "Selected"}
                        </span>
                      </div>
                    ) : (
                      "Select from Media Library"
                    )}
                  </Button>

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
                            target.style.display = "none";
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-muted-foreground truncate max-w-xs">
                          {medias.find((m) => m.url === formData.thumbnail)
                            ?.file_name || formData.thumbnail}
                        </p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setFormData({ ...formData, thumbnail: "" })
                          }
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="h-40 w-full border-2 border-dashed rounded-md flex flex-col items-center justify-center">
                      <ImageIcon className="h-10 w-10 text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground">
                        No thumbnail selected
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Tags */}
              <div className="space-y-2">
                <Label htmlFor="edit-tags">Tags</Label>
                <div className="relative">
                  <TagIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="edit-tags"
                    placeholder="Press Enter to add tags"
                    value={formData.tagInput}
                    onChange={(e) =>
                      setFormData({ ...formData, tagInput: e.target.value })
                    }
                    onKeyDown={handleTagInput}
                    className="pl-10"
                  />
                </div>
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
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowEditModal(false);
                resetForm();
              }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button onClick={handleUpdate} disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Update Blog
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Media Selector Modal */}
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
                    {mediaSearchTerm
                      ? "No images match your search"
                      : "No images in your media library"}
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
                              target.style.display = "none";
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
                            {mediaItem.file_type.split("/")[1]?.toUpperCase() ||
                              "IMAGE"}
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
                setFormData((prev) => ({ ...prev, thumbnail: "" }));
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
            <AlertDialogTitle>Delete Blog</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the blog "
              <span className="font-medium">{selectedBlog?.title}</span>"?
              <br />
              <span className="text-destructive mt-2 block">
                This action cannot be undone. The blog will be permanently
                removed.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isSubmitting}
            >
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
