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
import { Switch } from "@/components/ui/switch";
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
  Check,
  X,
  Search,
  Gamepad2,
  ClipboardCheck,
  Puzzle,
  Brain,
} from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";

const BASE_URL =
  API_BASE_URL;

// Interfaces
interface Category {
  id: string;
  title: string;
  thumbnail: string | null;
  description: string | null;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
}

interface TestGame {
  id: string;
  title: string;
  type: "test" | "game";
  description: string;
  thumbnail: string | null;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
  category?: string; // Category ID
  categoryDetails?: Category;
}

interface CategoriesApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: Category[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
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

interface SingleTestGameApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: TestGame;
}

interface CreateTestGameData {
  title: string;
  category: string;
  type: "test" | "game";
  description: string;
  is_active: boolean;
}

interface UpdateTestGameData {
  title?: string;
  category?: string;
  type?: "test" | "game";
  description?: string;
}

export default function TestGamesPage() {
  const { auth, getPermissionNames } = useAuth();

  const permissionNames = getPermissionNames();

  const { loading: authLoading } = useAuthGuard();

  const [testGames, setTestGames] = useState<TestGame[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const [selectedTestGame, setSelectedTestGame] = useState<TestGame | null>(
    null
  );
  const [createFormData, setCreateFormData] = useState<CreateTestGameData>({
    title: "",
    category: "",
    type: "test",
    description: "",
    is_active: true,
  });
  const [editFormData, setEditFormData] = useState<UpdateTestGameData>({
    title: "",
    category: "",
    type: "test",
    description: "",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  // Fetch test games
  const fetchTestGames = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      const response = await fetch(`${BASE_URL}/test-games`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch test games: ${response.status}`);
      }

      const result: TestGamesApiResponse = await response.json();

      if (result.success) {
        setTestGames(result.data);
      } else {
        throw new Error(result.message || "Failed to fetch test games");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken]);

  // Fetch categories
  const fetchCategories = useCallback(async () => {
    try {
      setLoadingCategories(true);
      const accessToken = auth.accessToken;

      if (!accessToken) return;

      const response = await fetch(`${BASE_URL}/categories`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const result: CategoriesApiResponse = await response.json();
        if (result.success) {
          setCategories(result.data);
        }
      }
    } catch (err) {
      console.error("Failed to fetch categories:", err);
    } finally {
      setLoadingCategories(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    if (!authLoading) {
      fetchTestGames();
      fetchCategories();
    }
  }, [authLoading, fetchTestGames, fetchCategories]);

  // Validate create form
  const validateCreateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!createFormData.title.trim()) {
      errors.title = "Title is required";
    }

    if (!createFormData.category) {
      errors.category = "Category is required";
    }

    if (!createFormData.description.trim()) {
      errors.description = "Description is required";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Validate edit form
  const validateEditForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!editFormData.title?.trim()) {
      errors.title = "Title is required";
    }

    if (!editFormData.category) {
      errors.category = "Category is required";
    }

    if (!editFormData.description?.trim()) {
      errors.description = "Description is required";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle create test game
  const handleCreateTestGame = async () => {
    if (!validateCreateForm()) return;

    try {
      setIsSubmitting(true);
      setError("");

      const requestData = {
        title: createFormData.title.trim(),
        category: createFormData.category,
        type: createFormData.type,
        description: createFormData.description.trim(),
        is_active: createFormData.is_active,
      };

      const response = await fetch(`${BASE_URL}/test-games`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create test game");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Test game created successfully!");
        setShowCreateModal(false);
        resetCreateForm();
        fetchTestGames();
      } else {
        throw new Error(result.message || "Failed to create test game");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create test game"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle update test game
  const handleUpdateTestGame = async () => {
    if (!selectedTestGame || !validateEditForm()) return;

    try {
      setIsSubmitting(true);
      setError("");

      const requestData = {
        title: editFormData.title?.trim(),
        category: editFormData.category,
        type: editFormData.type,
        description: editFormData.description?.trim(),
      };

      const response = await fetch(
        `${BASE_URL}/test-games/${selectedTestGame.id}`,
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
        throw new Error(errorData.message || "Failed to update test game");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Test game updated successfully!");
        setShowEditModal(false);
        resetEditForm();
        fetchTestGames();
      } else {
        throw new Error(result.message || "Failed to update test game");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update test game"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle delete test game
  const handleDeleteTestGame = async () => {
    if (!selectedTestGame) return;

    try {
      setIsSubmitting(true);
      setError("");

      const response = await fetch(
        `${BASE_URL}/test-games/${selectedTestGame.id}`,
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
        throw new Error(errorData.message || "Failed to delete test game");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Test game deleted successfully!");
        setShowDeleteDialog(false);

        // Remove from state
        setTestGames((prev) =>
          prev.filter((game) => game.id !== selectedTestGame.id)
        );
        setSelectedTestGame(null);
      } else {
        throw new Error(result.message || "Failed to delete test game");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete test game"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle toggle active status
  const handleToggleActive = async (testGame: TestGame) => {
    try {
      setError("");

      const requestData = {
        is_active: !testGame.is_active,
      };

      const response = await fetch(
        `${BASE_URL}/test-games/${testGame.id}/status`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${auth.accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestData),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update status");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess(
          `Test game ${
            !testGame.is_active ? "activated" : "deactivated"
          } successfully!`
        );

        // Update local state
        setTestGames((prev) =>
          prev.map((game) =>
            game.id === testGame.id
              ? {
                  ...game,
                  is_active: !testGame.is_active,
                  updatedAt: new Date().toISOString(),
                }
              : game
          )
        );
      } else {
        throw new Error(result.message || "Failed to update status");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  // Reset create form
  const resetCreateForm = () => {
    setCreateFormData({
      title: "",
      category: "",
      type: "test",
      description: "",
      is_active: true,
    });
    setFormErrors({});
  };

  // Reset edit form
  const resetEditForm = () => {
    setEditFormData({
      title: "",
      category: "",
      type: "test",
      description: "",
    });
    setFormErrors({});
    setSelectedTestGame(null);
  };

  // Open edit modal
  const openEditModal = (testGame: TestGame) => {
    setSelectedTestGame(testGame);
    setEditFormData({
      title: testGame.title,
      category: testGame.category || "",
      type: testGame.type,
      description: testGame.description,
    });
    setFormErrors({});
    setShowEditModal(true);
  };

  // Open delete dialog
  const openDeleteDialog = (testGame: TestGame) => {
    setSelectedTestGame(testGame);
    setShowDeleteDialog(true);
  };

  // Format date - SAFE VERSION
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

  // Get type icon
  const getTypeIcon = (type: string) => {
    switch (type) {
      case "test":
        return <ClipboardCheck className="h-4 w-4" />;
      case "game":
        return <Gamepad2 className="h-4 w-4" />;
      default:
        return <Puzzle className="h-4 w-4" />;
    }
  };

  // Get category title by ID - SAFE VERSION
  const getCategoryTitle = (categoryId: string) => {
    if (!categoryId) return "Uncategorized";
    const category = categories.find((c) => c.id === categoryId);
    return category ? category.title : "Unknown Category";
  };

  // Filter test games
  const filteredTestGames = testGames.filter((game) => {
    const matchesSearch =
      !searchTerm ||
      (game.title &&
        game.title.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (game.description &&
        game.description.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesType = typeFilter === "all" || game.type === typeFilter;

    const matchesCategory =
      categoryFilter === "all" ||
      (game.category && game.category === categoryFilter);

    return matchesSearch && matchesType && matchesCategory;
  });

  // Get filtered categories (Test and Games categories)
  const getFilteredCategories = () => {
    return categories.filter(
      (category) =>
        category.title &&
        (category.title.toLowerCase() === "test" ||
          category.title.toLowerCase() === "games")
    );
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
              <CardTitle>Test & Games</CardTitle>
              <CardDescription>
                Manage psychological tests and games. Showing{" "}
                {filteredTestGames.length} of {testGames.length} items.
              </CardDescription>
            </div>
            {permissionNames.includes("create_test_game") && (
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Test/Game
              </Button>
            )}
          </div>

          {/* Search and Filters */}
          <div className="mt-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by title or description..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="test">
                    <div className="flex items-center gap-2">
                      <ClipboardCheck className="h-4 w-4" />
                      Tests
                    </div>
                  </SelectItem>
                  <SelectItem value="game">
                    <div className="flex items-center gap-2">
                      <Gamepad2 className="h-4 w-4" />
                      Games
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={categoryFilter}
                onValueChange={setCategoryFilter}
                disabled={loadingCategories}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {getFilteredCategories().map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.title || "Unnamed Category"}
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

          {/* Test Games Table */}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : filteredTestGames.length === 0 ? (
            <div className="text-center py-12">
              <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                <Brain className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">No test games found</h3>
              <p className="text-muted-foreground mb-6">
                {searchTerm || typeFilter !== "all" || categoryFilter !== "all"
                  ? "No items match your filters. Try different criteria."
                  : "Create your first test or game by clicking the button above"}
              </p>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Test/Game
              </Button>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Description</TableHead>

                    {permissionNames.includes("update_test_game") && (
                      <TableHead>Status</TableHead>
                    )}
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTestGames.map((testGame) => (
                    <TableRow key={testGame.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          {getTypeIcon(testGame.type)}
                          {testGame.title || "Untitled"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            testGame.type === "test" ? "default" : "secondary"
                          }
                        >
                          <div className="flex items-center gap-1">
                            {getTypeIcon(testGame.type)}
                            {testGame.type
                              ? testGame.type.charAt(0).toUpperCase() +
                                testGame.type.slice(1)
                              : "Unknown"}
                          </div>
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-xs">
                        <div className="text-sm text-muted-foreground line-clamp-2">
                          {testGame.description || "No description"}
                        </div>
                      </TableCell>
                      {permissionNames.includes("update_test_game") && (
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={testGame.is_active}
                            onCheckedChange={() => handleToggleActive(testGame)}
                            disabled={isSubmitting}
                          />
                          <div className="flex items-center">
                            {testGame.is_active ? (
                              <>
                                <Check className="h-4 w-4 text-green-600 mr-2" />
                                <span className="text-sm">Active</span>
                              </>
                            ) : (
                              <>
                                <X className="h-4 w-4 text-destructive mr-2" />
                                <span className="text-sm">Inactive</span>
                              </>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      )}
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(testGame.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {permissionNames.includes("update_test_game") && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openEditModal(testGame)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          )}
                          {permissionNames.includes("delete_test_game") && (
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => openDeleteDialog(testGame)}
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

      {/* Create Test Game Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create New Test/Game</DialogTitle>
            <DialogDescription>
              Add a new psychological test or game for users.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  name="title"
                  placeholder="e.g., Postmetrum Depression Test, Stress Test"
                  value={createFormData.title}
                  onChange={(e) =>
                    setCreateFormData({
                      ...createFormData,
                      title: e.target.value,
                    })
                  }
                />
                {formErrors.title && (
                  <p className="text-sm text-destructive">{formErrors.title}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category">Category *</Label>
                  <Select
                    value={createFormData.category}
                    onValueChange={(value) =>
                      setCreateFormData({ ...createFormData, category: value })
                    }
                    disabled={loadingCategories}
                  >
                    <SelectTrigger id="category" name="category">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {getFilteredCategories().map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.title || "Unnamed Category"}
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
                  <Label htmlFor="type">Type *</Label>
                  <Select
                    value={createFormData.type}
                    onValueChange={(value: "test" | "game") =>
                      setCreateFormData({ ...createFormData, type: value })
                    }
                  >
                    <SelectTrigger id="type" name="type">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="test">
                        <div className="flex items-center gap-2">
                          <ClipboardCheck className="h-4 w-4" />
                          Test
                        </div>
                      </SelectItem>
                      <SelectItem value="game">
                        <div className="flex items-center gap-2">
                          <Gamepad2 className="h-4 w-4" />
                          Game
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  name="description"
                  placeholder="Describe what this test/game measures or provides..."
                  value={createFormData.description}
                  onChange={(e) =>
                    setCreateFormData({
                      ...createFormData,
                      description: e.target.value,
                    })
                  }
                  rows={4}
                />
                {formErrors.description && (
                  <p className="text-sm text-destructive">
                    {formErrors.description}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="is_active"
                    name="is_active"
                    checked={createFormData.is_active}
                    onCheckedChange={(checked) =>
                      setCreateFormData({
                        ...createFormData,
                        is_active: checked,
                      })
                    }
                  />
                  <Label htmlFor="is_active" className="cursor-pointer">
                    Active
                  </Label>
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
                          {getTypeIcon(createFormData.type)}
                          <h4 className="font-semibold">
                            {createFormData.title || "Test/Game Title"}
                          </h4>
                        </div>
                        <Badge
                          variant={
                            createFormData.type === "test"
                              ? "default"
                              : "secondary"
                          }
                        >
                          {createFormData.type.charAt(0).toUpperCase() +
                            createFormData.type.slice(1)}
                        </Badge>
                      </div>

                      <div className="text-sm">
                        <span className="font-medium">Category: </span>
                        <span className="text-muted-foreground">
                          {createFormData.category
                            ? getFilteredCategories().find(
                                (c) => c.id === createFormData.category
                              )?.title || "Unknown"
                            : "Not selected"}
                        </span>
                      </div>

                      <div className="text-sm text-muted-foreground">
                        {createFormData.description ||
                          "Description will appear here..."}
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {createFormData.is_active ? (
                            <>
                              <Check className="h-4 w-4 text-green-600" />
                              <span className="text-sm text-green-600">
                                Active
                              </span>
                            </>
                          ) : (
                            <>
                              <X className="h-4 w-4 text-destructive" />
                              <span className="text-sm text-destructive">
                                Inactive
                              </span>
                            </>
                          )}
                        </div>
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
            <Button onClick={handleCreateTestGame} disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Create Test/Game
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Test Game Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Test/Game</DialogTitle>
            <DialogDescription>
              Update details for:{" "}
              {selectedTestGame?.title || "Selected Test/Game"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-title">Title *</Label>
                <Input
                  id="edit-title"
                  name="title"
                  placeholder="e.g., Postmetrum Depression Test"
                  value={editFormData.title || ""}
                  onChange={(e) =>
                    setEditFormData({ ...editFormData, title: e.target.value })
                  }
                />
                {formErrors.title && (
                  <p className="text-sm text-destructive">{formErrors.title}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-category">Category *</Label>
                  <Select
                    value={editFormData.category || ""}
                    onValueChange={(value) =>
                      setEditFormData({ ...editFormData, category: value })
                    }
                    disabled={loadingCategories}
                  >
                    <SelectTrigger id="edit-category" name="category">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {getFilteredCategories().map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.title || "Unnamed Category"}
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
                  <Label htmlFor="edit-type">Type *</Label>
                  <Select
                    value={editFormData.type || "test"}
                    onValueChange={(value: "test" | "game") =>
                      setEditFormData({ ...editFormData, type: value })
                    }
                  >
                    <SelectTrigger id="edit-type" name="type">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="test">
                        <div className="flex items-center gap-2">
                          <ClipboardCheck className="h-4 w-4" />
                          Test
                        </div>
                      </SelectItem>
                      <SelectItem value="game">
                        <div className="flex items-center gap-2">
                          <Gamepad2 className="h-4 w-4" />
                          Game
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-description">Description *</Label>
                <Textarea
                  id="edit-description"
                  name="description"
                  placeholder="Describe what this test/game measures or provides..."
                  value={editFormData.description || ""}
                  onChange={(e) =>
                    setEditFormData({
                      ...editFormData,
                      description: e.target.value,
                    })
                  }
                  rows={4}
                />
                {formErrors.description && (
                  <p className="text-sm text-destructive">
                    {formErrors.description}
                  </p>
                )}
              </div>

              {/* Current Test Game Info */}
              <Card className="bg-muted/50">
                <CardContent className="pt-6">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Current Status:
                      </span>
                      <div className="flex items-center gap-2">
                        {selectedTestGame?.is_active ? (
                          <>
                            <Check className="h-4 w-4 text-green-600" />
                            <Badge variant="default">Active</Badge>
                          </>
                        ) : (
                          <>
                            <X className="h-4 w-4 text-destructive" />
                            <Badge variant="outline">Inactive</Badge>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Category:
                      </span>
                      <span className="font-medium">
                        {getCategoryTitle(selectedTestGame?.category || "")}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Type:
                      </span>
                      <Badge
                        variant={
                          selectedTestGame?.type === "test"
                            ? "default"
                            : "secondary"
                        }
                      >
                        {selectedTestGame?.type
                          ? selectedTestGame.type.charAt(0).toUpperCase() +
                            selectedTestGame.type.slice(1)
                          : "Unknown"}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Created:
                      </span>
                      <span>
                        {selectedTestGame
                          ? formatDate(selectedTestGame.createdAt)
                          : "N/A"}
                      </span>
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
            <Button onClick={handleUpdateTestGame} disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Update Test/Game
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Test/Game</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "
              <span className="font-medium">
                {selectedTestGame?.title || "this item"}
              </span>
              "?
              <br />
              <span className="text-destructive mt-2 block">
                This action cannot be undone. All associated data will be
                permanently removed.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteTestGame}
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
