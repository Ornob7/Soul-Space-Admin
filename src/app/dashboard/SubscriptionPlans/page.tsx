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
import {
  Loader2,
  Plus,
  Edit,
  Trash2,
  Check,
  X,
  DollarSign,
  Calendar,
  Users,
  Zap,
  Eye,
  EyeOff,
  Bold,
  Italic,
  List,
  ListOrdered,
  Link
} from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";
import dynamic from 'next/dynamic';

// Dynamically import MDEditor to avoid SSR issues
const MDEditor = dynamic(
  () => import('@uiw/react-md-editor').then((mod) => mod.default),
  { ssr: false }
);

const BASE_URL = API_BASE_URL;

// Interfaces
interface SubscriptionPlan {
  id: string;
  title: string;
  description: string;
  price: number;
  duration_in_days: number;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
}

interface SubscriptionPlanApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: SubscriptionPlan | SubscriptionPlan[];
  meta?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface CreatePlanData {
  title: string;
  description: string;
  price: number;
  duration_in_days: number;
}

interface UpdatePlanData {
  price: number;
}

// Custom toolbar for markdown editor
const customToolbar = {
  h1: "Heading 1",
  h2: "Heading 2",
  h3: "Heading 3",
  bold: "Bold",
  italic: "Italic",
  strikethrough: "Strikethrough",
  link: "Link",
  quote: "Quote",
  code: "Code block",
  unorderedList: "Bulleted list",
  orderedList: "Numbered list",
  checkedList: "Checklist",
};

