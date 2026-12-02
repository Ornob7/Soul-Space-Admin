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
import { Switch } from "@/components/ui/switch";
import {
  Loader2,
  Plus,
  Moon,
  Play,
  Image as ImageIcon,
  Edit,
  Trash2,
  Check,
  X,
  Search,
} from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";
import { ScrollArea } from "@/components/ui/scroll-area";
import Image from "next/image";

const BASE_URL =
  API_BASE_URL;

// AWS S3 Configuration for media
const AWS_REGION = S3_REGION;
const AWS_S3_BUCKET = S3_BUCKET;
const AWS_S3_BASE_URL = `https://${AWS_S3_BUCKET}.s3.${AWS_REGION}.amazonaws.com`;

// Interfaces
interface SleepMeditation {
  id: string;
  title: string;
  content: string;
  thumbnail: string;
  embed_url: string;
  category: string; // Category ID
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
  categoryDetails?: Category;
}

interface Category {
  id: string;
  title: string;
  thumbnail: string | null;
  description: string | null;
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

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface SleepMeditationsApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: SleepMeditation[];
  meta: PaginationMeta;
}

interface CategoriesApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: Category[];
  meta: PaginationMeta;
}

interface MediasApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: Media[];
  meta: PaginationMeta;
}

interface SingleSleepMeditationApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: SleepMeditation;
}

