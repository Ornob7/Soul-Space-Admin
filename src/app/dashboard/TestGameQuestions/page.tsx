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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2,
  Plus,
  Edit,
  Trash2,
  Search,
  HelpCircle,
  ListChecks,
  Hash,
  FileQuestion,
  TriangleAlert,
} from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";
import Link from "next/link";

const BASE_URL = API_BASE_URL;

// Interfaces
interface TestGame {
  id: string;
  title: string;
  type: "test" | "game";
  description: string;
  thumbnail: string | null;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Option {
  text: string;
  mark: number;
}

interface TestGameQuestion {
  id: string;
  question: string;
  options: Option[];
  createdAt: string;
  updatedAt: string;
  test_game: TestGame;
}

interface TestGamesApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: TestGame[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface TestGameQuestionsApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: TestGameQuestion[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface SingleTestGameQuestionApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: TestGameQuestion;
}

interface CreateQuestionData {
  question: string;
  test_game: string;
  options: Option[];
}

interface UpdateQuestionData {
  question?: string;
  test_game?: string;
  options?: Option[];
}

export default function TestGameQuestionsPage() {
  const { auth, getPermissionNames } = useAuth();

  const permissionNames = getPermissionNames();

  const { loading: authLoading } = useAuthGuard();

  const [questions, setQuestions] = useState<TestGameQuestion[]>([]);
  const [testGames, setTestGames] = useState<TestGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingTestGames, setLoadingTestGames] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const [selectedQuestion, setSelectedQuestion] = useState<TestGameQuestion | null>(null);
  const [createFormData, setCreateFormData] = useState<CreateQuestionData>({
    question: "",
    test_game: "",
    options: [
      { text: "", mark: 0 },
      { text: "", mark: 1 },
      { text: "", mark: 2 },
      { text: "", mark: 3 },
      { text: "", mark: 4 },
    ],
  });
  const [editFormData, setEditFormData] = useState<UpdateQuestionData>({
    question: "",
    test_game: "",
    options: [],
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [testGameFilter, setTestGameFilter] = useState<string>("all");

  // Fetch test game questions
  const fetchQuestions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      const response = await fetch(`${BASE_URL}/test-game-questions`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch questions: ${response.status}`);
      }

      const result: TestGameQuestionsApiResponse = await response.json();

      if (result.success) {
        setQuestions(result.data);
      } else {
        throw new Error(result.message || "Failed to fetch questions");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken]);

  // Fetch test games
  const fetchTestGames = useCallback(async () => {
    try {
      setLoadingTestGames(true);
      const accessToken = auth.accessToken;

      if (!accessToken) return;

      const response = await fetch(`${BASE_URL}/test-games`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const result: TestGamesApiResponse = await response.json();
        if (result.success) {
          setTestGames(result.data);
        }
      }
    } catch (err) {
      console.error("Failed to fetch test games:", err);
    } finally {
      setLoadingTestGames(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    if (!authLoading) {
      fetchQuestions();
      fetchTestGames();
    }
  }, [authLoading, fetchQuestions, fetchTestGames]);

  // Validate create form
  const validateCreateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!createFormData.question.trim()) {
      errors.question = "Question is required";
    }

    if (!createFormData.test_game) {
      errors.test_game = "Test Game is required";
    }

    // Validate options
    createFormData.options.forEach((option, index) => {
      if (!option.text.trim()) {
        errors[`option_${index}`] = `Option ${index + 1} text is required`;
      }
      if (option.mark < 0 || option.mark > 10) {
        errors[`option_mark_${index}`] = `Option ${index + 1} mark must be between 0 and 10`;
      }
    });

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Validate edit form
  const validateEditForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!editFormData.question?.trim()) {
      errors.question = "Question is required";
    }

    if (!editFormData.test_game) {
      errors.test_game = "Test Game is required";
    }

    // Validate options
    editFormData.options?.forEach((option, index) => {
      if (!option.text.trim()) {
        errors[`option_${index}`] = `Option ${index + 1} text is required`;
      }
      if (option.mark < 0 || option.mark > 10) {
        errors[`option_mark_${index}`] = `Option ${index + 1} mark must be between 0 and 10`;
      }
    });

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle create question
  const handleCreateQuestion = async () => {
    if (!validateCreateForm()) return;

    try {
      setIsSubmitting(true);
      setError("");

      const requestData = {
        question: createFormData.question.trim(),
        test_game: createFormData.test_game,
        options: createFormData.options.map(opt => ({
          text: opt.text.trim(),
          mark: Number(opt.mark),
        })),
      };

      const response = await fetch(`${BASE_URL}/test-game-questions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create question");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Question created successfully!");
        setShowCreateModal(false);
        resetCreateForm();
        fetchQuestions();
      } else {
        throw new Error(result.message || "Failed to create question");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create question");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle update question
  const handleUpdateQuestion = async () => {
    if (!selectedQuestion || !validateEditForm()) return;

    try {
      setIsSubmitting(true);
      setError("");

      const requestData: Record<string, any> = {};
      
      if (editFormData.question) {
        requestData.question = editFormData.question.trim();
      }
      
      if (editFormData.test_game) {
        requestData.test_game = editFormData.test_game;
      }
      
      if (editFormData.options) {
        requestData.options = editFormData.options.map(opt => ({
          text: opt.text.trim(),
          mark: Number(opt.mark),
        }));
      }

      const response = await fetch(`${BASE_URL}/test-game-questions/${selectedQuestion.id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update question");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Question updated successfully!");
        setShowEditModal(false);
        resetEditForm();
        fetchQuestions();
      } else {
        throw new Error(result.message || "Failed to update question");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update question");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle delete question
  const handleDeleteQuestion = async () => {
    if (!selectedQuestion) return;

    try {
      setIsSubmitting(true);
      setError("");

      const response = await fetch(`${BASE_URL}/test-game-questions/${selectedQuestion.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete question");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Question deleted successfully!");
        setShowDeleteDialog(false);

        // Remove from state
        setQuestions((prev) => prev.filter((question) => question.id !== selectedQuestion.id));
        setSelectedQuestion(null);
      } else {
        throw new Error(result.message || "Failed to delete question");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete question");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset create form
  const resetCreateForm = () => {
    setCreateFormData({
      question: "",
      test_game: "",
      options: [
        { text: "", mark: 0 },
        { text: "", mark: 1 },
        { text: "", mark: 2 },
        { text: "", mark: 3 },
        { text: "", mark: 4 },
      ],
    });
    setFormErrors({});
  };

  // Reset edit form
  const resetEditForm = () => {
    setEditFormData({
      question: "",
      test_game: "",
      options: [],
    });
    setFormErrors({});
    setSelectedQuestion(null);
  };

  // Open edit modal
  const openEditModal = (question: TestGameQuestion) => {
    setSelectedQuestion(question);
    setEditFormData({
      question: question.question,
      test_game: question.test_game.id,
      options: question.options,
    });
    setFormErrors({});
    setShowEditModal(true);
  };

  // Open delete dialog
  const openDeleteDialog = (question: TestGameQuestion) => {
    setSelectedQuestion(question);
    setShowDeleteDialog(true);
  };

  // Format date
  const formatDate = (dateString: string) => {
    try {
      if (!dateString) return "N/A";
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "Invalid Date";
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch (error) {
      console.error("Error formatting date:", dateString, error);
      return "Invalid Date";
    }
  };

  // Handle option text change
  const handleOptionTextChange = (index: number, value: string) => {
    const newOptions = [...createFormData.options];
    newOptions[index].text = value;
    setCreateFormData({ ...createFormData, options: newOptions });
  };

  // Handle option mark change
  const handleOptionMarkChange = (index: number, value: string) => {
    const newOptions = [...createFormData.options];
    newOptions[index].mark = parseInt(value) || 0;
    setCreateFormData({ ...createFormData, options: newOptions });
  };

  // Handle edit option text change
  const handleEditOptionTextChange = (index: number, value: string) => {
    const newOptions = [...(editFormData.options || [])];
    newOptions[index].text = value;
    setEditFormData({ ...editFormData, options: newOptions });
  };

  // Handle edit option mark change
  const handleEditOptionMarkChange = (index: number, value: string) => {
    const newOptions = [...(editFormData.options || [])];
    newOptions[index].mark = parseInt(value) || 0;
    setEditFormData({ ...editFormData, options: newOptions });
  };

  // Add new option
  const addNewOption = () => {
    const newOptions = [...createFormData.options];
    const lastMark = newOptions[newOptions.length - 1]?.mark || 0;
    newOptions.push({ text: "", mark: lastMark + 1 });
    setCreateFormData({ ...createFormData, options: newOptions });
  };

  // Remove option
  const removeOption = (index: number) => {
    const newOptions = [...createFormData.options];
    if (newOptions.length > 2) {
      newOptions.splice(index, 1);
      setCreateFormData({ ...createFormData, options: newOptions });
    }
  };

  // Add new edit option
  const addNewEditOption = () => {
    const newOptions = [...(editFormData.options || [])];
    const lastMark = newOptions[newOptions.length - 1]?.mark || 0;
    newOptions.push({ text: "", mark: lastMark + 1 });
    setEditFormData({ ...editFormData, options: newOptions });
  };

  // Remove edit option
  const removeEditOption = (index: number) => {
    const newOptions = [...(editFormData.options || [])];
    if (newOptions.length > 2) {
      newOptions.splice(index, 1);
      setEditFormData({ ...editFormData, options: newOptions });
    }
  };

  // Filter questions
  const filteredQuestions = questions.filter(question => {
    const matchesSearch = !searchTerm || 
      (question.question && question.question.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (question.test_game?.title && question.test_game.title.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesTestGame = testGameFilter === "all" || 
      (question.test_game?.id && question.test_game.id === testGameFilter);
    
    return matchesSearch && matchesTestGame;
  });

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
                <TriangleAlert /> Test Game
              </CardDescription>
            </div>
            <div className="flex gap-2">
              {/* course Test Games redirect */}
              <Link target="_blank" href="/dashboard/TestGame">
              <Button variant={"outline"}>
                Go to Test Games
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
              <CardTitle>Test Game Questions</CardTitle>
              <CardDescription>
                Manage questions for psychological tests and games. Showing {filteredQuestions.length} of{" "}
                {questions.length} questions.
              </CardDescription>
            </div>
            
{permissionNames.includes("create_test_game") && (
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Create Question
            </Button>
            )}
          </div>
          
          {/* Search and Filters */}
          <div className="mt-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by question or test game..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <Select value={testGameFilter} onValueChange={setTestGameFilter} disabled={loadingTestGames}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by test game" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Test Games</SelectItem>
                  {testGames.map((testGame) => (
                    <SelectItem key={testGame.id} value={testGame.id}>
                      {testGame.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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

          {/* Questions Table */}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : filteredQuestions.length === 0 ? (
            <div className="text-center py-12">
              <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                <FileQuestion className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">No questions found</h3>
              <p className="text-muted-foreground mb-6">
                {searchTerm || testGameFilter !== "all" 
                  ? "No questions match your filters. Try different criteria." 
                  : "Create your first question by clicking the button above"}
              </p>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Question
              </Button>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Question</TableHead>
                    <TableHead>Test Game</TableHead>
                    <TableHead>Options</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredQuestions.map((question) => (
                    <TableRow key={question.id}>
                      <TableCell className="font-medium max-w-md">
                        <div className="flex items-start gap-2">
                          <HelpCircle className="h-4 w-4 text-muted-foreground mt-1 flex-shrink-0" />
                          <div className="min-w-0">
                            <div className="line-clamp-2">{question.question}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {question.test_game?.title || "Unknown Test"}
                        </Badge>
                        <div className="text-xs text-muted-foreground mt-1">
                          {question.test_game?.type === "test" ? "Test" : "Game"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-sm">
                            <ListChecks className="h-3 w-3 text-muted-foreground" />
                            <span>{question.options?.length || 0} options</span>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Marks: {question.options?.map(opt => opt.mark).join(", ")}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(question.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {permissionNames.includes("update_test_game") && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditModal(question)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          )}
                          {permissionNames.includes("delete_test_game") && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => openDeleteDialog(question)}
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
          )}
        </CardContent>
      </Card>

      {/* Create Question Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Question</DialogTitle>
            <DialogDescription>
              Add a new question with multiple choice options for a test or game.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="test_game">Test Game *</Label>
                <Select
                  value={createFormData.test_game}
                  onValueChange={(value) =>
                    setCreateFormData({ ...createFormData, test_game: value })
                  }
                  disabled={loadingTestGames}
                >
                  <SelectTrigger id="test_game" name="test_game">
                    <SelectValue placeholder="Select test game" />
                  </SelectTrigger>
                  <SelectContent>
                    {testGames.map((testGame) => (
                      <SelectItem key={testGame.id} value={testGame.id}>
                        {testGame.title} ({testGame.type})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {formErrors.test_game && (
                  <p className="text-sm text-destructive">{formErrors.test_game}</p>
                )}
                {loadingTestGames && (
                  <p className="text-xs text-muted-foreground">
                    Loading test games...
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="question">Question *</Label>
                <Textarea
                  id="question"
                  name="question"
                  placeholder="Enter your question here..."
                  value={createFormData.question}
                  onChange={(e) =>
                    setCreateFormData({ ...createFormData, question: e.target.value })
                  }
                  rows={3}
                />
                {formErrors.question && (
                  <p className="text-sm text-destructive">{formErrors.question}</p>
                )}
              </div>

              {/* Options Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Options *</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addNewOption}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Option
                  </Button>
                </div>
                
                {createFormData.options.map((option, index) => (
                  <Card key={index} className="relative">
                    <CardContent className="pt-6">
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor={`option-text-${index}`}>
                              Option Text {index + 1} *
                            </Label>
                            <Input
                              id={`option-text-${index}`}
                              placeholder="Enter option text"
                              value={option.text}
                              onChange={(e) => handleOptionTextChange(index, e.target.value)}
                            />
                            {formErrors[`option_${index}`] && (
                              <p className="text-sm text-destructive">
                                {formErrors[`option_${index}`]}
                              </p>
                            )}
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor={`option-mark-${index}`}>
                              Mark {index + 1} *
                            </Label>
                            <div className="relative">
                              <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input
                                id={`option-mark-${index}`}
                                type="number"
                                placeholder="0-10"
                                min="0"
                                max="10"
                                value={option.mark}
                                onChange={(e) => handleOptionMarkChange(index, e.target.value)}
                                className="pl-10"
                              />
                            </div>
                            {formErrors[`option_mark_${index}`] && (
                              <p className="text-sm text-destructive">
                                {formErrors[`option_mark_${index}`]}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      {createFormData.options.length > 2 && (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="absolute top-2 right-2"
                          onClick={() => removeOption(index)}
                        >
                          Remove
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))}

                <div className="text-sm text-muted-foreground">
                  <p>Each option must have text and a mark value (0-10). Higher marks indicate stronger positive/negative responses.</p>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowCreateModal(false);
                resetCreateForm();
              }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button onClick={handleCreateQuestion} disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Create Question
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Question Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Question</DialogTitle>
            <DialogDescription>
              Update question for: {selectedQuestion?.test_game?.title || "Selected Test"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit_test_game">Test Game *</Label>
                <Select
                  value={editFormData.test_game || ""}
                  onValueChange={(value) =>
                    setEditFormData({ ...editFormData, test_game: value })
                  }
                  disabled={loadingTestGames}
                >
                  <SelectTrigger id="edit_test_game" name="test_game">
                    <SelectValue placeholder="Select test game" />
                  </SelectTrigger>
                  <SelectContent>
                    {testGames.map((testGame) => (
                      <SelectItem key={testGame.id} value={testGame.id}>
                        {testGame.title} ({testGame.type})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {formErrors.test_game && (
                  <p className="text-sm text-destructive">{formErrors.test_game}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit_question">Question *</Label>
                <Textarea
                  id="edit_question"
                  name="question"
                  placeholder="Enter your question here..."
                  value={editFormData.question || ""}
                  onChange={(e) =>
                    setEditFormData({ ...editFormData, question: e.target.value })
                  }
                  rows={3}
                />
                {formErrors.question && (
                  <p className="text-sm text-destructive">{formErrors.question}</p>
                )}
              </div>

              {/* Options Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Options *</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addNewEditOption}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Option
                  </Button>
                </div>
                
                {(editFormData.options || []).map((option, index) => (
                  <Card key={index} className="relative">
                    <CardContent className="pt-6">
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor={`edit-option-text-${index}`}>
                              Option Text {index + 1} *
                            </Label>
                            <Input
                              id={`edit-option-text-${index}`}
                              placeholder="Enter option text"
                              value={option.text}
                              onChange={(e) => handleEditOptionTextChange(index, e.target.value)}
                            />
                            {formErrors[`option_${index}`] && (
                              <p className="text-sm text-destructive">
                                {formErrors[`option_${index}`]}
                              </p>
                            )}
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor={`edit-option-mark-${index}`}>
                              Mark {index + 1} *
                            </Label>
                            <div className="relative">
                              <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input
                                id={`edit-option-mark-${index}`}
                                type="number"
                                placeholder="0-10"
                                min="0"
                                max="10"
                                value={option.mark}
                                onChange={(e) => handleEditOptionMarkChange(index, e.target.value)}
                                className="pl-10"
                              />
                            </div>
                            {formErrors[`option_mark_${index}`] && (
                              <p className="text-sm text-destructive">
                                {formErrors[`option_mark_${index}`]}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      {(editFormData.options?.length || 0) > 2 && (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="absolute top-2 right-2"
                          onClick={() => removeEditOption(index)}
                        >
                          Remove
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))}

                <div className="text-sm text-muted-foreground">
                  <p>Each option must have text and a mark value (0-10). Higher marks indicate stronger positive/negative responses.</p>
                </div>
              </div>

              {/* Current Question Info */}
              <Card className="bg-muted/50">
                <CardContent className="pt-6">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Current Test Game:</span>
                      <span className="font-medium">{selectedQuestion?.test_game?.title}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Type:</span>
                      <Badge variant={selectedQuestion?.test_game?.type === "test" ? "default" : "secondary"}>
                        {selectedQuestion?.test_game?.type === "test" ? "Test" : "Game"}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Total Options:</span>
                      <span>{selectedQuestion?.options?.length || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Created:</span>
                      <span>{selectedQuestion ? formatDate(selectedQuestion.createdAt) : "N/A"}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowEditModal(false);
                resetEditForm();
              }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button onClick={handleUpdateQuestion} disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Update Question
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Question</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this question?
              <br />
              <span className="font-medium mt-2 block">
                "{selectedQuestion?.question}"
              </span>
              <span className="text-destructive mt-2 block">
                This action cannot be undone. The question will be permanently removed.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteQuestion}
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