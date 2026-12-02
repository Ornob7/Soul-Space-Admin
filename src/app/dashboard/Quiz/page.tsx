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
  HelpCircle,
  Trash2,
  Pencil,
  CheckCircle,
  Circle,
  Eye,
  EyeOff,
  TriangleAlert,
} from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";
import Link from "next/link";

const BASE_URL =
  API_BASE_URL;

// Interfaces
interface Quiz {
  id: string;
  question: string;
  options: string[];
  correct_answer: string;
  content: string; // Course content ID
  order: number;
  status: "published" | "draft";
  createdAt: string;
  updatedAt: string;
  contentDetails?: CourseContent;
}

interface CourseContent {
  id: string;
  title: string;
  type: string;
  order: number;
}

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface QuizzesApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: Quiz[];
  meta: PaginationMeta;
}

interface CourseContentsApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: CourseContent[];
  meta: PaginationMeta;
}

interface SingleQuizApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: Quiz;
}

export default function QuizzesPage() {
  const { auth, getPermissionNames } = useAuth();

  const permissionNames = getPermissionNames();
  const { loading: authLoading } = useAuthGuard();

  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [courseContents, setCourseContents] = useState<CourseContent[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingContents, setLoadingContents] = useState(false);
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

  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null);
  const [formData, setFormData] = useState({
    question: "",
    options: ["", "", "", ""],
    correct_answer: "",
    content: "",
    order: 1,
    status: "published" as "published" | "draft",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCorrectAnswer, setShowCorrectAnswer] = useState(false);

  // Fetch all quizzes
  const fetchQuizzes = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      const quizzesResponse = await fetch(
        `${BASE_URL}/quizzes?page=${pagination.page}&limit=${pagination.limit}`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!quizzesResponse.ok) {
        throw new Error(`Failed to fetch quizzes: ${quizzesResponse.status}`);
      }

      const quizzesResult: QuizzesApiResponse = await quizzesResponse.json();

      if (quizzesResult.success) {
        setQuizzes(quizzesResult.data);
        setPagination(quizzesResult.meta);
      } else {
        throw new Error(quizzesResult.message || "Failed to fetch quizzes");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken, pagination.page, pagination.limit]);

  // Fetch course contents for dropdown
  const fetchCourseContents = useCallback(async () => {
    try {
      setLoadingContents(true);
      const accessToken = auth.accessToken;

      if (!accessToken) return;

      const contentsResponse = await fetch(
        `${BASE_URL}/course-content?limit=100`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (contentsResponse.ok) {
        const contentsResult: CourseContentsApiResponse =
          await contentsResponse.json();
        if (contentsResult.success) {
          setCourseContents(contentsResult.data);
        }
      }
    } catch (err) {
      console.error("Failed to fetch course contents:", err);
    } finally {
      setLoadingContents(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    if (!authLoading) {
      fetchQuizzes();
      fetchCourseContents();
    }
  }, [authLoading, fetchQuizzes, fetchCourseContents]);

  // Validate form
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.question.trim()) {
      errors.question = "Question is required";
    }

    if (!formData.content) {
      errors.content = "Course content is required";
    }

    if (formData.order < 1) {
      errors.order = "Order must be at least 1";
    }

    // Validate options
    const validOptions = formData.options.filter((opt) => opt.trim() !== "");
    if (validOptions.length < 2) {
      errors.options = "At least 2 options are required";
    }

    if (!formData.correct_answer.trim()) {
      errors.correct_answer = "Correct answer is required";
    } else if (!formData.options.includes(formData.correct_answer)) {
      errors.correct_answer = "Correct answer must be one of the options";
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

      // Filter out empty options
      const filteredOptions = formData.options.filter(
        (opt) => opt.trim() !== ""
      );

      // Prepare request data as per your demo
      const requestData = {
        question: formData.question,
        options: filteredOptions,
        correct_answer: formData.correct_answer,
        content: formData.content,
        order: formData.order,
        status: formData.status,
      };

      console.log("Creating quiz with data:", requestData); // Debug log

      const response = await fetch(`${BASE_URL}/quizzes`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create quiz");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Quiz created successfully!");
        setShowCreateModal(false);
        resetForm();
        fetchQuizzes();
      } else {
        throw new Error(result.message || "Failed to create quiz");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create quiz");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle update
  const handleUpdate = async () => {
    if (!selectedQuiz || !validateForm()) return;

    try {
      setIsSubmitting(true);
      setError("");

      // Filter out empty options
      const filteredOptions = formData.options.filter(
        (opt) => opt.trim() !== ""
      );

      // Prepare request data as per your demo
      const requestData = {
        question: formData.question,
        options: filteredOptions,
        correct_answer: formData.correct_answer,
        content: formData.content,
        order: formData.order,
        status: formData.status,
      };

      console.log("Updating quiz with data:", requestData); // Debug log

      const response = await fetch(`${BASE_URL}/quizzes/${selectedQuiz.id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      console.log("Response status:", response.status); // Debug log

      if (!response.ok) {
        const errorData = await response.json();
        console.log("Error response:", errorData); // Debug log
        throw new Error(errorData.message || "Failed to update quiz");
      }

      const result = await response.json();
      console.log("Success response:", result); // Debug log

      if (result.success) {
        setSuccess("Quiz updated successfully!");
        setShowEditModal(false);
        resetForm();
        fetchQuizzes();
      } else {
        throw new Error(result.message || "Failed to update quiz");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update quiz");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle delete
  const handleDelete = async () => {
    if (!selectedQuiz) return;

    try {
      setIsSubmitting(true);
      setError("");

      const response = await fetch(`${BASE_URL}/quizzes/${selectedQuiz.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete quiz");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Quiz deleted successfully!");
        setShowDeleteDialog(false);

        // Remove from state
        setQuizzes((prev) =>
          prev.filter((quiz) => quiz.id !== selectedQuiz.id)
        );
        setPagination((prev) => ({
          ...prev,
          total: prev.total - 1,
        }));

        setSelectedQuiz(null);
      } else {
        throw new Error(result.message || "Failed to delete quiz");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete quiz");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      question: "",
      options: ["", "", "", ""],
      correct_answer: "",
      content: "",
      order: 1,
      status: "published",
    });
    setFormErrors({});
    setSelectedQuiz(null);
    setShowCorrectAnswer(false);
  };

  // Open edit modal
  const openEditModal = (quiz: Quiz) => {
    setSelectedQuiz(quiz);
    // Ensure we have exactly 4 options for the form
    const options = [...quiz.options];
    while (options.length < 4) {
      options.push("");
    }
    setFormData({
      question: quiz.question,
      options: options.slice(0, 4), // Take only first 4
      correct_answer: quiz.correct_answer,
      content: quiz.content,
      order: quiz.order,
      status: quiz.status,
    });
    setFormErrors({});
    setShowEditModal(true);
  };

  // Open delete dialog
  const openDeleteDialog = (quiz: Quiz) => {
    setSelectedQuiz(quiz);
    setShowDeleteDialog(true);
  };

  // Handle option change
  const handleOptionChange = (index: number, value: string) => {
    const newOptions = [...formData.options];
    newOptions[index] = value;
    setFormData({ ...formData, options: newOptions });

    // Clear option error if any
    if (formErrors.options) {
      setFormErrors((prev) => ({ ...prev, options: "" }));
    }
  };

  // Add new option
  const addOption = () => {
    setFormData({
      ...formData,
      options: [...formData.options, ""],
    });
  };

  // Remove option
  const removeOption = (index: number) => {
    if (formData.options.length <= 2) return; // Need at least 2 options

    const newOptions = [...formData.options];
    newOptions.splice(index, 1);

    // If removing the correct answer, clear it
    const newCorrectAnswer =
      formData.correct_answer === formData.options[index]
        ? ""
        : formData.correct_answer;

    setFormData({
      ...formData,
      options: newOptions,
      correct_answer: newCorrectAnswer,
    });
  };

  // Get content title by ID
  const getContentTitle = (contentId: string) => {
    const content = courseContents.find((c) => c.id === contentId);
    return content ? `${content.title} (${content.type})` : "Unknown Content";
  };

  // Get status badge variant
  const getStatusVariant = (status: string) => {
    switch (status) {
      case "published":
        return "default";
      case "draft":
        return "secondary";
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
      fetchQuizzes();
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
              <CardDescription className="text-destructive mt-2 flex gap-2 justify-between items-center">
                <TriangleAlert /> Course Content
              </CardDescription>
            </div>
            <div className="flex gap-2">
              {/* course content redirect */}
              <Link target="_blank" href="/dashboard/CourseContent">
              <Button variant={"outline"}>
                Go to Course Content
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
              <CardTitle>Quiz Management</CardTitle>
              <CardDescription>
                Create and manage quiz questions. Showing {quizzes.length} of{" "}
                {pagination.total} questions.
              </CardDescription>
            </div>

            {permissionNames.includes("create_quiz") && (
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Quiz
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

          {/* Quizzes Table */}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : quizzes.length === 0 ? (
            <div className="text-center py-12">
              <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                <HelpCircle className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">
                No quiz questions found
              </h3>
              <p className="text-muted-foreground mb-6">
                Create your first quiz question by clicking the button above
              </p>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Quiz
              </Button>
            </div>
          ) : (
            <>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Question</TableHead>
                      <TableHead>Options</TableHead>
                      <TableHead>Correct Answer</TableHead>
                      <TableHead>Content</TableHead>
                      <TableHead>Order</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {quizzes.map((quiz) => (
                      <TableRow key={quiz.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <HelpCircle className="h-4 w-4" />
                            <span className="line-clamp-2">
                              {quiz.question}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1 max-w-xs">
                            {quiz.options.slice(0, 3).map((option, idx) => (
                              <div
                                key={idx}
                                className="flex items-center gap-2"
                              >
                                <Circle className="h-2 w-2" />
                                <span className="text-sm truncate">
                                  {option}
                                </span>
                              </div>
                            ))}
                            {quiz.options.length > 3 && (
                              <Badge variant="outline" className="text-xs">
                                +{quiz.options.length - 3} more
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-green-600" />
                            <Badge
                              variant="outline"
                              className="font-mono text-xs"
                            >
                              {quiz.correct_answer}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {getContentTitle(quiz.content)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{quiz.order}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusVariant(quiz.status)}>
                            {quiz.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(quiz.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {permissionNames.includes("update_quiz") && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openEditModal(quiz)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                            )}
                            {permissionNames.includes("delete_quiz") && (
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => openDeleteDialog(quiz)}
                              >
                                <Trash2 className="h-4 w-4" />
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
                      {pagination.total} total questions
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
            <DialogTitle>Create New Quiz</DialogTitle>
            <DialogDescription>
              Add a new quiz question with options and correct answer.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="question">Question *</Label>
                <Textarea
                  id="question"
                  name="question"
                  placeholder="Enter the question"
                  value={formData.question}
                  onChange={(e) =>
                    setFormData({ ...formData, question: e.target.value })
                  }
                  rows={3}
                />
                {formErrors.question && (
                  <p className="text-sm text-destructive">
                    {formErrors.question}
                  </p>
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
                    placeholder="Quiz order"
                    value={formData.order}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        order: parseInt(e.target.value) || 1,
                      })
                    }
                  />
                  {formErrors.order && (
                    <p className="text-sm text-destructive">
                      {formErrors.order}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value: "published" | "draft") =>
                      setFormData({ ...formData, status: value })
                    }
                  >
                    <SelectTrigger id="status" name="status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="published">Published</SelectItem>
                      <SelectItem value="draft">Draft</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="content">Course Content *</Label>
                <Select
                  value={formData.content}
                  onValueChange={(value) =>
                    setFormData({ ...formData, content: value })
                  }
                  disabled={loadingContents}
                >
                  <SelectTrigger id="content" name="content">
                    <SelectValue placeholder="Select course content" />
                  </SelectTrigger>
                  <SelectContent>
                    {courseContents.map((content) => (
                      <SelectItem key={content.id} value={content.id}>
                        {content.title} ({content.type}, Order: {content.order})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {formErrors.content && (
                  <p className="text-sm text-destructive">
                    {formErrors.content}
                  </p>
                )}
                {loadingContents && (
                  <p className="text-xs text-muted-foreground">
                    Loading course contents...
                  </p>
                )}
              </div>

              {/* Options Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Options * (Minimum 2)</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addOption}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add Option
                  </Button>
                </div>

                {formData.options.map((option, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <div className="flex items-center gap-2 flex-1">
                      <Circle className="h-3 w-3 text-muted-foreground" />
                      <Input
                        placeholder={`Option ${index + 1}`}
                        value={option}
                        onChange={(e) =>
                          handleOptionChange(index, e.target.value)
                        }
                        className="flex-1"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeOption(index)}
                      disabled={formData.options.length <= 2}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}

                {formErrors.options && (
                  <p className="text-sm text-destructive">
                    {formErrors.options}
                  </p>
                )}
              </div>

              {/* Correct Answer */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="correct_answer">Correct Answer *</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowCorrectAnswer(!showCorrectAnswer)}
                  >
                    {showCorrectAnswer ? (
                      <>
                        <EyeOff className="h-4 w-4 mr-1" />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye className="h-4 w-4 mr-1" />
                        Show
                      </>
                    )}
                  </Button>
                </div>
                <Select
                  value={formData.correct_answer}
                  onValueChange={(value) =>
                    setFormData({ ...formData, correct_answer: value })
                  }
                >
                  <SelectTrigger id="correct_answer" name="correct_answer">
                    <SelectValue placeholder="Select correct answer" />
                  </SelectTrigger>
                  <SelectContent>
                    {formData.options
                      .filter((opt) => opt.trim() !== "")
                      .map((option, index) => (
                        <SelectItem key={index} value={option}>
                          {showCorrectAnswer ? option : `Option ${index + 1}`}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                {formErrors.correct_answer && (
                  <p className="text-sm text-destructive">
                    {formErrors.correct_answer}
                  </p>
                )}
                {formData.correct_answer && !showCorrectAnswer && (
                  <p className="text-xs text-muted-foreground">
                    Correct answer is hidden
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
              Create Quiz
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Quiz</DialogTitle>
            <DialogDescription>Update quiz question details.</DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-question">Question *</Label>
                <Textarea
                  id="edit-question"
                  name="question"
                  placeholder="Enter the question"
                  value={formData.question}
                  onChange={(e) =>
                    setFormData({ ...formData, question: e.target.value })
                  }
                  rows={3}
                />
                {formErrors.question && (
                  <p className="text-sm text-destructive">
                    {formErrors.question}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-order">Order *</Label>
                  <Input
                    id="edit-order"
                    name="order"
                    type="number"
                    min="1"
                    placeholder="Quiz order"
                    value={formData.order}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        order: parseInt(e.target.value) || 1,
                      })
                    }
                  />
                  {formErrors.order && (
                    <p className="text-sm text-destructive">
                      {formErrors.order}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-status">Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value: "published" | "draft") =>
                      setFormData({ ...formData, status: value })
                    }
                  >
                    <SelectTrigger id="edit-status" name="status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="published">Published</SelectItem>
                      <SelectItem value="draft">Draft</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-content">Course Content *</Label>
                <Select
                  value={formData.content}
                  onValueChange={(value) =>
                    setFormData({ ...formData, content: value })
                  }
                  disabled={loadingContents}
                >
                  <SelectTrigger id="edit-content" name="content">
                    <SelectValue placeholder="Select course content" />
                  </SelectTrigger>
                  <SelectContent>
                    {courseContents.map((content) => (
                      <SelectItem key={content.id} value={content.id}>
                        {content.title} ({content.type}, Order: {content.order})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {formErrors.content && (
                  <p className="text-sm text-destructive">
                    {formErrors.content}
                  </p>
                )}
              </div>

              {/* Options Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Options * (Minimum 2)</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addOption}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add Option
                  </Button>
                </div>

                {formData.options.map((option, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <div className="flex items-center gap-2 flex-1">
                      <Circle className="h-3 w-3 text-muted-foreground" />
                      <Input
                        placeholder={`Option ${index + 1}`}
                        value={option}
                        onChange={(e) =>
                          handleOptionChange(index, e.target.value)
                        }
                        className="flex-1"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeOption(index)}
                      disabled={formData.options.length <= 2}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}

                {formErrors.options && (
                  <p className="text-sm text-destructive">
                    {formErrors.options}
                  </p>
                )}
              </div>

              {/* Correct Answer */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="edit-correct_answer">Correct Answer *</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowCorrectAnswer(!showCorrectAnswer)}
                  >
                    {showCorrectAnswer ? (
                      <>
                        <EyeOff className="h-4 w-4 mr-1" />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye className="h-4 w-4 mr-1" />
                        Show
                      </>
                    )}
                  </Button>
                </div>
                <Select
                  value={formData.correct_answer}
                  onValueChange={(value) =>
                    setFormData({ ...formData, correct_answer: value })
                  }
                >
                  <SelectTrigger id="edit-correct_answer" name="correct_answer">
                    <SelectValue placeholder="Select correct answer" />
                  </SelectTrigger>
                  <SelectContent>
                    {formData.options
                      .filter((opt) => opt.trim() !== "")
                      .map((option, index) => (
                        <SelectItem key={index} value={option}>
                          {showCorrectAnswer ? option : `Option ${index + 1}`}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                {formErrors.correct_answer && (
                  <p className="text-sm text-destructive">
                    {formErrors.correct_answer}
                  </p>
                )}
                {formData.correct_answer && !showCorrectAnswer && (
                  <p className="text-xs text-muted-foreground">
                    Correct answer is hidden
                  </p>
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
              Update Quiz
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Quiz Question</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the quiz question "
              <span className="font-medium">{selectedQuiz?.question}</span>"?
              <br />
              <span className="text-destructive mt-2 block">
                This action cannot be undone. The quiz question will be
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
