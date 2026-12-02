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
  Search,
  FileText,
  ExternalLink,
  Link,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";

const BASE_URL = API_BASE_URL;

// Interfaces
interface Page {
  id: string;
  page_name: string;
  slug: string;
  external_link: string;
  page_type: "internal" | "external";
  is_open_new_tab: boolean;
  content: string;
  is_active: boolean;
  last_edited_at: string | null;
  createdAt: string;
  updatedAt: string;
}

interface PagesApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: Page[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
}

interface SinglePageApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: Page;
}

interface CreatePageData {
  page_name: string;
  content: string;
  is_active: boolean;
  external_link: string;
  is_open_new_tab: boolean;
  page_type: "internal" | "external";
}

interface UpdatePageData {
  page_name?: string;
  content?: string;
  is_active?: boolean;
  external_link?: string;
  is_open_new_tab?: boolean;
  page_type?: "internal" | "external";
}

export default function PagesPage() {
  const {
    auth,
    getPermissionNames,
  } = useAuth();

  const permissionNames = getPermissionNames();
  const { loading: authLoading } = useAuthGuard();

  const [pages, setPages] = useState<Page[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const [selectedPage, setSelectedPage] = useState<Page | null>(null);
  const [createFormData, setCreateFormData] = useState<CreatePageData>({
    page_name: "",
    content: "",
    is_active: true,
    external_link: "",
    is_open_new_tab: false,
    page_type: "internal",
  });
  const [editFormData, setEditFormData] = useState<UpdatePageData>({
    page_name: "",
    content: "",
    is_active: true,
    external_link: "",
    is_open_new_tab: false,
    page_type: "internal",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Fetch pages
  const fetchPages = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      const response = await fetch(`${BASE_URL}/pages`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch pages: ${response.status}`);
      }

      const result: PagesApiResponse = await response.json();

      if (result.success) {
        setPages(result.data);
      } else {
        throw new Error(result.message || "Failed to fetch pages");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    if (!authLoading) {
      fetchPages();
    }
  }, [authLoading, fetchPages]);

  // Validate create form
  const validateCreateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!createFormData.page_name.trim()) {
      errors.page_name = "Page name is required";
    }

    if (createFormData.page_type === "external" && !createFormData.external_link.trim()) {
      errors.external_link = "External link is required for external pages";
    }

    if (createFormData.external_link && !isValidUrl(createFormData.external_link)) {
      errors.external_link = "Please enter a valid URL";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Validate edit form
  const validateEditForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (editFormData.page_name !== undefined && !editFormData.page_name.trim()) {
      errors.page_name = "Page name is required";
    }

    if (editFormData.page_type === "external" && editFormData.external_link !== undefined && !editFormData.external_link.trim()) {
      errors.external_link = "External link is required for external pages";
    }

    if (editFormData.external_link && !isValidUrl(editFormData.external_link)) {
      errors.external_link = "Please enter a valid URL";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // URL validation helper
  const isValidUrl = (url: string): boolean => {
    if (!url.trim()) return false;
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  // Generate slug from page name
  const generateSlug = (pageName: string): string => {
    return pageName
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/--+/g, "-")
      .trim();
  };

  // Handle create page
  const handleCreatePage = async () => {
    if (!validateCreateForm()) return;

    try {
      setIsSubmitting(true);
      setError("");

      // Prepare request data with proper types
      const requestData: Record<string, any> = {
        page_name: createFormData.page_name.trim(),
        page_type: createFormData.page_type,
        is_active: createFormData.is_active,
        is_open_new_tab: createFormData.is_open_new_tab,
      };

      // Add content only for internal pages
      if (createFormData.page_type === "internal") {
        requestData.content = createFormData.content.trim();
      }

      // Add external link only for external pages
      if (createFormData.page_type === "external") {
        requestData.external_link = createFormData.external_link.trim();
      }

      console.log("Creating page with data:", requestData);

      const response = await fetch(`${BASE_URL}/pages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      const responseData = await response.json();
      
      if (!response.ok) {
        throw new Error(responseData.message || `Failed to create page: ${response.status}`);
      }

      if (responseData.success) {
        setSuccess("Page created successfully!");
        setShowCreateModal(false);
        resetCreateForm();
        fetchPages();
      } else {
        throw new Error(responseData.message || "Failed to create page");
      }
    } catch (err) {
      console.error("Error creating page:", err);
      setError(err instanceof Error ? err.message : "Failed to create page");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle update page
  const handleUpdatePage = async () => {
    if (!selectedPage || !validateEditForm()) return;

    try {
      setIsSubmitting(true);
      setError("");

      const requestData: Record<string, any> = {};
      
      if (editFormData.page_name !== undefined) {
        requestData.page_name = editFormData.page_name.trim();
      }
      
      if (editFormData.page_type !== undefined) {
        requestData.page_type = editFormData.page_type;
      }
      
      if (editFormData.is_active !== undefined) {
        requestData.is_active = editFormData.is_active;
      }
      
      if (editFormData.is_open_new_tab !== undefined) {
        requestData.is_open_new_tab = editFormData.is_open_new_tab;
      }
      
      // Handle content/external link based on page type
      if (editFormData.page_type === "internal" && editFormData.content !== undefined) {
        requestData.content = editFormData.content.trim();
      } else if (editFormData.page_type === "external" && editFormData.external_link !== undefined) {
        requestData.external_link = editFormData.external_link.trim();
      }

      console.log("Updating page with data:", requestData);

      const response = await fetch(`${BASE_URL}/pages/${selectedPage.id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      const responseData = await response.json();
      
      if (!response.ok) {
        throw new Error(responseData.message || `Failed to update page: ${response.status}`);
      }

      if (responseData.success) {
        setSuccess("Page updated successfully!");
        setShowEditModal(false);
        resetEditForm();
        fetchPages();
      } else {
        throw new Error(responseData.message || "Failed to update page");
      }
    } catch (err) {
      console.error("Error updating page:", err);
      setError(err instanceof Error ? err.message : "Failed to update page");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle delete page
  const handleDeletePage = async () => {
    if (!selectedPage) return;

    try {
      setIsSubmitting(true);
      setError("");

      const response = await fetch(`${BASE_URL}/pages/${selectedPage.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
      });

      const responseData = await response.json();
      
      if (!response.ok) {
        throw new Error(responseData.message || `Failed to delete page: ${response.status}`);
      }

      if (responseData.success) {
        setSuccess("Page deleted successfully!");
        setShowDeleteDialog(false);

        // Remove from state
        setPages((prev) => prev.filter((page) => page.id !== selectedPage.id));
        setSelectedPage(null);
      } else {
        throw new Error(responseData.message || "Failed to delete page");
      }
    } catch (err) {
      console.error("Error deleting page:", err);
      setError(err instanceof Error ? err.message : "Failed to delete page");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset create form
  const resetCreateForm = () => {
    setCreateFormData({
      page_name: "",
      content: "",
      is_active: true,
      external_link: "",
      is_open_new_tab: false,
      page_type: "internal",
    });
    setFormErrors({});
  };

  // Reset edit form
  const resetEditForm = () => {
    setEditFormData({
      page_name: "",
      content: "",
      is_active: true,
      external_link: "",
      is_open_new_tab: false,
      page_type: "internal",
    });
    setFormErrors({});
    setSelectedPage(null);
  };

  // Open edit modal
  const openEditModal = (page: Page) => {
    setSelectedPage(page);
    setEditFormData({
      page_name: page.page_name,
      content: page.content,
      is_active: page.is_active,
      external_link: page.external_link,
      is_open_new_tab: page.is_open_new_tab,
      page_type: page.page_type,
    });
    setFormErrors({});
    setShowEditModal(true);
  };

  // Open delete dialog
  const openDeleteDialog = (page: Page) => {
    setSelectedPage(page);
    setShowDeleteDialog(true);
  };

  // Format date
  const formatDate = (dateString: string | null) => {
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

  // Filter pages
  const filteredPages = pages.filter(page => {
    const matchesSearch = !searchTerm || 
      (page.page_name && page.page_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (page.slug && page.slug.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (page.content && page.content.toLowerCase().includes(searchTerm.toLowerCase()));
    
    return matchesSearch;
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
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Pages</CardTitle>
              <CardDescription>
                Manage website pages and content. Showing {filteredPages.length} of{" "}
                {pages.length} pages.
              </CardDescription>
            </div>
            {permissionNames.includes("create_page") && (
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Create Page
            </Button>
            )}
          </div>
          
          {/* Search */}
          <div className="mt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by page name, slug, or content..."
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

          {/* Pages Table */}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : filteredPages.length === 0 ? (
            <div className="text-center py-12">
              <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                <FileText className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">No pages found</h3>
              <p className="text-muted-foreground mb-6">
                {searchTerm 
                  ? "No pages match your search. Try different criteria." 
                  : "Create your first page by clicking the button above"}
              </p>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Page
              </Button>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Page Name</TableHead>
                    <TableHead>Slug / URL</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPages.map((page) => (
                    <TableRow key={page.id}>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="font-medium flex items-center gap-2">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            {page.page_name}
                          </div>
                          {page.page_type === "internal" && (
                            <div className="text-xs text-muted-foreground line-clamp-1">
                              {page.content.substring(0, 50)}
                              {page.content.length > 50 ? "..." : ""}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {page.page_type === "external" ? (
                            <div className="flex items-center gap-2">
                              <ExternalLink className="h-4 w-4 text-muted-foreground" />
                              <a 
                                href={page.external_link} 
                                target={page.is_open_new_tab ? "_blank" : "_self"}
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-800 hover:underline text-sm truncate"
                              >
                                {page.external_link}
                              </a>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <FileText className="h-4 w-4 text-muted-foreground" />
                              <code className="text-xs bg-muted px-2 py-1 rounded">
                                /{page.slug}
                              </code>
                            </div>
                          )}
                          {page.is_open_new_tab && page.page_type === "external" && (
                            <Badge variant="outline" className="text-xs">
                              Opens in new tab
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={page.page_type === "internal" ? "default" : "secondary"}>
                          {page.page_type === "internal" ? "Internal" : "External"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {page.is_active ? (
                            <>
                              <CheckCircle className="h-4 w-4 text-green-500" />
                              <Badge className="bg-green-100 text-green-800">Active</Badge>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-4 w-4 text-gray-400" />
                              <Badge variant="outline">Inactive</Badge>
                            </>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(page.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {permissionNames.includes("update_page") && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditModal(page)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          )}
                          {permissionNames.includes("delete_page") && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => openDeleteDialog(page)}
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

      {/* Create Page Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Page</DialogTitle>
            <DialogDescription>
              Create a new internal or external page for your website.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="page_name">Page Name *</Label>
                <Input
                  id="page_name"
                  name="page_name"
                  placeholder="Enter page name (e.g., About Us)"
                  value={createFormData.page_name}
                  onChange={(e) =>
                    setCreateFormData({ ...createFormData, page_name: e.target.value })
                  }
                />
                {formErrors.page_name && (
                  <p className="text-sm text-destructive">{formErrors.page_name}</p>
                )}
                <div className="text-xs text-muted-foreground">
                  Slug will be auto-generated: /{generateSlug(createFormData.page_name)}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="page_type">Page Type *</Label>
                <Select
                  value={createFormData.page_type}
                  onValueChange={(value: "internal" | "external") =>
                    setCreateFormData({ ...createFormData, page_type: value })
                  }
                >
                  <SelectTrigger id="page_type" name="page_type">
                    <SelectValue placeholder="Select page type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="internal">Internal Page (Has content)</SelectItem>
                    <SelectItem value="external">External Link (Redirects to URL)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {createFormData.page_type === "external" && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="external_link">External Link *</Label>
                    <div className="relative">
                      <Link className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="external_link"
                        name="external_link"
                        placeholder="https://example.com/page"
                        value={createFormData.external_link}
                        onChange={(e) =>
                          setCreateFormData({ ...createFormData, external_link: e.target.value })
                        }
                        className="pl-10"
                      />
                    </div>
                    {formErrors.external_link && (
                      <p className="text-sm text-destructive">{formErrors.external_link}</p>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="is_open_new_tab"
                      checked={createFormData.is_open_new_tab}
                      onCheckedChange={(checked) =>
                        setCreateFormData({ ...createFormData, is_open_new_tab: checked })
                      }
                    />
                    <Label htmlFor="is_open_new_tab">Open in new tab</Label>
                  </div>
                </div>
              )}

              {createFormData.page_type === "internal" && (
                <div className="space-y-2">
                  <Label htmlFor="content">Content</Label>
                  <Textarea
                    id="content"
                    name="content"
                    placeholder="Enter page content (HTML or plain text)..."
                    value={createFormData.content}
                    onChange={(e) =>
                      setCreateFormData({ ...createFormData, content: e.target.value })
                    }
                    rows={8}
                    className="font-mono text-sm"
                  />
                  <div className="text-xs text-muted-foreground">
                    <p>Character count: {createFormData.content.length}</p>
                    <p>Supports HTML for formatting.</p>
                  </div>
                </div>
              )}

              <div className="flex items-center space-x-2 pt-2">
                <Switch
                  id="is_active"
                  checked={createFormData.is_active}
                  onCheckedChange={(checked) =>
                    setCreateFormData({ ...createFormData, is_active: checked })
                  }
                />
                <Label htmlFor="is_active">Active (Visible on website)</Label>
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
                        <FileText className="h-5 w-5 text-muted-foreground" />
                        <h4 className="font-semibold">{createFormData.page_name || "Page Name"}</h4>
                      </div>
                      <Badge variant={createFormData.page_type === "internal" ? "default" : "secondary"}>
                        {createFormData.page_type === "internal" ? "Internal" : "External"}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-muted-foreground">
                        {createFormData.page_type === "internal" ? (
                          <span className="flex items-center gap-2">
                            <FileText className="h-4 w-4" />
                            Slug: /{generateSlug(createFormData.page_name)}
                          </span>
                        ) : (
                          <span className="flex items-center gap-2">
                            <ExternalLink className="h-4 w-4" />
                            {createFormData.external_link || "External URL"}
                            {createFormData.is_open_new_tab && (
                              <Badge variant="outline" className="text-xs">
                                New Tab
                              </Badge>
                            )}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {createFormData.is_active ? (
                          <Badge className="bg-green-100 text-green-800">Active</Badge>
                        ) : (
                          <Badge variant="outline">Inactive</Badge>
                        )}
                      </div>
                    </div>
                    
                    {createFormData.page_type === "internal" && createFormData.content && (
                      <div className="mt-4 p-3 bg-muted/30 rounded-md max-h-40 overflow-y-auto">
                        <div className="text-sm whitespace-pre-wrap">
                          {createFormData.content}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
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
            <Button onClick={handleCreatePage} disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Create Page
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Page Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Page</DialogTitle>
            <DialogDescription>
              Update page: {selectedPage?.page_name || "Selected Page"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit_page_name">Page Name *</Label>
                <Input
                  id="edit_page_name"
                  name="page_name"
                  placeholder="Enter page name"
                  value={editFormData.page_name || ""}
                  onChange={(e) =>
                    setEditFormData({ ...editFormData, page_name: e.target.value })
                  }
                />
                {formErrors.page_name && (
                  <p className="text-sm text-destructive">{formErrors.page_name}</p>
                )}
                {selectedPage && (
                  <div className="text-xs text-muted-foreground">
                    Current slug: /{selectedPage.slug}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit_page_type">Page Type *</Label>
                <Select
                  value={editFormData.page_type || "internal"}
                  onValueChange={(value: "internal" | "external") =>
                    setEditFormData({ ...editFormData, page_type: value })
                  }
                >
                  <SelectTrigger id="edit_page_type" name="page_type">
                    <SelectValue placeholder="Select page type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="internal">Internal Page (Has content)</SelectItem>
                    <SelectItem value="external">External Link (Redirects to URL)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {editFormData.page_type === "external" && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit_external_link">External Link *</Label>
                    <div className="relative">
                      <Link className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="edit_external_link"
                        name="external_link"
                        placeholder="https://example.com/page"
                        value={editFormData.external_link || ""}
                        onChange={(e) =>
                          setEditFormData({ ...editFormData, external_link: e.target.value })
                        }
                        className="pl-10"
                      />
                    </div>
                    {formErrors.external_link && (
                      <p className="text-sm text-destructive">{formErrors.external_link}</p>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="edit_is_open_new_tab"
                      checked={editFormData.is_open_new_tab || false}
                      onCheckedChange={(checked) =>
                        setEditFormData({ ...editFormData, is_open_new_tab: checked })
                      }
                    />
                    <Label htmlFor="edit_is_open_new_tab">Open in new tab</Label>
                  </div>
                </div>
              )}

              {editFormData.page_type === "internal" && (
                <div className="space-y-2">
                  <Label htmlFor="edit_content">Content</Label>
                  <Textarea
                    id="edit_content"
                    name="content"
                    placeholder="Enter page content..."
                    value={editFormData.content || ""}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, content: e.target.value })
                    }
                    rows={8}
                    className="font-mono text-sm"
                  />
                  <div className="text-xs text-muted-foreground">
                    <p>Character count: {(editFormData.content || "").length}</p>
                  </div>
                </div>
              )}

              <div className="flex items-center space-x-2 pt-2">
                <Switch
                  id="edit_is_active"
                  checked={editFormData.is_active || false}
                  onCheckedChange={(checked) =>
                    setEditFormData({ ...editFormData, is_active: checked })
                  }
                />
                <Label htmlFor="edit_is_active">Active (Visible on website)</Label>
              </div>
            </div>

            {/* Current Page Info */}
            <Card className="bg-muted/50">
              <CardContent className="pt-6">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Current Status:</span>
                    <span className="font-medium">
                      {selectedPage?.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Slug:</span>
                    <code className="text-xs bg-muted px-2 py-1 rounded">
                      /{selectedPage?.slug}
                    </code>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Created:</span>
                    <span>{selectedPage ? formatDate(selectedPage.createdAt) : "N/A"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Last Updated:</span>
                    <span>{selectedPage ? formatDate(selectedPage.updatedAt) : "N/A"}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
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
            <Button onClick={handleUpdatePage} disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Update Page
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
                This action cannot be undone. This will permanently delete the page:
                <div className="mt-2 p-3 bg-muted/30 rounded-md">
                  <div className="font-semibold">
                    {selectedPage?.page_name || "Unknown Page"}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant={selectedPage?.page_type === "internal" ? "default" : "secondary"}>
                      {selectedPage?.page_type === "internal" ? "Internal" : "External"}
                    </Badge>
                    {selectedPage?.is_active ? (
                      <Badge className="bg-green-100 text-green-800">Active</Badge>
                    ) : (
                      <Badge variant="outline">Inactive</Badge>
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">
                    Slug: /{selectedPage?.slug}
                  </div>
                  <div className="text-sm mt-2 line-clamp-2">
                    {selectedPage?.page_type === "internal" 
                      ? selectedPage?.content 
                      : selectedPage?.external_link}
                  </div>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeletePage}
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