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
  Edit,
  Trash2,
  Check,
  X,
  Search,
  Smile,
} from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";
import { ScrollArea } from "@/components/ui/scroll-area";

const BASE_URL =
  API_BASE_URL;

// Interfaces
interface UserMood {
  id: string;
  title: string;
  slug: string;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
}

interface UserMoodsApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: UserMood[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface SingleUserMoodApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: UserMood;
}

// Popular face emojis for quick selection
const POPULAR_EMOJIS = [
  "😀",
  "😃",
  "😄",
  "😁",
  "😆",
  "😅",
  "😂",
  "🤣",
  "🥲",
  "🥹",
  "😊",
  "😇",
  "🙂",
  "🙃",
  "😉",
  "😌",
  "😍",
  "🥰",
  "😘",
  "😗",
  "😙",
  "😚",
  "😋",
  "😛",
  "😝",
  "😜",
  "🤪",
  "🤨",
  "🧐",
  "🤓",
  "😎",
  "🥸",
  "🤩",
  "🥳",
  "😏",
  "😒",
  "😞",
  "😔",
  "😟",
  "😕",
  "🙁",
  "☹️",
  "😣",
  "😖",
  "😫",
  "😩",
  "🥺",
  "😢",
  "😭",
  "😤",
  "😠",
  "😡",
  "🤬",
  "🤯",
  "😳",
  "🥵",
  "🥶",
  "😱",
  "😨",
  "😰",
  "😥",
  "😓",
  "🤗",
  "🤔",
  "🤭",
  "🤫",
  "🤥",
  "😶",
  "😐",
  "😑",
  "😬",
  "🙄",
  "😯",
  "😦",
  "😧",
  "😮",
  "😲",
  "🥱",
  "😴",
  "🤤",
  "😪",
  "😵",
  "🤐",
  "🥴",
  "🤢",
  "🤮",
  "🤧",
  "😷",
  "🤒",
  "🤕",
  "🤑",
  "🤠",
  "😈",
  "👿",
  "👹",
  "👺",
  "🤡",
  "💩",
  "👻",
  "💀",
  "☠️",
  "👽",
  "👾",
  "🤖",
  "🎃",
  "😺",
  "😸",
  "😹",
  "😻",
  "😼",
  "😽",
  "🙀",
  "😿",
  "😾",
  "👋",
  "🤚",
  "🖐️",
  "✋",
  "🖖",
  "👌",
  "🤌",
  "🤏",
  "✌️",
  "🤞",
  "🤟",
  "🤘",
  "🤙",
  "👈",
  "👉",
  "👆",
  "👇",
  "🖕",
  "👍",
  "👎",
  "✊",
  "👊",
  "🤛",
  "🤜",
  "👏",
  "🙌",
  "👐",
  "🤲",
  "🤝",
  "🙏",
  "✍️",
  "💅",
  "🤳",
  "💪",
  "🦾",
  "🦿",
  "🦵",
  "🦶",
  "👂",
  "🦻",
  "👃",
  "🧠",
  "🦷",
  "🦴",
  "👀",
  "👁️",
  "👅",
  "👄",
  "💋",
  "🩸",
];

// Emoji categories
const EMOJI_CATEGORIES = [
  { name: "Smileys & People", emojis: POPULAR_EMOJIS.slice(0, 50) },
  { name: "Gestures", emojis: POPULAR_EMOJIS.slice(50, 80) },
  { name: "Body Parts", emojis: POPULAR_EMOJIS.slice(80, 104) },
];