export default function SubscriptionPlansPage() {
  const {
    auth,
    getPermissionNames
  } = useAuth();

  const permissionNames = getPermissionNames();
  const { loading: authLoading } = useAuthGuard();

  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [createFormData, setCreateFormData] = useState<CreatePlanData>({
    title: "",
    description: "",
    price: 0,
    duration_in_days: 30,
  });
  const [editFormData, setEditFormData] = useState<UpdatePlanData>({
    price: 0,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  // Fetch all subscription plans
  const fetchPlans = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      const response = await fetch(`${BASE_URL}/subscription-plans`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch plans: ${response.status}`);
      }

      const result: SubscriptionPlanApiResponse = await response.json();

      if (result.success) {
        setPlans(Array.isArray(result.data) ? result.data : [result.data]);
      } else {
        throw new Error(result.message || "Failed to fetch plans");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    if (!authLoading) {
      fetchPlans();
    }
  }, [authLoading, fetchPlans]);

  // Validate create form
  const validateCreateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!createFormData.title.trim()) {
      errors.title = "Title is required";
    }

    if (!createFormData.description.trim()) {
      errors.description = "Description is required";
    }

    if (createFormData.price <= 0) {
      errors.price = "Price must be greater than 0";
    }

    if (createFormData.duration_in_days <= 0) {
      errors.duration_in_days = "Duration must be greater than 0";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Validate edit form
  const validateEditForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (editFormData.price <= 0) {
      errors.price = "Price must be greater than 0";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle create plan
  const handleCreatePlan = async () => {
    if (!validateCreateForm()) return;

    try {
      setIsSubmitting(true);
      setError("");

      const requestData = {
        title: createFormData.title,
        description: createFormData.description,
        price: Number(createFormData.price),
        duration_in_days: Number(createFormData.duration_in_days),
      };

      const response = await fetch(`${BASE_URL}/subscription-plans`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create plan");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Subscription plan created successfully!");
        setShowCreateModal(false);
        resetCreateForm();
        fetchPlans();
      } else {
        throw new Error(result.message || "Failed to create plan");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create plan");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle update plan (price only)
  const handleUpdatePlan = async () => {
    if (!selectedPlan || !validateEditForm()) return;

    try {
      setIsSubmitting(true);
      setError("");

      const requestData = {
        price: Number(editFormData.price),
      };

      const response = await fetch(`${BASE_URL}/subscription-plans/${selectedPlan.id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update plan");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Plan price updated successfully!");
        setShowEditModal(false);
        resetEditForm();
        fetchPlans();
      } else {
        throw new Error(result.message || "Failed to update plan");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update plan");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle delete plan
  const handleDeletePlan = async () => {
    if (!selectedPlan) return;

    try {
      setIsSubmitting(true);
      setError("");

      const response = await fetch(`${BASE_URL}/subscription-plans/${selectedPlan.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete plan");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Plan deleted successfully!");
        setShowDeleteDialog(false);

        // Remove from state
        setPlans((prev) => prev.filter((plan) => plan.id !== selectedPlan.id));
        setSelectedPlan(null);
      } else {
        throw new Error(result.message || "Failed to delete plan");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete plan");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset create form
  const resetCreateForm = () => {
    setCreateFormData({
      title: "",
      description: "",
      price: 0,
      duration_in_days: 30,
    });
    setFormErrors({});
    setPreviewMode(false);
  };

  // Reset edit form
  const resetEditForm = () => {
    setEditFormData({
      price: 0,
    });
    setFormErrors({});
    setSelectedPlan(null);
  };

  // Open edit modal
  const openEditModal = (plan: SubscriptionPlan) => {
    setSelectedPlan(plan);
    setEditFormData({
      price: plan.price,
    });
    setFormErrors({});
    setShowEditModal(true);
  };

  // Open delete dialog
  const openDeleteDialog = (plan: SubscriptionPlan) => {
    setSelectedPlan(plan);
    setShowDeleteDialog(true);
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Get duration label
  const getDurationLabel = (days: number) => {
    if (days === 30) return "Monthly";
    if (days === 365) return "Yearly";
    if (days === 7) return "Weekly";
    if (days === 1) return "Daily";
    return `${days} days`;
  };

  // Get plan icon based on title
  const getPlanIcon = (title: string) => {
    const titleLower = title.toLowerCase();
    if (titleLower.includes('basic')) return <Users className="h-5 w-5" />;
    if (titleLower.includes('pro')) return <Zap className="h-5 w-5" />;
    if (titleLower.includes('enterprise')) return <Users className="h-5 w-5" />;
    return <Users className="h-5 w-5" />;
  };

  // Convert markdown to HTML for preview
  const markdownToHtml = (markdown: string) => {
    if (!markdown) return "";
    
    // Simple markdown to HTML conversion for preview
    let html = markdown
      .replace(/^### (.*$)/gim, '<h3>$1</h3>')
      .replace(/^## (.*$)/gim, '<h2>$1</h2>')
      .replace(/^# (.*$)/gim, '<h1>$1</h1>')
      .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
      .replace(/\*(.*)\*/gim, '<em>$1</em>')
      .replace(/^\> (.*$)/gim, '<blockquote>$1</blockquote>')
      .replace(/\`\`\`([\s\S]*?)\`\`\`/gim, '<pre><code>$1</code></pre>')
      .replace(/\`(.*?)\`/gim, '<code>$1</code>');
    
    // Handle lists
    const lines = html.split('\n');
    let inList = false;
    let listHtml = '';
    
    for (const line of lines) {
      if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
        if (!inList) {
          listHtml += '<ul>';
          inList = true;
        }
        listHtml += `<li>${line.replace(/^[-*] /, '')}</li>`;
      } else if (line.trim().match(/^\d+\. /)) {
        if (!inList) {
          listHtml += '<ol>';
          inList = true;
        }
        listHtml += `<li>${line.replace(/^\d+\. /, '')}</li>`;
      } else {
        if (inList) {
          listHtml += inList ? '</ul>' : '</ol>';
          inList = false;
        }
        listHtml += line + '\n';
      }
    }
    
    if (inList) {
      listHtml += inList ? '</ul>' : '</ol>';
    }
    
    return listHtml || html;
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
              <CardTitle>Subscription Plans</CardTitle>
              <CardDescription>
                Manage subscription plans for your platform. Create, edit, or delete plans.
              </CardDescription>
            </div>
            {permissionNames.includes("create_subscription") && (
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Create Plan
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

          {/* Plans Table */}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : plans.length === 0 ? (
            <div className="text-center py-12">
              <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                <Users className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">No subscription plans found</h3>
              <p className="text-muted-foreground mb-6">
                Create your first subscription plan by clicking the button above
              </p>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Plan
              </Button>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Plan</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {plans.map((plan) => (
                    <TableRow key={plan.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                            {getPlanIcon(plan.title)}
                          </div>
                          <div>
                            <div className="font-medium">{plan.title}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-md">
                        <div 
                          className="text-sm text-muted-foreground line-clamp-2 [&>ul]:list-disc [&>ul]:pl-5 [&>ul]:my-1 [&>ul>li]:my-1 [&>li>strong]:font-semibold"
                          dangerouslySetInnerHTML={{ __html: plan.description }}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <DollarSign className="h-4 w-4 text-green-600" />
                          <span className="font-bold text-lg">{formatCurrency(plan.price)}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="flex items-center gap-2">
                          <Calendar className="h-3 w-3" />
                          {getDurationLabel(plan.duration_in_days)}
                        </Badge>
                        <div className="text-xs text-muted-foreground mt-1">
                          {plan.duration_in_days} days
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          {plan.is_active ? (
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
                        {formatDate(plan.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {permissionNames.includes("update_subscription") && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditModal(plan)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          )}
                          {permissionNames.includes("delete_subscription") && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => openDeleteDialog(plan)}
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

      {/* Create Plan Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Subscription Plan</DialogTitle>
            <DialogDescription>
              Create a new subscription plan with markdown formatting for description.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  name="title"
                  placeholder="e.g., Enterprise Plan, Pro Plan, Basic Plan"
                  value={createFormData.title}
                  onChange={(e) =>
                    setCreateFormData({ ...createFormData, title: e.target.value })
                  }
                />
                {formErrors.title && (
                  <p className="text-sm text-destructive">{formErrors.title}</p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="description">Description *</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewMode(!previewMode)}
                  >
                    {previewMode ? (
                      <>
                        <EyeOff className="h-4 w-4 mr-2" />
                        Edit Mode
                      </>
                    ) : (
                      <>
                        <Eye className="h-4 w-4 mr-2" />
                        Preview
                      </>
                    )}
                  </Button>
                </div>
                
                {!previewMode ? (
                  <div className="border rounded-md overflow-hidden">
                    <MDEditor
                      value={createFormData.description}
                      onChange={(value) => setCreateFormData({ ...createFormData, description: value || "" })}
                      height={200}
                      preview="edit"
                      visibleDragbar={false}
                    />
                  </div>
                ) : (
                  <div className="border rounded-md p-4 min-h-[200px] bg-white">
                    <div 
                      className="prose prose-sm max-w-none [&>ul]:list-disc [&>ul]:pl-5 [&>ul]:my-2 [&>ul>li]:my-1 [&>li>strong]:font-semibold"
                      dangerouslySetInnerHTML={{ __html: markdownToHtml(createFormData.description) }}
                    />
                    {!createFormData.description && (
                      <p className="text-muted-foreground italic">Description preview will appear here...</p>
                    )}
                  </div>
                )}
                
                {formErrors.description && (
                  <p className="text-sm text-destructive">{formErrors.description}</p>
                )}
                
                <div className="text-xs text-muted-foreground mt-2">
                  <div className="flex flex-wrap gap-3 mb-2">
                    <span className="flex items-center gap-1">
                      <Bold className="h-3 w-3" /> <code>**bold**</code>
                    </span>
                    <span className="flex items-center gap-1">
                      <Italic className="h-3 w-3" /> <code>*italic*</code>
                    </span>
                    <span className="flex items-center gap-1">
                      <List className="h-3 w-3" /> <code>- list item</code>
                    </span>
                    <span className="flex items-center gap-1">
                      <ListOrdered className="h-3 w-3" /> <code>1. ordered</code>
                    </span>
                    <span className="flex items-center gap-1">
                      <Link className="h-3 w-3" /> <code>[link](url)</code>
                    </span>
                  </div>
                  <p>Example markdown format:</p>
                  <pre className="bg-muted p-2 rounded text-xs mt-1 overflow-x-auto">
{`# Enterprise Plan Features

## Core Features
- **Unlimited projects**: Manage unlimited number of projects
- **200 GB storage**: Large storage space for all files
- **Priority support**: 24/7 dedicated support team

## Advanced Features
1. **Custom workflows**: Tailored to your needs
2. **Advanced analytics**: Deep insights and reporting
3. **API access**: Full API integration capabilities`}
                  </pre>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="price">Price (USD) *</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="price"
                      name="price"
                      type="number"
                      placeholder="0.00"
                      min="0"
                      step="0.01"
                      value={createFormData.price}
                      onChange={(e) =>
                        setCreateFormData({ ...createFormData, price: parseFloat(e.target.value) || 0 })
                      }
                      className="pl-10"
                    />
                  </div>
                  {formErrors.price && (
                    <p className="text-sm text-destructive">{formErrors.price}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="duration">Duration (days) *</Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="duration"
                      name="duration"
                      type="number"
                      placeholder="30"
                      min="1"
                      value={createFormData.duration_in_days}
                      onChange={(e) =>
                        setCreateFormData({ ...createFormData, duration_in_days: parseInt(e.target.value) || 30 })
                      }
                      className="pl-10"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setCreateFormData({ ...createFormData, duration_in_days: 30 })}
                    >
                      Monthly (30)
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setCreateFormData({ ...createFormData, duration_in_days: 365 })}
                    >
                      Yearly (365)
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setCreateFormData({ ...createFormData, duration_in_days: 7 })}
                    >
                      Weekly (7)
                    </Button>
                  </div>
                  {formErrors.duration_in_days && (
                    <p className="text-sm text-destructive">{formErrors.duration_in_days}</p>
                  )}
                </div>
              </div>

              {/* Preview Section */}
              <div className="space-y-2">
                <Label>Plan Preview</Label>
                <Card className="border-dashed">
                  <CardHeader>
                    <CardTitle className="text-lg">{createFormData.title || "Plan Title"}</CardTitle>
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-5 w-5 text-green-600" />
                      <span className="text-2xl font-bold">{formatCurrency(createFormData.price || 0)}</span>
                      <Badge variant="outline" className="ml-2">
                        {getDurationLabel(createFormData.duration_in_days || 30)}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div 
                      className="prose prose-sm max-w-none [&>ul]:list-disc [&>ul]:pl-5 [&>ul]:my-2 [&>ul>li]:my-1 [&>li>strong]:font-semibold [&>h1]:text-xl [&>h2]:text-lg [&>h3]:text-base [&>h1]:font-bold [&>h2]:font-semibold [&>h3]:font-semibold"
                      dangerouslySetInnerHTML={{ 
                        __html: markdownToHtml(createFormData.description) || "<p class='text-muted-foreground italic'>Plan description will appear here...</p>" 
                      }}
                    />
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
            <Button onClick={handleCreatePlan} disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Create Plan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Plan Modal (Price Only) */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Update Plan Price</DialogTitle>
            <DialogDescription>
              Update the price for: <span className="font-medium">{selectedPlan?.title}</span>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-price">New Price (USD) *</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="edit-price"
                    name="price"
                    type="number"
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                    value={editFormData.price}
                    onChange={(e) =>
                      setEditFormData({ price: parseFloat(e.target.value) || 0 })
                    }
                    className="pl-10"
                  />
                </div>
                {formErrors.price && (
                  <p className="text-sm text-destructive">{formErrors.price}</p>
                )}
                <div className="text-sm text-muted-foreground">
                  Current price: <span className="font-medium">{formatCurrency(selectedPlan?.price || 0)}</span>
                </div>
              </div>

              {/* Plan Info Summary */}
              <Card className="bg-muted/50">
                <CardContent className="pt-6">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Plan:</span>
                      <span className="font-medium">{selectedPlan?.title}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Duration:</span>
                      <Badge variant="outline">
                        {getDurationLabel(selectedPlan?.duration_in_days || 30)}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Current Price:</span>
                      <span className="font-bold">{formatCurrency(selectedPlan?.price || 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">New Price:</span>
                      <span className="font-bold text-green-600">{formatCurrency(editFormData.price || 0)}</span>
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
            <Button onClick={handleUpdatePlan} disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Update Price
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Subscription Plan</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the plan "
              <span className="font-medium">{selectedPlan?.title}</span>"?
              <br />
              <span className="text-destructive mt-2 block">
                This action cannot be undone. All subscription data associated with this plan will be permanently removed.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeletePlan}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isSubmitting}
            >
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Delete Plan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}