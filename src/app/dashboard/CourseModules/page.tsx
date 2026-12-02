"use client";

import { API_BASE_URL } from "@/lib/config";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  MoreHorizontal,
  FileText,
} from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";
import Link from "next/link";

const BASE_URL =
  API_BASE_URL;

// Interfaces
interface Course {
  id: string;
  title: string;
  slug: string;
  description: string;
  thumbnail: string | null;
  enrollment_type: "free" | "paid";
  price: string;
  languages: string[];
  status: "draft" | "published" | "unpublished";
  level: "all" | "beginner" | "intermediate" | "advanced";
  discount: number;
  discount_type: "fixed" | "percentage";
  published_at: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  instructor: {
    id: string;
    email: string;
    user_type: string;
    profile: {
      name: string;
    };
  };
  modules: CourseModule[];
  totalEnrollments: number;
  totalReviews: number;
  totalQuizzes: number;
}

interface CourseModule {
  id: string;
  title: string;
  order: number;
  course: string;
  courseDetails?: Course;
  createdAt: string;
  updatedAt: string;
}

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface CoursesApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: Course[];
  meta: PaginationMeta;
}

interface CourseModulesApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: CourseModule[];
  meta: PaginationMeta;
}

interface SingleCourseModuleApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: CourseModule;
}

