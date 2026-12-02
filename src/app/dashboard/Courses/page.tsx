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
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Loader2,
  Plus,
  BookOpen,
  DollarSign,
  User,
  Image as ImageIcon,
  Edit,
  Trash2,
  Search,
  Check,
  X,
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
interface Media {
  id: string;
  file_name: string;
  url: string;
  file_type: string;
  file_size: number;
  createdAt: string;
}

interface User {
  id: string;
  email: string;
  user_type: string;
  first_name: string;
  last_name: string;
  profile?: {
    name: string;
  };
}

interface Category {
  id: string;
  title: string;
  description?: string;
  createdAt: string;
}

interface Course {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  instructor_id: string;
  category_id: string;
  tags: string[];
  status: "draft" | "published" | "unpublished";
  enrollment_type: "free" | "paid";
  price: number;
  discount: number;
  discount_type: "fixed" | "percentage";
  languages: string[];
  level: "all" | "beginner" | "intermediate" | "advanced";
  createdAt: string;
  updatedAt: string;
  instructor?: User;
  category?: Category;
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

interface MediaApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: Media[];
  meta: PaginationMeta;
}

interface UsersApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: User[];
  meta: PaginationMeta;
}

interface CategoriesApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: Category[];
  meta: PaginationMeta;
}

// Language options
const LANGUAGE_OPTIONS = ["English", "Bengali"];