export default function SleepMeditationsPage() {
  const { auth, getPermissionNames } = useAuth();

  const permissionNames = getPermissionNames();
  const { loading: authLoading } = useAuthGuard();

  const [programs, setPrograms] = useState<SleepMeditation[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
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

  const [selectedProgram, setSelectedProgram] =
    useState<SleepMeditation | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    thumbnail: "",
    embed_url: "",
    category: "",
    is_active: true,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [mediaSearchTerm, setMediaSearchTerm] = useState("");

  // Fetch all sleep meditations
  const fetchPrograms = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      const programsResponse = await fetch(
        `${BASE_URL}/sleep-meditations?page=${pagination.page}&limit=${pagination.limit}`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!programsResponse.ok) {
        throw new Error(`Failed to fetch programs: ${programsResponse.status}`);
      }

      const programsResult: SleepMeditationsApiResponse =
        await programsResponse.json();

      if (programsResult.success) {
        setPrograms(programsResult.data);
        setPagination(programsResult.meta);
      } else {
        throw new Error(programsResult.message || "Failed to fetch programs");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken, pagination.page, pagination.limit]);

  // Fetch categories (Sleep and Meditation only)
  const fetchCategories = useCallback(async () => {
    try {
      setLoadingCategories(true);
      const accessToken = auth.accessToken;

      if (!accessToken) return;

      const categoriesResponse = await fetch(
        `${BASE_URL}/categories?limit=100`,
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
          // Filter only Sleep and Meditation categories
          const filteredCategories = categoriesResult.data.filter(
            (category) =>
              category.title.toLowerCase() === "sleep" ||
              category.title.toLowerCase() === "meditation"
          );
          setCategories(filteredCategories);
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
      fetchPrograms();
      fetchCategories();
      fetchMedias();
    }
  }, [authLoading, fetchPrograms, fetchCategories, fetchMedias]);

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

    if (!formData.embed_url.trim()) {
      errors.embed_url = "Embed URL is required";
    } else if (!isValidUrl(formData.embed_url)) {
      errors.embed_url = "Please enter a valid URL";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // URL validation
  const isValidUrl = (url: string) => {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  // Handle create
  const handleCreate = async () => {
    if (!validateForm()) return;

    try {
      setIsSubmitting(true);
      setError("");

      // Prepare request data as per your demo
      const requestData = {
        title: formData.title,
        content: formData.content,
        thumbnail: formData.thumbnail || null,
        embed_url: formData.embed_url,
        category: formData.category,
        is_active: formData.is_active,
      };

      console.log("Creating program with data:", requestData); // Debug log

      const response = await fetch(`${BASE_URL}/sleep-meditations`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create program");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Program created successfully!");
        setShowCreateModal(false);
        resetForm();
        fetchPrograms();
      } else {
        throw new Error(result.message || "Failed to create program");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create program");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle update
  const handleUpdate = async () => {
    if (!selectedProgram || !validateForm()) return;

    try {
      setIsSubmitting(true);
      setError("");

      // Prepare request data
      const requestData = {
        title: formData.title,
        content: formData.content,
        thumbnail: formData.thumbnail || null,
        embed_url: formData.embed_url,
        category: formData.category,
        is_active: formData.is_active,
      };

      console.log("Updating program with data:", requestData); // Debug log

      const response = await fetch(
        `${BASE_URL}/sleep-meditations/${selectedProgram.id}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${auth.accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestData),
        }
      );

      console.log("Response status:", response.status); // Debug log

      if (!response.ok) {
        const errorData = await response.json();
        console.log("Error response:", errorData); // Debug log
        throw new Error(errorData.message || "Failed to update program");
      }

      const result = await response.json();
      console.log("Success response:", result); // Debug log

      if (result.success) {
        setSuccess("Program updated successfully!");
        setShowEditModal(false);
        resetForm();
        fetchPrograms();
      } else {
        throw new Error(result.message || "Failed to update program");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update program");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle delete
  const handleDelete = async () => {
    if (!selectedProgram) return;

    try {
      setIsSubmitting(true);
      setError("");

      const response = await fetch(
        `${BASE_URL}/sleep-meditations/${selectedProgram.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${auth.accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete program");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Program deleted successfully!");
        setShowDeleteDialog(false);

        // Remove from state
        setPrograms((prev) =>
          prev.filter((program) => program.id !== selectedProgram.id)
        );
        setPagination((prev) => ({
          ...prev,
          total: prev.total - 1,
        }));

        setSelectedProgram(null);
      } else {
        throw new Error(result.message || "Failed to delete program");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete program");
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
      embed_url: "",
      category: "",
      is_active: true,
    });
    setFormErrors({});
    setSelectedProgram(null);
  };

  // Open edit modal
  const openEditModal = (program: SleepMeditation) => {
    setSelectedProgram(program);
    setFormData({
      title: program.title,
      content: program.content,
      thumbnail: program.thumbnail || "",
      embed_url: program.embed_url,
      category: program.category,
      is_active: program.is_active,
    });
    setFormErrors({});
    setShowEditModal(true);
  };

  // Open delete dialog
  const openDeleteDialog = (program: SleepMeditation) => {
    setSelectedProgram(program);
    setShowDeleteDialog(true);
  };

  // Get category title by ID
  const getCategoryTitle = (categoryId: string) => {
    const category = categories.find((c) => c.id === categoryId);
    return category ? category.title : "Unknown Category";
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Extract YouTube ID from URL for preview
  const extractYouTubeId = (url: string): string => {
    if (!url || typeof url !== "string") return "";

    try {
      const patterns = [
        /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?]+)/,
        /(?:youtube\.com\/embed\/)([^&\n?]+)/,
        /(?:youtube\.com\/v\/)([^&\n?]+)/,
      ];

      for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match && match[1]) {
          return match[1];
        }
      }
    } catch (err) {
      console.error("Error extracting YouTube ID:", err);
    }

    return "";
  };

  // Filter image medias
  const getImageMedias = () => {
    return medias.filter((media) => {
      if (!media || !media.file_type) return false;
      const isImage = media.file_type.startsWith("image/");
      const matchesSearch =
        !mediaSearchTerm ||
        (media.file_name &&
          media.file_name
            .toLowerCase()
            .includes(mediaSearchTerm.toLowerCase())) ||
        (media.url &&
          media.url.toLowerCase().includes(mediaSearchTerm.toLowerCase()));
      return isImage && matchesSearch;
    });
  };

  // Handle media selection
  const handleMediaSelect = (url: string) => {
    setFormData((prev) => ({ ...prev, thumbnail: url }));
    setShowMediaSelector(false);
  };

  // Filter programs by search term
  const filteredPrograms = programs.filter(
    (program) =>
      program.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      program.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getCategoryTitle(program.category)
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
  );

  // Pagination handlers
  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= pagination.totalPages) {
      setPagination((prev) => ({ ...prev, page }));
      fetchPrograms();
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
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Sleep & Meditation Programs</CardTitle>
              <CardDescription>
                Manage sleep and meditation programs. Showing{" "}
                {filteredPrograms.length} of {pagination.total} programs.
              </CardDescription>
            </div>

            {permissionNames.includes("create_sleep_meditation") && (
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Program
              </Button>
            )}
          </div>

          {/* Search Bar */}
          <div className="mt-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search programs by title, content, or category..."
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

          {/* Programs Table */}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : filteredPrograms.length === 0 ? (
            <div className="text-center py-12">
              <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                <Moon className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">No programs found</h3>
              <p className="text-muted-foreground mb-6">
                {searchTerm
                  ? "No programs match your search. Try a different term."
                  : "Create your first program by clicking the button above"}
              </p>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Program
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
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPrograms.map((program) => {
                      const thumbnailUrl = getS3Url(program.thumbnail);

                      return (
                        <TableRow key={program.id}>
                          <TableCell>
                            {thumbnailUrl ? (
                              <div className="relative h-16 w-24 rounded-md overflow-hidden">
                                <Image
                                  src={thumbnailUrl}
                                  alt={program.title}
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
                              <div className="font-medium">{program.title}</div>
                              <div className="text-xs text-muted-foreground line-clamp-2 max-w-md">
                                {program.content}
                              </div>
                              {program.embed_url && (
                                <div className="flex items-center gap-1 mt-1">
                                  <Play className="h-3 w-3" />
                                  <a
                                    href={program.embed_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs text-blue-600 hover:underline truncate max-w-xs"
                                  >
                                    {program.embed_url}
                                  </a>
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">
                              {getCategoryTitle(program.category)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              {program.is_active ? (
                                <>
                                  <Check className="h-4 w-4 text-green-600 mr-2" />
                                  <Badge variant="default">Active</Badge>
                                </>
                              ) : (
                                <>
                                  <X className="h-4 w-4 text-destructive mr-2" />
                                  <Badge variant="outline">Inactive</Badge>
                                </>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {formatDate(program.createdAt)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              {permissionNames.includes(
                                "update_sleep_meditation"
                              ) && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openEditModal(program)}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                              )}
                              {permissionNames.includes(
                                "delete_sleep_meditation"
                              ) && (
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => openDeleteDialog(program)}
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
                      {pagination.total} total programs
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
            <DialogTitle>Create New Program</DialogTitle>
            <DialogDescription>
              Add a new sleep or meditation program.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  name="title"
                  placeholder="Program title"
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
                  name="content"
                  placeholder="Program description/content"
                  value={formData.content}
                  onChange={(e) =>
                    setFormData({ ...formData, content: e.target.value })
                  }
                  rows={4}
                />
                {formErrors.content && (
                  <p className="text-sm text-destructive">
                    {formErrors.content}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category">Category *</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) =>
                      setFormData({ ...formData, category: value })
                    }
                    disabled={loadingCategories}
                  >
                    <SelectTrigger id="category" name="category">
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
                  <div className="flex items-center space-x-2 pt-6">
                    <Switch
                      id="is_active"
                      name="is_active"
                      checked={formData.is_active}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, is_active: checked })
                      }
                    />
                    <Label htmlFor="is_active" className="cursor-pointer">
                      Active
                    </Label>
                  </div>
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

              {/* Embed URL */}
              <div className="space-y-2">
                <Label htmlFor="embed_url">Embed URL *</Label>
                <Input
                  id="embed_url"
                  name="embed_url"
                  placeholder="https://youtube.com/embed/..."
                  value={formData.embed_url}
                  onChange={(e) =>
                    setFormData({ ...formData, embed_url: e.target.value })
                  }
                />
                {formErrors.embed_url && (
                  <p className="text-sm text-destructive">
                    {formErrors.embed_url}
                  </p>
                )}

                {formData.embed_url && (
                  <div className="mt-2">
                    <Label>Preview</Label>
                    <div className="aspect-video bg-black rounded-lg overflow-hidden mt-1">
                      <iframe
                        src={`https://www.youtube.com/embed/${extractYouTubeId(
                          formData.embed_url
                        )}`}
                        title="Video preview"
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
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
              Create Program
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Program</DialogTitle>
            <DialogDescription>
              Update program details for: {selectedProgram?.title}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-title">Title *</Label>
                <Input
                  id="edit-title"
                  name="title"
                  placeholder="Program title"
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
                  name="content"
                  placeholder="Program description/content"
                  value={formData.content}
                  onChange={(e) =>
                    setFormData({ ...formData, content: e.target.value })
                  }
                  rows={4}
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
                    <SelectTrigger id="edit-category" name="category">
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
                  <div className="flex items-center space-x-2 pt-6">
                    <Switch
                      id="edit-is_active"
                      name="is_active"
                      checked={formData.is_active}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, is_active: checked })
                      }
                    />
                    <Label htmlFor="edit-is_active" className="cursor-pointer">
                      Active
                    </Label>
                  </div>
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

              {/* Embed URL */}
              <div className="space-y-2">
                <Label htmlFor="edit-embed_url">Embed URL *</Label>
                <Input
                  id="edit-embed_url"
                  name="embed_url"
                  placeholder="https://youtube.com/embed/..."
                  value={formData.embed_url}
                  onChange={(e) =>
                    setFormData({ ...formData, embed_url: e.target.value })
                  }
                />
                {formErrors.embed_url && (
                  <p className="text-sm text-destructive">
                    {formErrors.embed_url}
                  </p>
                )}

                {formData.embed_url && (
                  <div className="mt-2">
                    <Label>Preview</Label>
                    <div className="aspect-video bg-black rounded-lg overflow-hidden mt-1">
                      <iframe
                        src={`https://www.youtube.com/embed/${extractYouTubeId(
                          formData.embed_url
                        )}`}
                        title="Video preview"
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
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
              Update Program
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
            <AlertDialogTitle>Delete Program</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the program "
              <span className="font-medium">{selectedProgram?.title}</span>"?
              <br />
              <span className="text-destructive mt-2 block">
                This action cannot be undone. The program will be permanently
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