export default function CourseModulesPage() {
  const { auth, getPermissionNames } = useAuth();

  const permissionNames = getPermissionNames();

  const { loading: authLoading } = useAuthGuard();

  const [modules, setModules] = useState<CourseModule[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingCourses, setLoadingCourses] = useState(false);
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

  const [selectedModule, setSelectedModule] = useState<CourseModule | null>(
    null
  );
  const [formData, setFormData] = useState({
    title: "",
    order: 1,
    course: "",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch all modules
  const fetchModules = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      // Fetch modules
      const modulesResponse = await fetch(
        `${BASE_URL}/course-modules?page=${pagination.page}&limit=${pagination.limit}`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!modulesResponse.ok) {
        throw new Error(`Failed to fetch modules: ${modulesResponse.status}`);
      }

      const modulesResult: CourseModulesApiResponse =
        await modulesResponse.json();

      if (modulesResult.success) {
        setModules(modulesResult.data);
        setPagination(modulesResult.meta);
      } else {
        throw new Error(modulesResult.message || "Failed to fetch modules");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken, pagination.page, pagination.limit]);

  // Fetch courses for dropdown
  const fetchCourses = useCallback(async () => {
    try {
      setLoadingCourses(true);
      const accessToken = auth.accessToken;

      if (!accessToken) return;

      // Fetch courses
      const coursesResponse = await fetch(`${BASE_URL}/courses?limit=100`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (coursesResponse.ok) {
        const coursesResult: CoursesApiResponse = await coursesResponse.json();
        if (coursesResult.success) {
          setCourses(coursesResult.data);
        }
      }
    } catch (err) {
      console.error("Failed to fetch courses:", err);
    } finally {
      setLoadingCourses(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    if (!authLoading) {
      fetchModules();
      fetchCourses();
    }
  }, [authLoading, fetchModules, fetchCourses]);

  // Validate form for CREATE
  const validateCreateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.title.trim()) {
      errors.title = "Title is required";
    }

    if (formData.order < 1) {
      errors.order = "Order must be at least 1";
    }

    if (!formData.course) {
      errors.course = "Course is required";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Validate form for EDIT
  const validateEditForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.title.trim()) {
      errors.title = "Title is required";
    }

    if (formData.order < 1) {
      errors.order = "Order must be at least 1";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle create
  const handleCreate = async () => {
    if (!validateCreateForm()) return;

    try {
      setIsSubmitting(true);
      setError("");
      const accessToken = auth.accessToken;

      const requestData = {
        title: formData.title,
        order: formData.order,
        course: formData.course,
      };

      const response = await fetch(`${BASE_URL}/course-modules`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create module");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Module created successfully!");
        setShowCreateModal(false);
        resetForm();
        fetchModules();
      } else {
        throw new Error(result.message || "Failed to create module");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create module");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle edit
  const handleEdit = async () => {
    if (!selectedModule) {
      setError("No module selected for editing");
      return;
    }

    if (!validateEditForm()) {
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");
      const accessToken = auth.accessToken;

      const requestData = {
        title: formData.title,
        order: formData.order,
      };

      const response = await fetch(
        `${BASE_URL}/course-modules/${selectedModule.id}`,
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
        throw new Error(errorData.message || "Failed to update module");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Module updated successfully!");
        setShowEditModal(false);
        resetForm();
        fetchModules();
      } else {
        throw new Error(result.message || "Failed to update module");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update module");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle delete
  const handleDelete = async () => {
    if (!selectedModule) return;

    try {
      setIsSubmitting(true);
      setError("");
      const accessToken = auth.accessToken;

      const response = await fetch(
        `${BASE_URL}/course-modules/${selectedModule.id}`,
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
        throw new Error(errorData.message || "Failed to delete module");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Module deleted successfully!");
        setShowDeleteDialog(false);

        // Remove from state
        setModules((prev) =>
          prev.filter((module) => module.id !== selectedModule.id)
        );
        setPagination((prev) => ({
          ...prev,
          total: prev.total - 1,
        }));

        setSelectedModule(null);
      } else {
        throw new Error(result.message || "Failed to delete module");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete module");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      title: "",
      order: 1,
      course: "",
    });
    setFormErrors({});
    setSelectedModule(null);
  };

  // Open edit modal
  const openEditModal = (module: CourseModule) => {
    setSelectedModule(module);
    setFormData({
      title: module.title,
      order: module.order,
      course: module.course,
    });
    setFormErrors({});
    setShowEditModal(true);
  };

  // Open delete dialog
  const openDeleteDialog = (module: CourseModule) => {
    setSelectedModule(module);
    setShowDeleteDialog(true);
  };

  // Handle order input change
  const handleOrderChange = (value: string) => {
    const numValue = parseInt(value, 10);
    setFormData({
      ...formData,
      order: isNaN(numValue) ? 1 : numValue,
    });
    if (formErrors.order) {
      setFormErrors((prev) => ({ ...prev, order: "" }));
    }
  };

  // Handle title input change
  const handleTitleChange = (value: string) => {
    setFormData({
      ...formData,
      title: value,
    });
    if (formErrors.title) {
      setFormErrors((prev) => ({ ...prev, title: "" }));
    }
  };

  // Handle course selection change
  const handleCourseChange = (value: string) => {
    setFormData({
      ...formData,
      course: value,
    });
    if (formErrors.course) {
      setFormErrors((prev) => ({ ...prev, course: "" }));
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

  // Get course title by ID
  const getCourseTitle = (courseId: string) => {
    const course = courses.find((c) => c.id === courseId);
    return course ? course.title : "Unknown Course";
  };

  // Pagination handlers
  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= pagination.totalPages) {
      setPagination((prev) => ({ ...prev, page }));
      fetchModules();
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
                Course
              </CardDescription>
            </div>
            <div className="flex gap-2">
              {/* courses redirect */}
              <Link target="_blank" href="/dashboard/Courses">
              <Button variant={"outline"}>
                Go to Courses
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
              <CardTitle>Course Modules Management</CardTitle>
              <CardDescription>
                Create and manage course modules. Showing {modules.length} of{" "}
                {pagination.total} modules.
              </CardDescription>
            </div>
            {permissionNames.includes("create_course") && (
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Module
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

          {/* Modules Table */}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : modules.length === 0 ? (
            <div className="text-center py-12">
              <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                <FileText className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">No modules found</h3>
              <p className="text-muted-foreground mb-6">
                Create your first module by clicking the button above
              </p>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Module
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
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {modules.map((module) => (
                      <TableRow key={module.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            <span>{module.title}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{module.order}</Badge>
                        </TableCell>

                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(module.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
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
                              {permissionNames.includes("update_course") && (
                                <DropdownMenuItem
                                  onClick={() => openEditModal(module)}
                                >
                                  Edit
                                </DropdownMenuItem>
                              )}
                              {permissionNames.includes("delete_course") && (
                                <DropdownMenuItem
                                  className="text-destructive"
                                  onClick={() => openDeleteDialog(module)}
                                >
                                  Delete
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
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
                      {pagination.total} total modules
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
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New Module</DialogTitle>
            <DialogDescription>
              Create a new course module by filling in the details below.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  placeholder="Module Title"
                  value={formData.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                />
                {formErrors.title && (
                  <p className="text-sm text-destructive">{formErrors.title}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="order">Order *</Label>
                <Input
                  id="order"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Module order"
                  value={formData.order}
                  onChange={(e) => handleOrderChange(e.target.value)}
                />
                {formErrors.order && (
                  <p className="text-sm text-destructive">{formErrors.order}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Lower numbers appear first in the course
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="course">Course *</Label>
                <Select
                  value={formData.course}
                  onValueChange={handleCourseChange}
                  disabled={loadingCourses}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select course" />
                  </SelectTrigger>
                  <SelectContent>
                    {courses.map((course) => (
                      <SelectItem key={course.id} value={course.id}>
                        {course.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {formErrors.course && (
                  <p className="text-sm text-destructive">
                    {formErrors.course}
                  </p>
                )}
                {loadingCourses && (
                  <p className="text-xs text-muted-foreground">
                    Loading courses...
                  </p>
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
              Create Module
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Module</DialogTitle>
            <DialogDescription>Update module details.</DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-title">Title *</Label>
                <Input
                  id="edit-title"
                  placeholder="Module Title"
                  value={formData.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                />
                {formErrors.title && (
                  <p className="text-sm text-destructive">{formErrors.title}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-order">Order *</Label>
                <Input
                  id="edit-order"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Module order"
                  value={formData.order}
                  onChange={(e) => handleOrderChange(e.target.value)}
                />
                {formErrors.order && (
                  <p className="text-sm text-destructive">{formErrors.order}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Lower numbers appear first in the course
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-course">Course</Label>
                <div className="flex items-center space-x-2">
                  <Badge variant="secondary" className="px-3 py-1.5">
                    {getCourseTitle(formData.course)}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    (Course cannot be changed)
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Course cannot be changed after creation
                </p>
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
            <Button
              onClick={handleEdit}
              disabled={isSubmitting}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Update Module
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Module</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the module "
              <span className="font-medium">{selectedModule?.title}</span>"?
              <br />
              <span className="text-destructive mt-2 block">
                This action cannot be undone. All module data will be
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
