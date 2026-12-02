"use client"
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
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
import { Loader2, MoreHorizontal, Plus } from "lucide-react";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";
import { useAuth } from "@/contexts/authContext";

const BASE_URL = API_BASE_URL;

interface CounsellingType {
  id: string;
  slug: string;
  title: string;
  description: string;
  thumbnail: string;
  duration: number;
  price_min: number;
  price_max: number;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
  creator: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
  };
}

interface CounsellingTypeFormData {
  title: string;
  description: string;
  thumbnail: string;
  duration: number;
  price_min: number;
  price_max: number;
  is_active: boolean;
}

interface ApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  meta: {
    total: number;
    page: number;
    limit: number;
  };
  data: CounsellingType[];
}

export default function CounsellingTypesPage() {
  const { auth, getPermissionNames } = useAuth();

const permissionNames = getPermissionNames();

  const { loading: authLoading } = useAuthGuard();
  
  const [counsellingTypes, setCounsellingTypes] = useState<CounsellingType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedType, setSelectedType] = useState<CounsellingType | null>(null);
  const [formData, setFormData] = useState<CounsellingTypeFormData>({
    title: "",
    description: "",
    thumbnail: "",
    duration: 60,
    price_min: 0,
    price_max: 0,
    is_active: true,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchCounsellingTypes = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      const response = await fetch(`${BASE_URL}/counselling-types`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch counselling types: ${response.status}`);
      }

      const result: ApiResponse = await response.json();
      
      if (result.success) {
        setCounsellingTypes(result.data);
      } else {
        throw new Error(result.message || "Failed to fetch counselling types");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    if (!authLoading) {
      fetchCounsellingTypes();
    }
  }, [authLoading, fetchCounsellingTypes]);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.title.trim()) {
      errors.title = "Title is required";
    }

    if (!formData.description.trim()) {
      errors.description = "Description is required";
    }

    if (formData.duration <= 0) {
      errors.duration = "Duration must be greater than 0";
    }

    if (formData.price_min < 0) {
      errors.price_min = "Minimum price cannot be negative";
    }

    if (formData.price_max < 0) {
      errors.price_max = "Maximum price cannot be negative";
    }

    if (formData.price_max < formData.price_min) {
      errors.price_max = "Maximum price must be greater than or equal to minimum price";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreate = async () => {
    if (!validateForm()) return;

    try {
      setIsSubmitting(true);
      const accessToken = auth.accessToken;

      const response = await fetch(`${BASE_URL}/counselling-types/`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create counselling type");
      }

      await fetchCounsellingTypes();
      setShowCreateModal(false);
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create counselling type");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (!selectedType || !validateForm()) return;

    try {
      setIsSubmitting(true);
      const accessToken = auth.accessToken;

      const response = await fetch(`${BASE_URL}/counselling-types/${selectedType.id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update counselling type");
      }

      await fetchCounsellingTypes();
      setShowEditModal(false);
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update counselling type");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedType) return;

    try {
      setIsSubmitting(true);
      const accessToken = auth.accessToken;

      const response = await fetch(`${BASE_URL}/counselling-types/${selectedType.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete counselling type");
      }

      await fetchCounsellingTypes();
      setShowDeleteDialog(false);
      setSelectedType(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete counselling type");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      thumbnail: "",
      duration: 60,
      price_min: 0,
      price_max: 0,
      is_active: true,
    });
    setFormErrors({});
  };

  const openEditModal = (type: CounsellingType) => {
    setSelectedType(type);
    setFormData({
      title: type.title,
      description: type.description,
      thumbnail: type.thumbnail,
      duration: type.duration,
      price_min: type.price_min,
      price_max: type.price_max,
      is_active: type.is_active,
    });
    setShowEditModal(true);
  };

  const openDeleteDialog = (type: CounsellingType) => {
    setSelectedType(type);
    setShowDeleteDialog(true);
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
              <CardTitle>Counselling Types</CardTitle>
              <CardDescription>
                Manage different types of counselling services
              </CardDescription>
            </div>
{permissionNames.includes("create_counselling_type") && (
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Create New
            </Button>
)}
          </div>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-4 p-3 bg-destructive/10 text-destructive rounded-md">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Duration (min)</TableHead>
                  <TableHead>Price Range</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {counsellingTypes.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      No counselling types found. Create your first one!
                    </TableCell>
                  </TableRow>
                ) : (
                  counsellingTypes.map((type) => (
                    <TableRow key={type.id}>
                      <TableCell className="font-medium">{type.title}</TableCell>
                      <TableCell className="text-muted-foreground">{type.slug}</TableCell>
                      <TableCell className="max-w-xs truncate">
                        {type.description}
                      </TableCell>
                      <TableCell>{type.duration}</TableCell>
                      <TableCell>
                        ৳{type.price_min} - ৳{type.price_max}
                      </TableCell>
                      <TableCell>
                        <Badge variant={type.is_active ? "default" : "secondary"}>
                          {type.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {new Date(type.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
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
                            {permissionNames.includes("update_counselling_type") && (
                            <DropdownMenuItem onClick={() => openEditModal(type)}>
                              Edit
                            </DropdownMenuItem>
                            )}
                            {permissionNames.includes("delete_counselling_type") && (
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => openDeleteDialog(type)}
                            >
                              Delete
                            </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create New Counselling Type</DialogTitle>
            <DialogDescription>
              Add a new counselling service type. Fill in the details below.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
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
                <Label htmlFor="duration">Duration (minutes) *</Label>
                <Input
                  id="duration"
                  type="number"
                  value={formData.duration}
                  onChange={(e) =>
                    setFormData({ ...formData, duration: parseInt(e.target.value) || 0 })
                  }
                />
                {formErrors.duration && (
                  <p className="text-sm text-destructive">{formErrors.duration}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                rows={3}
              />
              {formErrors.description && (
                <p className="text-sm text-destructive">{formErrors.description}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price_min">Minimum Price (৳) *</Label>
                <Input
                  id="price_min"
                  type="number"
                  value={formData.price_min}
                  onChange={(e) =>
                    setFormData({ ...formData, price_min: parseInt(e.target.value) || 0 })
                  }
                />
                {formErrors.price_min && (
                  <p className="text-sm text-destructive">{formErrors.price_min}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="price_max">Maximum Price (৳) *</Label>
                <Input
                  id="price_max"
                  type="number"
                  value={formData.price_max}
                  onChange={(e) =>
                    setFormData({ ...formData, price_max: parseInt(e.target.value) || 0 })
                  }
                />
                {formErrors.price_max && (
                  <p className="text-sm text-destructive">{formErrors.price_max}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="thumbnail">Thumbnail URL (Optional)</Label>
              <Input
                id="thumbnail"
                value={formData.thumbnail}
                onChange={(e) =>
                  setFormData({ ...formData, thumbnail: e.target.value })
                }
                placeholder="https://example.com/image.jpg"
              />
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, is_active: checked })
                }
              />
              <Label htmlFor="is_active">Active</Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowCreateModal(false);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Counselling Type</DialogTitle>
            <DialogDescription>
              Update the counselling service type details.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-title">Title *</Label>
                <Input
                  id="edit-title"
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
                <Label htmlFor="edit-duration">Duration (minutes) *</Label>
                <Input
                  id="edit-duration"
                  type="number"
                  value={formData.duration}
                  onChange={(e) =>
                    setFormData({ ...formData, duration: parseInt(e.target.value) || 0 })
                  }
                />
                {formErrors.duration && (
                  <p className="text-sm text-destructive">{formErrors.duration}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-description">Description *</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                rows={3}
              />
              {formErrors.description && (
                <p className="text-sm text-destructive">{formErrors.description}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-price_min">Minimum Price (৳) *</Label>
                <Input
                  id="edit-price_min"
                  type="number"
                  value={formData.price_min}
                  onChange={(e) =>
                    setFormData({ ...formData, price_min: parseInt(e.target.value) || 0 })
                  }
                />
                {formErrors.price_min && (
                  <p className="text-sm text-destructive">{formErrors.price_min}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-price_max">Maximum Price (৳) *</Label>
                <Input
                  id="edit-price_max"
                  type="number"
                  value={formData.price_max}
                  onChange={(e) =>
                    setFormData({ ...formData, price_max: parseInt(e.target.value) || 0 })
                  }
                />
                {formErrors.price_max && (
                  <p className="text-sm text-destructive">{formErrors.price_max}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-thumbnail">Thumbnail URL (Optional)</Label>
              <Input
                id="edit-thumbnail"
                value={formData.thumbnail}
                onChange={(e) =>
                  setFormData({ ...formData, thumbnail: e.target.value })
                }
                placeholder="https://example.com/image.jpg"
              />
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="edit-is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, is_active: checked })
                }
              />
              <Label htmlFor="edit-is_active">Active</Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowEditModal(false);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleEdit} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              counselling type &quot;{selectedType?.title}&quot; and remove all associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}