export default function UserMoodsPage() {
  const { auth, getPermissionNames } = useAuth();

  const permissionNames = getPermissionNames();
  const { loading: authLoading } = useAuthGuard();

  const [moods, setMoods] = useState<UserMood[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const [selectedMood, setSelectedMood] = useState<UserMood | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    is_active: true,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  // Fetch all user moods
  const fetchMoods = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      const response = await fetch(`${BASE_URL}/user-moods`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch moods: ${response.status}`);
      }

      const result: UserMoodsApiResponse = await response.json();

      if (result.success) {
        setMoods(result.data);
      } else {
        throw new Error(result.message || "Failed to fetch moods");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    if (!authLoading) {
      fetchMoods();
    }
  }, [authLoading, fetchMoods]);

  // Validate form
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.title.trim()) {
      errors.title = "Title is required";
    } else if (!hasEmoji(formData.title)) {
      errors.title = "Title must include at least one emoji";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Check if string has emoji
  const hasEmoji = (text: string): boolean => {
    const emojiRegex = /(\p{Emoji_Presentation}|\p{Emoji}\uFE0F)/gu;
    return emojiRegex.test(text);
  };

  // Extract emoji from title
  const extractEmoji = (title: string): string => {
    const emojiRegex = /(\p{Emoji_Presentation}|\p{Emoji}\uFE0F)/gu;
    const matches = title.match(emojiRegex);
    return matches ? matches[0] : "";
  };

  // Extract text from title (without emoji)
  const extractText = (title: string): string => {
    const emojiRegex = /(\p{Emoji_Presentation}|\p{Emoji}\uFE0F)/gu;
    return title.replace(emojiRegex, "").trim();
  };

  // Handle create mood
  const handleCreateMood = async () => {
    if (!validateForm()) return;

    try {
      setIsSubmitting(true);
      setError("");

      const requestData = {
        title: formData.title.trim(),
        is_active: formData.is_active,
      };

      const response = await fetch(`${BASE_URL}/user-moods`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create mood");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Mood created successfully!");
        setShowCreateModal(false);
        resetForm();
        fetchMoods();
      } else {
        throw new Error(result.message || "Failed to create mood");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create mood");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle update mood
  const handleUpdateMood = async () => {
    if (!selectedMood || !validateForm()) return;

    try {
      setIsSubmitting(true);
      setError("");

      const requestData = {
        title: formData.title.trim(),
      };

      const response = await fetch(
        `${BASE_URL}/user-moods/${selectedMood.id}`,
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
        throw new Error(errorData.message || "Failed to update mood");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Mood updated successfully!");
        setShowEditModal(false);
        resetForm();
        fetchMoods();
      } else {
        throw new Error(result.message || "Failed to update mood");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update mood");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle delete mood
  const handleDeleteMood = async () => {
    if (!selectedMood) return;

    try {
      setIsSubmitting(true);
      setError("");

      const response = await fetch(
        `${BASE_URL}/user-moods/${selectedMood.id}`,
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
        throw new Error(errorData.message || "Failed to delete mood");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Mood deleted successfully!");
        setShowDeleteDialog(false);

        // Remove from state
        setMoods((prev) => prev.filter((mood) => mood.id !== selectedMood.id));
        setSelectedMood(null);
      } else {
        throw new Error(result.message || "Failed to delete mood");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete mood");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      title: "",
      is_active: true,
    });
    setFormErrors({});
    setSelectedMood(null);
    setShowEmojiPicker(false);
  };

  // Open edit modal
  const openEditModal = (mood: UserMood) => {
    setSelectedMood(mood);
    setFormData({
      title: mood.title,
      is_active: mood.is_active,
    });
    setFormErrors({});
    setShowEditModal(true);
  };

  // Open delete dialog
  const openDeleteDialog = (mood: UserMood) => {
    setSelectedMood(mood);
    setShowDeleteDialog(true);
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Handle emoji selection
  const handleEmojiSelect = (emoji: string) => {
    const currentText = extractText(formData.title);
    setFormData({ ...formData, title: `${emoji} ${currentText}`.trim() });
  };

  // Handle text input change
  const handleTextChange = (text: string) => {
    const currentEmoji = extractEmoji(formData.title);
    setFormData({ ...formData, title: `${currentEmoji} ${text}`.trim() });
  };

  // Get mood icon
  const getMoodIcon = (title: string) => {
    const emoji = extractEmoji(title);
    if (emoji) return emoji;

    // Fallback icons based on mood text
    const text = title.toLowerCase();
    if (text.includes("happy")) return "😊";
    if (text.includes("sad")) return "😢";
    if (text.includes("angry")) return "😠";
    if (text.includes("love")) return "❤️";
    if (text.includes("funny")) return "😂";
    return "😐";
  };

  // Filter moods by search term
  const filteredMoods = moods.filter(
    (mood) =>
      mood.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      mood.slug.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
              <CardTitle>User Moods</CardTitle>
              <CardDescription>
                Manage user mood options with emojis. Showing{" "}
                {filteredMoods.length} moods.
              </CardDescription>
            </div>
            {permissionNames.includes("create_user_mood") && (
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Mood
              </Button>
            )}
          </div>

          {/* Search Bar */}
          <div className="mt-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search moods by title or slug..."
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

          {/* Moods Table */}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : filteredMoods.length === 0 ? (
            <div className="text-center py-12">
              <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                <Smile className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">No moods found</h3>
              <p className="text-muted-foreground mb-6">
                {searchTerm
                  ? "No moods match your search. Try a different term."
                  : "Create your first mood by clicking the button above"}
              </p>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Mood
              </Button>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">Emoji</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Slug</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMoods.map((mood) => (
                    <TableRow key={mood.id}>
                      <TableCell>
                        <div className="text-2xl">
                          {getMoodIcon(mood.title)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{mood.title}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono">
                          {mood.slug}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          {mood.is_active ? (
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
                        {formatDate(mood.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {permissionNames.includes("update_user_mood") && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openEditModal(mood)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          )}
                          {permissionNames.includes("delete_user_mood") && (
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => openDeleteDialog(mood)}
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

      {/* Create Mood Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Mood</DialogTitle>
            <DialogDescription>
              Add a new mood with an emoji and description.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Mood Title *</Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <div className="flex items-center border rounded-md overflow-hidden">
                      <Button
                        type="button"
                        variant="outline"
                        className="border-r rounded-r-none h-10 px-3"
                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                      >
                        <span className="text-xl">
                          {extractEmoji(formData.title) || "😀"}
                        </span>
                      </Button>
                      <Input
                        id="title"
                        name="title"
                        placeholder="e.g., Happy, Sad, Excited"
                        value={extractText(formData.title)}
                        onChange={(e) => handleTextChange(e.target.value)}
                        className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
                      />
                    </div>
                  </div>
                </div>
                {formErrors.title && (
                  <p className="text-sm text-destructive">{formErrors.title}</p>
                )}
              </div>

              {/* Emoji Picker */}
              {showEmojiPicker && (
                <div className="space-y-2">
                  <Label>Select Emoji</Label>
                  <Card className="border">
                    <CardContent className="p-0">
                      <ScrollArea className="h-64">
                        <div className="p-3">
                          {EMOJI_CATEGORIES.map((category) => (
                            <div key={category.name} className="mb-4">
                              <h4 className="text-sm font-semibold mb-2 text-muted-foreground">
                                {category.name}
                              </h4>
                              <div className="grid grid-cols-8 gap-1">
                                {category.emojis.map((emoji, index) => (
                                  <Button
                                    key={`${category.name}-${index}`}
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-10 w-10 p-0 text-xl hover:bg-accent"
                                    onClick={() => {
                                      handleEmojiSelect(emoji);
                                      setShowEmojiPicker(false);
                                    }}
                                  >
                                    {emoji}
                                  </Button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center space-x-2">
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

              {/* Preview */}
              <div className="space-y-2">
                <Label>Preview</Label>
                <Card className="border-dashed">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="text-3xl">
                        {extractEmoji(formData.title) || "😀"}
                      </div>
                      <div>
                        <div className="font-medium">
                          {formData.title || "Mood Title"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Slug:{" "}
                          {formData.title
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, "-")
                            .replace(/(^-|-$)/g, "")}
                        </div>
                      </div>
                      <div className="ml-auto">
                        {formData.is_active ? (
                          <Badge variant="default">Active</Badge>
                        ) : (
                          <Badge variant="outline">Inactive</Badge>
                        )}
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
                resetForm();
              }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button onClick={handleCreateMood} disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Create Mood
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Mood Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Mood</DialogTitle>
            <DialogDescription>
              Update mood details for: {selectedMood?.title}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-title">Mood Title *</Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <div className="flex items-center border rounded-md overflow-hidden">
                      <Button
                        type="button"
                        variant="outline"
                        className="border-r rounded-r-none h-10 px-3"
                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                      >
                        <span className="text-xl">
                          {extractEmoji(formData.title) || "😀"}
                        </span>
                      </Button>
                      <Input
                        id="edit-title"
                        name="title"
                        placeholder="e.g., Happy, Sad, Excited"
                        value={extractText(formData.title)}
                        onChange={(e) => handleTextChange(e.target.value)}
                        className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
                      />
                    </div>
                  </div>
                </div>
                {formErrors.title && (
                  <p className="text-sm text-destructive">{formErrors.title}</p>
                )}
              </div>

              {/* Emoji Picker */}
              {showEmojiPicker && (
                <div className="space-y-2">
                  <Label>Select Emoji</Label>
                  <Card className="border">
                    <CardContent className="p-0">
                      <ScrollArea className="h-64">
                        <div className="p-3">
                          {EMOJI_CATEGORIES.map((category) => (
                            <div key={category.name} className="mb-4">
                              <h4 className="text-sm font-semibold mb-2 text-muted-foreground">
                                {category.name}
                              </h4>
                              <div className="grid grid-cols-8 gap-1">
                                {category.emojis.map((emoji, index) => (
                                  <Button
                                    key={`${category.name}-${index}`}
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-10 w-10 p-0 text-xl hover:bg-accent"
                                    onClick={() => {
                                      handleEmojiSelect(emoji);
                                      setShowEmojiPicker(false);
                                    }}
                                  >
                                    {emoji}
                                  </Button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Current Mood Info */}
              <Card className="bg-muted/50">
                <CardContent className="pt-6">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Current:
                      </span>
                      <span className="font-medium">{selectedMood?.title}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Slug:
                      </span>
                      <Badge variant="outline" className="font-mono">
                        {selectedMood?.slug}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Status:
                      </span>
                      {selectedMood?.is_active ? (
                        <Badge variant="default">Active</Badge>
                      ) : (
                        <Badge variant="outline">Inactive</Badge>
                      )}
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
                resetForm();
              }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button onClick={handleUpdateMood} disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Update Mood
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Mood</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the mood "
              <span className="font-medium">{selectedMood?.title}</span>"?
              <br />
              <span className="text-destructive mt-2 block">
                This action cannot be undone. The mood will be permanently
                removed.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteMood}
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