export default function CoursesPage() {
  const { auth, getPermissionNames } = useAuth();

  const permissionNames = getPermissionNames();

  const { loading: authLoading } = useAuthGuard();

  const [courses, setCourses] = useState<Course[]>([]);
  const [media, setMedia] = useState<Media[]>([]);
  const [psychologists, setPsychologists] = useState<User[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadingResources, setLoadingResources] = useState(false);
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

  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    thumbnail: "",
    instructor_id: "",
    category_id: "",
    tags: [] as string[],
    status: "draft" as "draft" | "published" | "unpublished",
    enrollment_type: "free" as "free" | "paid",
    price: 0,
    discount: 0,
    discount_type: "fixed" as "fixed" | "percentage",
    languages: [] as string[],
    level: "beginner" as "all" | "beginner" | "intermediate" | "advanced",
    tagInput: "", // For adding new tags
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mediaSearchTerm, setMediaSearchTerm] = useState("");

  // Fetch all required data
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      // Fetch courses
      const coursesResponse = await fetch(
        `${BASE_URL}/courses?page=${pagination.page}&limit=${pagination.limit}`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!coursesResponse.ok) {
        throw new Error(`Failed to fetch courses: ${coursesResponse.status}`);
      }

      const coursesResult: CoursesApiResponse = await coursesResponse.json();

      if (coursesResult.success) {
        setCourses(coursesResult.data);
        setPagination(coursesResult.meta);
      } else {
        throw new Error(coursesResult.message || "Failed to fetch courses");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken, pagination.page, pagination.limit]);

  // Fetch resources (media, psychologists, categories)
  const fetchResources = useCallback(async () => {
    try {
      setLoadingResources(true);
      const accessToken = auth.accessToken;

      if (!accessToken) return;

      // Fetch media
      const mediaResponse = await fetch(`${BASE_URL}/medias?limit=100`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (mediaResponse.ok) {
        const mediaResult: MediaApiResponse = await mediaResponse.json();
        if (mediaResult.success) {
          setMedia(mediaResult.data);
        }
      }

      // Fetch users (psychologists)
      const usersResponse = await fetch(`${BASE_URL}/users`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (usersResponse.ok) {
        const usersResult: UsersApiResponse = await usersResponse.json();
        if (usersResult.success) {
          // Filter psychologists only - using the correct property name from your data
          const filteredPsychologists = usersResult.data.filter(
            (user: User) => user.user_type === "psychologist"
          );
          setPsychologists(filteredPsychologists);
        }
      }

      // Fetch categories
      const categoriesResponse = await fetch(`${BASE_URL}/categories`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (categoriesResponse.ok) {
        const categoriesResult: CategoriesApiResponse =
          await categoriesResponse.json();
        if (categoriesResult.success) {
          setCategories(categoriesResult.data);
        }
      }
    } catch (err) {
      console.error("Failed to fetch resources:", err);
    } finally {
      setLoadingResources(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    if (!authLoading) {
      fetchData();
      fetchResources();
    }
  }, [authLoading, fetchData, fetchResources]);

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

    if (!formData.description.trim()) {
      errors.description = "Description is required";
    }

    if (!formData.instructor_id) {
      errors.instructor_id = "Instructor is required";
    }

    if (!formData.category_id) {
      errors.category_id = "Category is required";
    }

    if (formData.enrollment_type === "paid" && formData.price <= 0) {
      errors.price = "Price must be greater than 0 for paid courses";
    }

    if (formData.discount < 0) {
      errors.discount = "Discount cannot be negative";
    }

    if (formData.discount > 0 && !formData.discount_type) {
      errors.discount_type = "Discount type is required when discount is set";
    }

    if (formData.languages.length === 0) {
      errors.languages = "At least one language is required";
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

      const requestData = {
        title: formData.title,
        description: formData.description,
        thumbnail: formData.thumbnail,
        instructor_id: formData.instructor_id,
        category_id: formData.category_id,
        tags: formData.tags,
        status: formData.status,
        enrollment_type: formData.enrollment_type,
        price: Number(formData.price), // Convert to number
        discount: Number(formData.discount), // Convert to number
        discount_type: formData.discount_type,
        languages: formData.languages.map((lang) => lang.toLowerCase()), // Convert to lowercase
        level: formData.level,
      };

      const response = await fetch(`${BASE_URL}/courses`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create course");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Course created successfully!");
        setShowCreateModal(false);
        resetForm();
        fetchData();
      } else {
        throw new Error(result.message || "Failed to create course");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create course");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle edit
  const handleEdit = async () => {
    if (!selectedCourse || !validateForm()) return;

    try {
      setIsSubmitting(true);
      setError("");
      const accessToken = auth.accessToken;

      const requestData = {
        title: formData.title,
        description: formData.description,
        thumbnail: formData.thumbnail,
        instructor_id: formData.instructor_id,
        category_id: formData.category_id,
        tags: formData.tags,
        status: formData.status,
        enrollment_type: formData.enrollment_type,
        price: Number(formData.price), // Convert to number
        discount: Number(formData.discount), // Convert to number
        discount_type: formData.discount_type,
        languages: formData.languages.map((lang) => lang.toLowerCase()), // Convert to lowercase
        level: formData.level,
      };

      const response = await fetch(`${BASE_URL}/courses/${selectedCourse.id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update course");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Course updated successfully!");
        setShowEditModal(false);
        resetForm();
        fetchData();
      } else {
        throw new Error(result.message || "Failed to update course");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update course");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle delete
  const handleDelete = async () => {
    if (!selectedCourse) return;

    try {
      setIsSubmitting(true);
      setError("");
      const accessToken = auth.accessToken;

      const response = await fetch(`${BASE_URL}/courses/${selectedCourse.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete course");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Course deleted successfully!");
        setShowDeleteDialog(false);

        // Remove from state
        setCourses((prev) =>
          prev.filter((course) => course.id !== selectedCourse.id)
        );
        setPagination((prev) => ({
          ...prev,
          total: prev.total - 1,
        }));

        setSelectedCourse(null);
      } else {
        throw new Error(result.message || "Failed to delete course");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete course");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      thumbnail: "",
      instructor_id: "",
      category_id: "",
      tags: [],
      status: "draft",
      enrollment_type: "free",
      price: 0,
      discount: 0,
      discount_type: "fixed",
      languages: [],
      level: "beginner",
      tagInput: "",
    });
    setFormErrors({});
    setSelectedCourse(null);
  };

  // Open edit modal
  const openEditModal = (course: Course) => {
    setSelectedCourse(course);
    setFormData({
      title: course.title,
      description: course.description,
      thumbnail: course.thumbnail, // Store the original URL from API
      instructor_id: course.instructor_id, // Store the original instructor_id from API
      category_id: course.category_id, // Store the original category_id from API
      tags: course.tags || [],
      status: course.status,
      enrollment_type: course.enrollment_type,
      price: course.price,
      discount: course.discount,
      discount_type: course.discount_type,
      languages: course.languages || [],
      level: course.level,
      tagInput: "",
    });
    setShowEditModal(true);
  };

  // Open delete dialog
  const openDeleteDialog = (course: Course) => {
    setSelectedCourse(course);
    setShowDeleteDialog(true);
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

  // Handle language selection - updated for single select
  const handleLanguageChange = (value: string) => {
    if (value) {
      setFormData((prev) => ({
        ...prev,
        languages: [value], // Set only the selected language
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        languages: [],
      }));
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

  // Get status badge variant
  const getStatusVariant = (status: string) => {
    switch (status) {
      case "published":
        return "default";
      case "draft":
        return "secondary";
      case "unpublished":
        return "destructive";
      default:
        return "outline";
    }
  };

  // Get enrollment type badge variant
  const getEnrollmentVariant = (type: string) => {
    return type === "paid" ? "default" : "outline";
  };

  // Get level badge variant - updated for new level values
  const getLevelVariant = (level: string) => {
    switch (level) {
      case "beginner":
        return "secondary";
      case "intermediate":
        return "default";
      case "advanced":
        return "destructive";
      case "all":
        return "outline";
      default:
        return "outline";
    }
  };

  // Pagination handlers
  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= pagination.totalPages) {
      setPagination((prev) => ({ ...prev, page }));
      fetchData();
    }
  };

  // Filter image medias
  const getImageMedias = () => {
    return media.filter((mediaItem) => {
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
                Course Categories, Instructors and Images
              </CardDescription>
            </div>
            <div className="flex gap-2">
              {/* blog categories redirect */}
              <Link target="_blank" href="/dashboard/Category">
              <Button variant={"outline"}>
                Go to Categories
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
      </Card>
      
      {/* main content */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Courses Management</CardTitle>
              <CardDescription>
                Create and manage courses. Showing {courses.length} of{" "}
                {pagination.total} courses.
              </CardDescription>
            </div>
            {permissionNames.includes("create_course") && (
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Course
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

          {/* Courses Table */}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : courses.length === 0 ? (
            <div className="text-center py-12">
              <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                <BookOpen className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">No courses found</h3>
              <p className="text-muted-foreground mb-6">
                Create your first course by clicking the button above
              </p>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Course
              </Button>
            </div>
          ) : (
            <>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Languages</TableHead>
                      <TableHead>Level</TableHead>
                      <TableHead>Discount</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {courses.map((course) => {
                      const thumbnailUrl = getS3Url(course.thumbnail);

                      return (
                        <TableRow key={course.id}>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              {thumbnailUrl && (
                                <div className="relative h-10 w-10 rounded-md overflow-hidden">
                                  <Image
                                    src={thumbnailUrl}
                                    alt={course.title}
                                    fill
                                    className="object-cover"
                                    sizes="40px"
                                    onError={(e) => {
                                      const target =
                                        e.target as HTMLImageElement;
                                      target.style.display = "none";
                                    }}
                                  />
                                </div>
                              )}
                              <span>{course.title}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={getStatusVariant(course.status)}>
                              {course.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={getEnrollmentVariant(
                                course.enrollment_type
                              )}
                            >
                              {course.enrollment_type}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {course.enrollment_type === "paid" ? (
                              <div className="flex items-center gap-1">
                                <DollarSign className="h-3 w-3" />
                                <span>{course.price}</span>
                                {course.discount > 0 && (
                                  <span className="text-xs text-muted-foreground line-through ml-1">
                                    {course.discount_type === "percentage"
                                      ? `-${course.discount}%`
                                      : `-${course.discount}`}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <Badge variant="outline">Free</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1 max-w-xs">
                              {course.languages?.slice(0, 2).map((lang) => (
                                <Badge
                                  key={lang}
                                  variant="outline"
                                  className="text-xs"
                                >
                                  {lang}
                                </Badge>
                              ))}
                              {course.languages?.length > 2 && (
                                <Badge variant="secondary" className="text-xs">
                                  +{course.languages.length - 2}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={getLevelVariant(course.level)}>
                              {course.level}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {course.discount > 0 ? (
                              <div className="text-sm">
                                {course.discount}
                                <span className="text-xs text-muted-foreground ml-1">
                                  {course.discount_type}
                                </span>
                              </div>
                            ) : (
                              <span className="text-sm text-muted-foreground">
                                None
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {formatDate(course.createdAt)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              {permissionNames.includes("update_course") && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openEditModal(course)}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                              )}
                              {permissionNames.includes("delete_course") && (
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => openDeleteDialog(course)}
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
                    {pagination.total} total courses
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
            <DialogTitle>Add New Course</DialogTitle>
            <DialogDescription>
              Create a new course by filling in the details below.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Basic Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Basic Information</h3>

              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  placeholder="Course Title"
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
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  placeholder="Course description"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  rows={4}
                />
                {formErrors.description && (
                  <p className="text-sm text-destructive">
                    {formErrors.description}
                  </p>
                )}
              </div>
            </div>

            {/* Media & Personnel */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Media & Personnel</h3>

              {/* Thumbnail Selection - UPDATED */}
              <div className="space-y-2">
                <Label htmlFor="thumbnail">Thumbnail</Label>

                <div className="space-y-4">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => setShowMediaSelector(true)}
                    type="button"
                    disabled={loadingResources}
                  >
                    <ImageIcon className="h-4 w-4 mr-2" />
                    {formData.thumbnail ? (
                      <div className="flex items-center gap-2">
                        <span className="truncate">
                          {media.find((m) => m.url === formData.thumbnail)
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
                          {media.find((m) => m.url === formData.thumbnail)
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

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="instructor">Instructor *</Label>
                  <Select
                    value={formData.instructor_id}
                    onValueChange={(value) =>
                      setFormData({ ...formData, instructor_id: value })
                    }
                    disabled={loadingResources}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select instructor" />
                    </SelectTrigger>
                    <SelectContent>
                      {psychologists.map((psych) => (
                        <SelectItem key={psych.id} value={psych.id}>
                          {psych.profile?.name ||
                            `${psych.first_name} ${psych.last_name}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {formErrors.instructor_id && (
                    <p className="text-sm text-destructive">
                      {formErrors.instructor_id}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Course Category *</Label>
                  <Select
                    value={formData.category_id}
                    onValueChange={(value) =>
                      setFormData({ ...formData, category_id: value })
                    }
                    disabled={loadingResources}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {formErrors.category_id && (
                    <p className="text-sm text-destructive">
                      {formErrors.category_id}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Course Settings */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Course Settings</h3>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(
                      value: "draft" | "published" | "unpublished"
                    ) => setFormData({ ...formData, status: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                      <SelectItem value="unpublished">Unpublished</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="enrollment_type">Enrollment Type</Label>
                  <Select
                    value={formData.enrollment_type}
                    onValueChange={(value: "free" | "paid") => {
                      setFormData({
                        ...formData,
                        enrollment_type: value,
                        price: value === "free" ? 0 : formData.price,
                      });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="free">Free</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="price">Price *</Label>
                  <Input
                    id="price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        price: parseFloat(e.target.value) || 0,
                      })
                    }
                    disabled={formData.enrollment_type === "free"}
                  />
                  {formErrors.price && (
                    <p className="text-sm text-destructive">
                      {formErrors.price}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="discount">Discount</Label>
                  <Input
                    id="discount"
                    type="number"
                    min="0"
                    value={formData.discount}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        discount: parseFloat(e.target.value) || 0,
                      })
                    }
                  />
                  {formErrors.discount && (
                    <p className="text-sm text-destructive">
                      {formErrors.discount}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="discount_type">Discount Type</Label>
                  <Select
                    value={formData.discount_type}
                    onValueChange={(value: "fixed" | "percentage") =>
                      setFormData({ ...formData, discount_type: value })
                    }
                    disabled={formData.discount === 0}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fixed">Fixed</SelectItem>
                      <SelectItem value="percentage">Percentage</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="level">Level</Label>
                  <Select
                    value={formData.level}
                    onValueChange={(
                      value: "all" | "beginner" | "intermediate" | "advanced"
                    ) => setFormData({ ...formData, level: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="beginner">Beginner</SelectItem>
                      <SelectItem value="intermediate">Intermediate</SelectItem>
                      <SelectItem value="advanced">Advanced</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Language */}
                <div className="space-y-2">
                  <Label htmlFor="languages">Language *</Label>
                  <Select
                    value={formData.languages[0] || ""}
                    onValueChange={handleLanguageChange}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select language" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="English">English</SelectItem>
                      <SelectItem value="Bengali">Bengali</SelectItem>
                    </SelectContent>
                  </Select>
                  {formErrors.languages && (
                    <p className="text-sm text-destructive">
                      {formErrors.languages}
                    </p>
                  )}
                  {formData.languages.length > 0 && (
                    <div className="mt-2">
                      <Badge variant="secondary" className="mr-2">
                        {formData.languages[0]}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => handleLanguageChange("")}
                        className="text-sm text-muted-foreground hover:text-destructive"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Tags */}
            <div className="space-y-2">
              <Label htmlFor="tags">Tags</Label>
              <Input
                id="tags"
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
              Create Course
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Course</DialogTitle>
            <DialogDescription>Update course details.</DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Basic Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Basic Information</h3>

              <div className="space-y-2">
                <Label htmlFor="edit-title">Title *</Label>
                <Input
                  id="edit-title"
                  placeholder="Course Title"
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
                <Label htmlFor="edit-description">Description *</Label>
                <Textarea
                  id="edit-description"
                  placeholder="Course description"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  rows={4}
                />
                {formErrors.description && (
                  <p className="text-sm text-destructive">
                    {formErrors.description}
                  </p>
                )}
              </div>
            </div>

            {/* Media & Personnel */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Media & Personnel</h3>

              {/* Thumbnail Selection - UPDATED */}
              <div className="space-y-2">
                <Label htmlFor="edit-thumbnail">Thumbnail</Label>

                <div className="space-y-4">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => setShowMediaSelector(true)}
                    type="button"
                    disabled={loadingResources}
                  >
                    <ImageIcon className="h-4 w-4 mr-2" />
                    {formData.thumbnail ? (
                      <div className="flex items-center gap-2">
                        <span className="truncate">
                          {media.find((m) => m.url === formData.thumbnail)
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
                          {media.find((m) => m.url === formData.thumbnail)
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

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-instructor">Instructor *</Label>
                  <Select
                    value={formData.instructor_id}
                    onValueChange={(value) =>
                      setFormData({ ...formData, instructor_id: value })
                    }
                    disabled={loadingResources}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select instructor" />
                    </SelectTrigger>
                    <SelectContent>
                      {psychologists.map((psych) => (
                        <SelectItem key={psych.id} value={psych.id}>
                          {psych.profile?.name ||
                            `${psych.first_name} ${psych.last_name}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {formErrors.instructor_id && (
                    <p className="text-sm text-destructive">
                      {formErrors.instructor_id}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-category">Category *</Label>
                  <Select
                    value={formData.category_id}
                    onValueChange={(value) =>
                      setFormData({ ...formData, category_id: value })
                    }
                    disabled={loadingResources}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {formErrors.category_id && (
                    <p className="text-sm text-destructive">
                      {formErrors.category_id}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Course Settings */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Course Settings</h3>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-status">Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(
                      value: "draft" | "published" | "unpublished"
                    ) => setFormData({ ...formData, status: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                      <SelectItem value="unpublished">Unpublished</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-enrollment_type">Enrollment Type</Label>
                  <Select
                    value={formData.enrollment_type}
                    onValueChange={(value: "free" | "paid") => {
                      setFormData({
                        ...formData,
                        enrollment_type: value,
                        price: value === "free" ? 0 : formData.price,
                      });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="free">Free</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-price">Price *</Label>
                  <Input
                    id="edit-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        price: parseFloat(e.target.value) || 0,
                      })
                    }
                    disabled={formData.enrollment_type === "free"}
                  />
                  {formErrors.price && (
                    <p className="text-sm text-destructive">
                      {formErrors.price}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-discount">Discount</Label>
                  <Input
                    id="edit-discount"
                    type="number"
                    min="0"
                    value={formData.discount}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        discount: parseFloat(e.target.value) || 0,
                      })
                    }
                  />
                  {formErrors.discount && (
                    <p className="text-sm text-destructive">
                      {formErrors.discount}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-discount_type">Discount Type</Label>
                  <Select
                    value={formData.discount_type}
                    onValueChange={(value: "fixed" | "percentage") =>
                      setFormData({ ...formData, discount_type: value })
                    }
                    disabled={formData.discount === 0}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fixed">Fixed</SelectItem>
                      <SelectItem value="percentage">Percentage</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-level">Level</Label>
                  <Select
                    value={formData.level}
                    onValueChange={(
                      value: "all" | "beginner" | "intermediate" | "advanced"
                    ) => setFormData({ ...formData, level: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="beginner">Beginner</SelectItem>
                      <SelectItem value="intermediate">Intermediate</SelectItem>
                      <SelectItem value="advanced">Advanced</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Language */}
                <div className="space-y-2">
                  <Label htmlFor="edit-languages">Language *</Label>
                  <Select
                    value={formData.languages[0] || ""}
                    onValueChange={handleLanguageChange}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select language" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="English">English</SelectItem>
                      <SelectItem value="Bengali">Bengali</SelectItem>
                    </SelectContent>
                  </Select>
                  {formErrors.languages && (
                    <p className="text-sm text-destructive">
                      {formErrors.languages}
                    </p>
                  )}
                  {formData.languages.length > 0 && (
                    <div className="mt-2">
                      <Badge variant="secondary" className="mr-2">
                        {formData.languages[0]}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => handleLanguageChange("")}
                        className="text-sm text-muted-foreground hover:text-destructive"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>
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
              onClick={() => {
                setShowEditModal(false);
                resetForm();
              }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button onClick={handleEdit} disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Update Course
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Media Selector Modal - ADDED FROM SLEEP MEDITATION PAGE */}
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
              {loadingResources ? (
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
            <AlertDialogTitle>Delete Course</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the course "
              <span className="font-medium">{selectedCourse?.title}</span>"?
              <br />
              <span className="text-destructive mt-2 block">
                This action cannot be undone. All course data will be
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
