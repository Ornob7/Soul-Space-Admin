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
  BarChart3,
  Target,
  MessageSquare,
  Hash,
  Filter,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";
import Link from "next/link";

const BASE_URL =
  API_BASE_URL;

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

interface TestGameResult {
  id: string;
  min_mark: number;
  max_mark: number;
  result_text: string;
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

interface TestGameResultsApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: TestGameResult[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface SingleTestGameResultApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: TestGameResult;
}

interface CreateResultData {
  test_game: string;
  min_mark: number;
  max_mark: number;
  result_text: string;
}

interface UpdateResultData {
  min_mark?: number;
  max_mark?: number;
  result_text?: string;
}

export default function TestGameResultsPage() {
  const { auth, getPermissionNames } = useAuth();

  const permissionNames = getPermissionNames();

  const { loading: authLoading } = useAuthGuard();

  const [results, setResults] = useState<TestGameResult[]>([]);
  const [testGames, setTestGames] = useState<TestGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingTestGames, setLoadingTestGames] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const [selectedResult, setSelectedResult] = useState<TestGameResult | null>(
    null
  );
  const [createFormData, setCreateFormData] = useState<CreateResultData>({
    test_game: "",
    min_mark: 0,
    max_mark: 10,
    result_text: "",
  });
  const [editFormData, setEditFormData] = useState<UpdateResultData>({
    min_mark: 0,
    max_mark: 10,
    result_text: "",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [testGameFilter, setTestGameFilter] = useState<string>("all");

  // Fetch test game results
  const fetchResults = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      const response = await fetch(`${BASE_URL}/test-game-results`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch results: ${response.status}`);
      }

      const result: TestGameResultsApiResponse = await response.json();

      if (result.success) {
        setResults(result.data);
      } else {
        throw new Error(result.message || "Failed to fetch results");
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
      fetchResults();
      fetchTestGames();
    }
  }, [authLoading, fetchResults, fetchTestGames]);

  // Validate create form
  const validateCreateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!createFormData.test_game) {
      errors.test_game = "Test Game is required";
    }

    if (createFormData.min_mark < 0) {
      errors.min_mark = "Minimum mark must be 0 or greater";
    }

    if (createFormData.max_mark < 0) {
      errors.max_mark = "Maximum mark must be 0 or greater";
    }

    if (createFormData.min_mark > createFormData.max_mark) {
      errors.range = "Minimum mark must be less than or equal to maximum mark";
    }

    if (!createFormData.result_text.trim()) {
      errors.result_text = "Result text is required";
    }

    // Check for overlapping ranges for the same test game
    const overlappingResult = results.find(
      (result) =>
        result.test_game.id === createFormData.test_game &&
        ((createFormData.min_mark >= result.min_mark &&
          createFormData.min_mark <= result.max_mark) ||
          (createFormData.max_mark >= result.min_mark &&
            createFormData.max_mark <= result.max_mark) ||
          (createFormData.min_mark <= result.min_mark &&
            createFormData.max_mark >= result.max_mark))
    );

    if (overlappingResult) {
      errors.range = `This range overlaps with existing result (${overlappingResult.min_mark}-${overlappingResult.max_mark}) for the same test`;
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Validate edit form
  const validateEditForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (editFormData.min_mark !== undefined && editFormData.min_mark < 0) {
      errors.min_mark = "Minimum mark must be 0 or greater";
    }

    if (editFormData.max_mark !== undefined && editFormData.max_mark < 0) {
      errors.max_mark = "Maximum mark must be 0 or greater";
    }

    if (
      editFormData.min_mark !== undefined &&
      editFormData.max_mark !== undefined &&
      editFormData.min_mark > editFormData.max_mark
    ) {
      errors.range = "Minimum mark must be less than or equal to maximum mark";
    }

    if (
      editFormData.result_text !== undefined &&
      !editFormData.result_text.trim()
    ) {
      errors.result_text = "Result text is required";
    }

    // Check for overlapping ranges (excluding current result)
    if (
      selectedResult &&
      editFormData.min_mark !== undefined &&
      editFormData.max_mark !== undefined
    ) {
      const overlappingResult = results.find(
        (result) =>
          result.id !== selectedResult.id &&
          result.test_game.id === selectedResult.test_game.id &&
          ((editFormData.min_mark! >= result.min_mark &&
            editFormData.min_mark! <= result.max_mark) ||
            (editFormData.max_mark! >= result.min_mark &&
              editFormData.max_mark! <= result.max_mark) ||
            (editFormData.min_mark! <= result.min_mark &&
              editFormData.max_mark! >= result.max_mark))
      );

      if (overlappingResult) {
        errors.range = `This range overlaps with existing result (${overlappingResult.min_mark}-${overlappingResult.max_mark}) for the same test`;
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle create result
  const handleCreateResult = async () => {
    if (!validateCreateForm()) return;

    try {
      setIsSubmitting(true);
      setError("");

      const requestData = {
        test_game: createFormData.test_game,
        min_mark: Number(createFormData.min_mark),
        max_mark: Number(createFormData.max_mark),
        result_text: createFormData.result_text.trim(),
      };

      const response = await fetch(`${BASE_URL}/test-game-results`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create result");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Test result created successfully!");
        setShowCreateModal(false);
        resetCreateForm();
        fetchResults();
      } else {
        throw new Error(result.message || "Failed to create result");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create result");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle update result
  const handleUpdateResult = async () => {
    if (!selectedResult || !validateEditForm()) return;

    try {
      setIsSubmitting(true);
      setError("");

      const requestData: Record<string, any> = {};

      if (editFormData.min_mark !== undefined) {
        requestData.min_mark = Number(editFormData.min_mark);
      }

      if (editFormData.max_mark !== undefined) {
        requestData.max_mark = Number(editFormData.max_mark);
      }

      if (editFormData.result_text !== undefined) {
        requestData.result_text = editFormData.result_text.trim();
      }

      const response = await fetch(
        `${BASE_URL}/test-game-results/${selectedResult.id}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${auth.accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestData),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update result");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Test result updated successfully!");
        setShowEditModal(false);
        resetEditForm();
        fetchResults();
      } else {
        throw new Error(result.message || "Failed to update result");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update result");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle delete result
  const handleDeleteResult = async () => {
    if (!selectedResult) return;

    try {
      setIsSubmitting(true);
      setError("");

      const response = await fetch(
        `${BASE_URL}/test-game-results/${selectedResult.id}`,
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
        throw new Error(errorData.message || "Failed to delete result");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Test result deleted successfully!");
        setShowDeleteDialog(false);

        // Remove from state
        setResults((prev) =>
          prev.filter((result) => result.id !== selectedResult.id)
        );
        setSelectedResult(null);
      } else {
        throw new Error(result.message || "Failed to delete result");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete result");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset create form
  const resetCreateForm = () => {
    setCreateFormData({
      test_game: "",
      min_mark: 0,
      max_mark: 10,
      result_text: "",
    });
    setFormErrors({});
  };

  // Reset edit form
  const resetEditForm = () => {
    setEditFormData({
      min_mark: 0,
      max_mark: 10,
      result_text: "",
    });
    setFormErrors({});
    setSelectedResult(null);
  };

  // Open edit modal
  const openEditModal = (result: TestGameResult) => {
    setSelectedResult(result);
    setEditFormData({
      min_mark: result.min_mark,
      max_mark: result.max_mark,
      result_text: result.result_text,
    });
    setFormErrors({});
    setShowEditModal(true);
  };

  // Open delete dialog
  const openDeleteDialog = (result: TestGameResult) => {
    setSelectedResult(result);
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

  // Calculate range percentage for visualization
  const getRangePercentage = (
    min: number,
    max: number,
    totalMax: number = 10
  ) => {
    const percentage = ((max - min) / totalMax) * 100;
    return Math.min(100, Math.max(0, percentage));
  };

  // Get range label based on marks
  const getRangeLabel = (min: number, max: number) => {
    const range = max - min;
    if (range === 0) {
      return `Score ${min}`;
    }
    return `${min}-${max}`;
  };

  // Get severity color based on marks
  const getSeverityColor = (min: number, max: number) => {
    const average = (min + max) / 2;
    const totalMax = 10;

    if (average <= totalMax * 0.2) return "bg-green-100 text-green-800";
    if (average <= totalMax * 0.4) return "bg-blue-100 text-blue-800";
    if (average <= totalMax * 0.6) return "bg-yellow-100 text-yellow-800";
    if (average <= totalMax * 0.8) return "bg-orange-100 text-orange-800";
    return "bg-red-100 text-red-800";
  };

  // Filter results
  const filteredResults = results.filter((result) => {
    const matchesSearch =
      !searchTerm ||
      (result.result_text &&
        result.result_text.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (result.test_game?.title &&
        result.test_game.title
          .toLowerCase()
          .includes(searchTerm.toLowerCase()));

    const matchesTestGame =
      testGameFilter === "all" ||
      (result.test_game?.id && result.test_game.id === testGameFilter);

    return matchesSearch && matchesTestGame;
  });

  // Clear success message after 5 seconds
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        setSuccess("");
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [success]);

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
              <CardTitle>Test Game Results</CardTitle>
              <CardDescription>
                Manage test results with score ranges and personalized feedback.
                Showing {filteredResults.length} of {results.length} results.
              </CardDescription>
            </div>
            
{permissionNames.includes("create_test_game") && (
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Create Result
            </Button>
            )}
          </div>

          {/* Search and Filters */}
          <div className="mt-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by result text or test game..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Select
                value={testGameFilter}
                onValueChange={setTestGameFilter}
                disabled={loadingTestGames}
              >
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

          {/* Results Table */}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : filteredResults.length === 0 ? (
            <div className="text-center py-12">
              <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                <BarChart3 className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">No results found</h3>
              <p className="text-muted-foreground mb-6">
                {searchTerm || testGameFilter !== "all"
                  ? "No results match your filters. Try different criteria."
                  : "Create your first test result by clicking the button above"}
              </p>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Result
              </Button>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Test Game</TableHead>
                    <TableHead>Score Range</TableHead>
                    <TableHead>Result Text</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredResults.map((result) => (
                    <TableRow key={result.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">
                            {result.test_game?.title || "Unknown Test"}
                          </Badge>
                          <div className="text-xs text-muted-foreground">
                            {result.test_game?.type === "test"
                              ? "Test"
                              : "Game"}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Target className="h-4 w-4 text-muted-foreground" />
                            <Badge
                              className={getSeverityColor(
                                result.min_mark,
                                result.max_mark
                              )}
                            >
                              {getRangeLabel(result.min_mark, result.max_mark)}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-full bg-muted rounded-full h-2">
                              <div
                                className={`h-full rounded-full ${
                                  getSeverityColor(
                                    result.min_mark,
                                    result.max_mark
                                  ).split(" ")[0]
                                }`}
                                style={{
                                  width: `${getRangePercentage(
                                    result.min_mark,
                                    result.max_mark
                                  )}%`,
                                  backgroundColor: getSeverityColor(
                                    result.min_mark,
                                    result.max_mark
                                  )
                                    .split(" ")[0]
                                    .split("bg-")[1],
                                }}
                              />
                            </div>
                            <span className="text-xs text-muted-foreground whitespace-nowrap">
                              {result.min_mark} - {result.max_mark}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-md">
                        <div className="space-y-1">
                          <div className="flex items-start gap-2">
                            <MessageSquare className="h-4 w-4 text-muted-foreground mt-1 flex-shrink-0" />
                            <div className="min-w-0">
                              <div className="text-sm line-clamp-2">
                                {result.result_text}
                              </div>
                              <div className="text-xs text-muted-foreground mt-1">
                                {result.result_text.length > 100
                                  ? `${result.result_text.length} characters`
                                  : ""}
                              </div>
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(result.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {permissionNames.includes("update_test_game") && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditModal(result)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
)}
                          {permissionNames.includes("delete_test_game") && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => openDeleteDialog(result)}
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

      {/* Create Result Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Test Result</DialogTitle>
            <DialogDescription>
              Add a new result range with personalized feedback for a test game.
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
                  <p className="text-sm text-destructive">
                    {formErrors.test_game}
                  </p>
                )}
                {loadingTestGames && (
                  <p className="text-xs text-muted-foreground">
                    Loading test games...
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="min_mark">Minimum Mark *</Label>
                  <div className="relative">
                    <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="min_mark"
                      name="min_mark"
                      type="number"
                      placeholder="0"
                      min="0"
                      max="100"
                      value={createFormData.min_mark}
                      onChange={(e) =>
                        setCreateFormData({
                          ...createFormData,
                          min_mark: parseInt(e.target.value) || 0,
                        })
                      }
                      className="pl-10"
                    />
                  </div>
                  {formErrors.min_mark && (
                    <p className="text-sm text-destructive">
                      {formErrors.min_mark}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="max_mark">Maximum Mark *</Label>
                  <div className="relative">
                    <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="max_mark"
                      name="max_mark"
                      type="number"
                      placeholder="10"
                      min="0"
                      max="100"
                      value={createFormData.max_mark}
                      onChange={(e) =>
                        setCreateFormData({
                          ...createFormData,
                          max_mark: parseInt(e.target.value) || 10,
                        })
                      }
                      className="pl-10"
                    />
                  </div>
                  {formErrors.max_mark && (
                    <p className="text-sm text-destructive">
                      {formErrors.max_mark}
                    </p>
                  )}
                </div>
              </div>

              {formErrors.range && (
                <div className="p-2 bg-destructive/10 text-destructive text-sm rounded-md">
                  {formErrors.range}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="result_text">Result Text *</Label>
                <Textarea
                  id="result_text"
                  name="result_text"
                  placeholder="Enter personalized result feedback with emojis..."
                  value={createFormData.result_text}
                  onChange={(e) =>
                    setCreateFormData({
                      ...createFormData,
                      result_text: e.target.value,
                    })
                  }
                  rows={6}
                  className="font-sans"
                />
                {formErrors.result_text && (
                  <p className="text-sm text-destructive">
                    {formErrors.result_text}
                  </p>
                )}
                <div className="text-xs text-muted-foreground">
                  <p>
                    Tip: You can use emojis (⚡🌊🌞🌿🏝🧘‍♂💫) and Bangla text
                    for personalized feedback.
                  </p>
                  <p>Character count: {createFormData.result_text.length}</p>
                </div>
              </div>

              {/* Preview */}
              <div className="space-y-2">
                <Label>Preview</Label>
                <Card className="border-dashed">
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <BarChart3 className="h-5 w-5 text-muted-foreground" />
                          <h4 className="font-semibold">
                            {createFormData.test_game
                              ? testGames.find(
                                  (tg) => tg.id === createFormData.test_game
                                )?.title || "Test Game"
                              : "Test Game"}
                          </h4>
                        </div>
                        <Badge
                          className={getSeverityColor(
                            createFormData.min_mark,
                            createFormData.max_mark
                          )}
                        >
                          Score Range:{" "}
                          {getRangeLabel(
                            createFormData.min_mark,
                            createFormData.max_mark
                          )}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="w-full bg-muted rounded-full h-2">
                          <div
                            className={`h-full rounded-full ${
                              getSeverityColor(
                                createFormData.min_mark,
                                createFormData.max_mark
                              ).split(" ")[0]
                            }`}
                            style={{
                              width: `${getRangePercentage(
                                createFormData.min_mark,
                                createFormData.max_mark
                              )}%`,
                              backgroundColor: getSeverityColor(
                                createFormData.min_mark,
                                createFormData.max_mark
                              )
                                .split(" ")[0]
                                .split("bg-")[1],
                            }}
                          />
                        </div>
                        <span className="text-sm whitespace-nowrap">
                          {createFormData.min_mark} - {createFormData.max_mark}
                        </span>
                      </div>

                      <div className="text-sm mt-4 p-3 bg-muted/30 rounded-md">
                        {createFormData.result_text ||
                          "Result feedback will appear here..."}
                      </div>
                    </div>
                  </CardContent>
                </Card>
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
            <Button onClick={handleCreateResult} disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Create Result
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Result Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Test Result</DialogTitle>
            <DialogDescription>
              Update result for:{" "}
              {selectedResult?.test_game?.title || "Selected Test"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit_min_mark">Minimum Mark *</Label>
                  <div className="relative">
                    <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="edit_min_mark"
                      name="min_mark"
                      type="number"
                      placeholder="0"
                      min="0"
                      max="100"
                      value={editFormData.min_mark || 0}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          min_mark: parseInt(e.target.value) || 0,
                        })
                      }
                      className="pl-10"
                    />
                  </div>
                  {formErrors.min_mark && (
                    <p className="text-sm text-destructive">
                      {formErrors.min_mark}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit_max_mark">Maximum Mark *</Label>
                  <div className="relative">
                    <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="edit_max_mark"
                      name="max_mark"
                      type="number"
                      placeholder="10"
                      min="0"
                      max="100"
                      value={editFormData.max_mark || 10}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          max_mark: parseInt(e.target.value) || 10,
                        })
                      }
                      className="pl-10"
                    />
                  </div>
                  {formErrors.max_mark && (
                    <p className="text-sm text-destructive">
                      {formErrors.max_mark}
                    </p>
                  )}
                </div>
              </div>

              {formErrors.range && (
                <div className="p-2 bg-destructive/10 text-destructive text-sm rounded-md">
                  {formErrors.range}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="edit_result_text">Result Text *</Label>
                <Textarea
                  id="edit_result_text"
                  name="result_text"
                  placeholder="Enter personalized result feedback..."
                  value={editFormData.result_text || ""}
                  onChange={(e) =>
                    setEditFormData({
                      ...editFormData,
                      result_text: e.target.value,
                    })
                  }
                  rows={6}
                  className="font-sans"
                />
                {formErrors.result_text && (
                  <p className="text-sm text-destructive">
                    {formErrors.result_text}
                  </p>
                )}
                <div className="text-xs text-muted-foreground">
                  <p>
                    Character count: {(editFormData.result_text || "").length}
                  </p>
                </div>
              </div>

              {/* Current Result Info */}
              <Card className="bg-muted/50">
                <CardContent className="pt-6">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Test Game:
                      </span>
                      <span className="font-medium">
                        {selectedResult?.test_game?.title}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Current Range:
                      </span>
                      <Badge
                        className={
                          selectedResult
                            ? getSeverityColor(
                                selectedResult.min_mark,
                                selectedResult.max_mark
                              )
                            : ""
                        }
                      >
                        {selectedResult
                          ? getRangeLabel(
                              selectedResult.min_mark,
                              selectedResult.max_mark
                            )
                          : "N/A"}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Type:
                      </span>
                      <Badge
                        variant={
                          selectedResult?.test_game?.type === "test"
                            ? "default"
                            : "secondary"
                        }
                      >
                        {selectedResult?.test_game?.type === "test"
                          ? "Test"
                          : "Game"}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Created:
                      </span>
                      <span>
                        {selectedResult
                          ? formatDate(selectedResult.createdAt)
                          : "N/A"}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Preview */}
              <div className="space-y-2">
                <Label>Preview</Label>
                <Card className="border-dashed">
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-5 w-5 text-muted-foreground" />
                          <h4 className="font-semibold">Updated Result</h4>
                        </div>
                        <Badge
                          className={getSeverityColor(
                            editFormData.min_mark || 0,
                            editFormData.max_mark || 10
                          )}
                        >
                          Score Range:{" "}
                          {getRangeLabel(
                            editFormData.min_mark || 0,
                            editFormData.max_mark || 10
                          )}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="w-full bg-muted rounded-full h-2">
                          <div
                            className={`h-full rounded-full ${
                              getSeverityColor(
                                editFormData.min_mark || 0,
                                editFormData.max_mark || 10
                              ).split(" ")[0]
                            }`}
                            style={{
                              width: `${getRangePercentage(
                                editFormData.min_mark || 0,
                                editFormData.max_mark || 10
                              )}%`,
                            }}
                          />
                        </div>
                        <span className="text-sm whitespace-nowrap">
                          {editFormData.min_mark || 0} -{" "}
                          {editFormData.max_mark || 10}
                        </span>
                      </div>

                      <div className="text-sm mt-4 p-3 bg-muted/30 rounded-md">
                        {editFormData.result_text ||
                          "Updated result text will appear here..."}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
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
            <Button onClick={handleUpdateResult} disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Update Result
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                This action cannot be undone. This will permanently delete the
                test result:
                <div className="mt-2 p-3 bg-muted/30 rounded-md">
                  <div className="font-semibold">
                    {selectedResult?.test_game?.title || "Unknown Test"}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge
                      className={
                        selectedResult
                          ? getSeverityColor(
                              selectedResult.min_mark,
                              selectedResult.max_mark
                            )
                          : ""
                      }
                    >
                      {selectedResult
                        ? getRangeLabel(
                            selectedResult.min_mark,
                            selectedResult.max_mark
                          )
                        : "N/A"}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      Created:{" "}
                      {selectedResult
                        ? formatDate(selectedResult.createdAt)
                        : "N/A"}
                    </span>
                  </div>
                  <div className="text-sm mt-2 line-clamp-3">
                    {selectedResult?.result_text}
                  </div>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteResult}
              disabled={isSubmitting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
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
