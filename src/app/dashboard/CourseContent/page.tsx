"use client";

import { API_BASE_URL } from "@/lib/config";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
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
  BookOpen,
  Video,
  FileText,
  HelpCircle,
  Lock,
  LockOpen,
  Pencil,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";
import Link from "next/link";

const BASE_URL =
  API_BASE_URL;

// Interfaces
interface CourseModule {
  id: string;
  title: string;
  order: number;
  course: string;
  createdAt: string;
  updatedAt: string;
  contents: CourseContent[];
}

interface CourseContent {
  id: string;
  title: string;
  order: number;
  module: string; // This is the module ID
  type: "video" | "text" | "quiz";
  text_content: string;
  video: string;
  is_locked: boolean;
  moduleDetails?: CourseModule;
  createdAt: string;
  updatedAt: string;
}

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface CourseModulesApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: CourseModule[];
  meta: PaginationMeta;
}

interface CourseContentsApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: CourseContent[];
  meta: PaginationMeta;
}

export default function CourseContentPage() {
  const { auth, getPermissionNames } = useAuth();

  const permissionNames = getPermissionNames();

  const { loading: authLoading } = useAuthGuard();
  const router = useRouter();

  const [contents, setContents] = useState<CourseContent[]>([]);
  const [courseModules, setCourseModules] = useState<CourseModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingModules, setLoadingModules] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const [selectedContent, setSelectedContent] = useState<CourseContent | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    order: 1,
    module: "",
    type: "text" as "video" | "text" | "quiz",
    text_content: "",
    video: "",
    is_locked: false,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch all course contents
  const fetchContents = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      const contentsResponse = await fetch(
        `${BASE_URL}/course-content?page=${pagination.page}&limit=${pagination.limit}`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!contentsResponse.ok) {
        throw new Error(`Failed to fetch contents: ${contentsResponse.status}`);
      }

      const contentsResult: CourseContentsApiResponse = await contentsResponse.json();

      if (contentsResult.success) {
        setContents(contentsResult.data);
        setPagination(contentsResult.meta);
      } else {
        throw new Error(contentsResult.message || "Failed to fetch contents");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken, pagination.page, pagination.limit]);

  // Fetch modules for dropdown
  const fetchCourseModules = useCallback(async () => {
    try {
      setLoadingModules(true);
      const accessToken = auth.accessToken;

      if (!accessToken) return;

      const modulesResponse = await fetch(`${BASE_URL}/course-modules?limit=100`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (modulesResponse.ok) {
        const modulesResult: CourseModulesApiResponse = await modulesResponse.json();
        if (modulesResult.success) {
          setCourseModules(modulesResult.data);
        }
      }
    } catch (err) {
      console.error("Failed to fetch modules:", err);
    } finally {
      setLoadingModules(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    if (!authLoading) {
      fetchContents();
      fetchCourseModules();
    }
  }, [authLoading, fetchContents, fetchCourseModules]);

  // Validate form
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.title.trim()) {
      errors.title = "Title is required";
    }

    if (formData.order < 1) {
      errors.order = "Order must be at least 1";
    }

    if (!formData.module) {
      errors.module = "Module is required";
    }

    if (!formData.type) {
      errors.type = "Content type is required";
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
      const accessToken = auth.accessToken;

      // Prepare request data exactly as per your demo
      const requestData = {
        title: formData.title,
        order: formData.order,
        module: formData.module,
        type: formData.type,
        text_content: formData.text_content || "",
        video: formData.video || "",
        is_locked: formData.is_locked,
      };

      console.log("Creating with data:", requestData); // Debug log

      const response = await fetch(`${BASE_URL}/course-content`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create content");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Content created successfully!");
        setShowCreateModal(false);
        resetForm();
        fetchContents();
      } else {
        throw new Error(result.message || "Failed to create content");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create content");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle delete
  const handleDelete = async () => {
    if (!selectedContent) return;

    try {
      setIsSubmitting(true);
      setError("");
      const accessToken = auth.accessToken;

      const response = await fetch(`${BASE_URL}/course-content/${selectedContent.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete content");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Content deleted successfully!");
        setShowDeleteDialog(false);

        // Remove from state
        setContents((prev) =>
          prev.filter((content) => content.id !== selectedContent.id)
        );
        setPagination((prev) => ({
          ...prev,
          total: prev.total - 1,
        }));

        setSelectedContent(null);
      } else {
        throw new Error(result.message || "Failed to delete content");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete content");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      title: "",
      order: 1,
      module: "",
      type: "text",
      text_content: "",
      video: "",
      is_locked: false,
    });
    setFormErrors({});
  };

  // Open edit page
  const handleEdit = (contentId: string) => {
    router.push(`/dashboard/CourseContent/edit/${contentId}`);
  };

  // Open delete dialog
  const openDeleteDialog = (content: CourseContent) => {
    setSelectedContent(content);
    setShowDeleteDialog(true);
  };

  // Handle type change
  const handleTypeChange = (value: "video" | "text" | "quiz") => {
    setFormData({
      ...formData,
      type: value,
    });
    
    if (formErrors.type) {
      setFormErrors(prev => ({ ...prev, type: "" }));
    }
  };

  // Get module title by ID
  const getModuleTitle = (moduleId: string) => {
    const courseModule = courseModules.find((m) => m.id === moduleId);
    return courseModule ? courseModule.title : "Unknown Module";
  };

  // Get content type icon
  const getContentTypeIcon = (type: string) => {
    switch (type) {
      case "video":
        return <Video className="h-4 w-4" />;
      case "quiz":
        return <HelpCircle className="h-4 w-4" />;
      case "text":
        return <FileText className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  // Get content type badge variant
  const getContentTypeVariant = (type: string) => {
    switch (type) {
      case "video":
        return "destructive";
      case "quiz":
        return "secondary";
      case "text":
        return "default";
      default:
        return "outline";
    }
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Pagination handlers
  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= pagination.totalPages) {
      setPagination((prev) => ({ ...prev, page }));
      fetchContents();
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
                Course Module
              </CardDescription>
            </div>
            <div className="flex gap-2">
              {/* course modules redirect */}
              <Link target="_blank" href="/dashboard/CourseModules">
              <Button variant={"outline"}>
                Go to Course Module
                </Button>
              </Link>
            </div>
              
          </div>
        </CardHeader>
      </Card>
      {/* main content */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Course Content Management</CardTitle>
              <CardDescription>
                Create and manage course content. Showing {contents.length} of{" "}
                {pagination.total} contents.
              </CardDescription>
            </div>
            {permissionNames.includes("create_course") && (
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Content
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

          {/* Contents Table */}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : contents.length === 0 ? (
            <div className="text-center py-12">
              <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                <BookOpen className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">No content found</h3>
              <p className="text-muted-foreground mb-6">
                Create your first content by clicking the button above
              </p>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Content
              </Button>
            </div>
          ) : (
            <>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Order</TableHead>
                      <TableHead>Module</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Locked</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contents.map((content) => (
                      <TableRow key={content.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            {getContentTypeIcon(content.type)}
                            <span>{content.title}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{content.order}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {getModuleTitle(content.module)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getContentTypeVariant(content.type)}>
                            {content.type}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center">
                            {content.is_locked ? (
                              <>
                                <Lock className="h-4 w-4 text-muted-foreground mr-2" />
                                <span className="text-sm">Locked</span>
                              </>
                            ) : (
                              <>
                                <LockOpen className="h-4 w-4 text-green-500 mr-2" />
                                <span className="text-sm">Unlocked</span>
                              </>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(content.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {permissionNames.includes("update_course") && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEdit(content.id)}
                            >
                              <Pencil className="h-4 w-4 mr-1" />
                              Edit
                            </Button>
                            )}
                            {permissionNames.includes("delete_course") && (

                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => openDeleteDialog(content)}
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Delete
                            </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="mt-8">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      Page {pagination.page} of {pagination.totalPages} •{" "}
                      {pagination.total} total contents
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
            <DialogTitle>Add New Content</DialogTitle>
            <DialogDescription>
              Create new course content by filling in the details below.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  name="title"
                  placeholder="Content Title"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                />
                {formErrors.title && (
                  <p className="text-sm text-destructive">{formErrors.title}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="order">Order *</Label>
                  <Input
                    id="order"
                    name="order"
                    type="number"
                    min="1"
                    placeholder="Content order"
                    value={formData.order}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        order: parseInt(e.target.value) || 1,
                      })
                    }
                  />
                  {formErrors.order && (
                    <p className="text-sm text-destructive">{formErrors.order}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="module">Module *</Label>
                  <Select
                    value={formData.module}
                    onValueChange={(value) =>
                      setFormData({ ...formData, module: value })
                    }
                    disabled={loadingModules}
                  >
                    <SelectTrigger id="module" name="module">
                      <SelectValue placeholder="Select module" />
                    </SelectTrigger>
                    <SelectContent>
                      {courseModules.map((courseModule) => (
                        <SelectItem key={courseModule.id} value={courseModule.id}>
                          {courseModule.title} (Order: {courseModule.order})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {formErrors.module && (
                    <p className="text-sm text-destructive">{formErrors.module}</p>
                  )}
                  {loadingModules && (
                    <p className="text-xs text-muted-foreground">
                      Loading modules...
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="type">Content Type *</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(value: "video" | "text" | "quiz") =>
                      handleTypeChange(value)
                    }
                  >
                    <SelectTrigger id="type" name="type">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="text">Text</SelectItem>
                      <SelectItem value="video">Video</SelectItem>
                      <SelectItem value="quiz">Quizzes</SelectItem>
                    </SelectContent>
                  </Select>
                  {formErrors.type && (
                    <p className="text-sm text-destructive">{formErrors.type}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center space-x-2 pt-6">
                    <Switch
                      id="is_locked"
                      name="is_locked"
                      checked={formData.is_locked}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, is_locked: checked })
                      }
                    />
                    <Label htmlFor="is_locked" className="cursor-pointer">
                      Lock Content
                    </Label>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Locked content requires completion of previous content
                  </p>
                </div>
              </div>

              {/* Text Content Field */}
              <div className="space-y-2">
                <Label htmlFor="text_content">Text Content</Label>
                <Textarea
                  id="text_content"
                  name="text_content"
                  placeholder="Enter text content here (optional)"
                  value={formData.text_content}
                  onChange={(e) =>
                    setFormData({ ...formData, text_content: e.target.value })
                  }
                  rows={4}
                />
                <p className="text-xs text-muted-foreground">
                  Text content for the content item
                </p>
              </div>

              {/* Video URL Field */}
              <div className="space-y-2">
                <Label htmlFor="video">Video URL</Label>
                <Input
                  id="video"
                  name="video"
                  placeholder="Enter video URL (optional)"
                  value={formData.video}
                  onChange={(e) =>
                    setFormData({ ...formData, video: e.target.value })
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Video URL for the content item
                </p>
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
              Create Content
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Content</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the content "
              <span className="font-medium">{selectedContent?.title}</span>"?
              <br />
              <span className="text-destructive mt-2 block">
                This action cannot be undone. All content data will be
                permanently removed.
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