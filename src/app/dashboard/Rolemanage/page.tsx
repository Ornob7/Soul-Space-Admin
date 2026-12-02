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
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Loader2, Plus, MoreHorizontal, Shield, Key, TriangleAlert } from "lucide-react";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";
import { useAuth } from "@/contexts/authContext";
import Link from "next/link";

const BASE_URL =
  API_BASE_URL;

interface Permission {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

interface Role {
  id: string;
  name: string;
  permissions: Permission[];
  createdAt: string;
  updatedAt: string;
}

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface RolesApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: Role[];
  meta: PaginationMeta;
}

interface PermissionsApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: Permission[];
  meta: PaginationMeta;
}

export default function RolesPage() {
  const { auth, getPermissionNames } = useAuth();

  const permissionNames = getPermissionNames();
  const { loading: authLoading } = useAuthGuard();

  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingPermissions, setLoadingPermissions] = useState(false);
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
  const [showAssignAllDialog, setShowAssignAllDialog] = useState(false);

  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    permissionIds: [] as string[],
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAssigningAll, setIsAssigningAll] = useState(false);

  // Fetch roles with pagination
  const fetchRoles = useCallback(
    async (page: number = 1) => {
      try {
        setLoading(true);
        setError("");
        const accessToken = auth.accessToken;

        if (!accessToken) {
          setError("No authentication token found");
          return;
        }

        const response = await fetch(
          `${BASE_URL}/roles?page=${page}&limit=${pagination.limit}`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
          }
        );

        if (!response.ok) {
          throw new Error(`Failed to fetch roles: ${response.status}`);
        }

        const result: RolesApiResponse = await response.json();

        if (result.success) {
          setRoles(result.data);
          setPagination(result.meta);
        } else {
          throw new Error(result.message || "Failed to fetch roles");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred");
      } finally {
        setLoading(false);
      }
    },
    [auth.accessToken, pagination.limit]
  );

  // Fetch permissions
  const fetchPermissions = useCallback(async () => {
    try {
      setLoadingPermissions(true);
      const accessToken = auth.accessToken;

      if (!accessToken) {
        return;
      }

      const response = await fetch(`${BASE_URL}/permissions?limit=200`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        console.error(`Failed to fetch permissions: ${response.status}`);
        return;
      }

      const result: PermissionsApiResponse = await response.json();

      if (result.success) {
        setPermissions(result.data);
      }
    } catch (err) {
      console.error("Failed to fetch permissions:", err);
    } finally {
      setLoadingPermissions(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    if (!authLoading) {
      fetchRoles(pagination.page);
      fetchPermissions();
    }
  }, [authLoading, fetchRoles, fetchPermissions, pagination.page]);

  // Validate form
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.name.trim()) {
      errors.name = "Role name is required";
    }

    if (formData.permissionIds.length === 0) {
      errors.permissionIds = "At least one permission is required";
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

      const response = await fetch(`${BASE_URL}/roles/`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: formData.name,
          permissionIds: formData.permissionIds,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create role");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Role created successfully!");
        setShowCreateModal(false);
        resetForm();
        fetchRoles(1); // Refresh to first page
      } else {
        throw new Error(result.message || "Failed to create role");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create role");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle edit
  const handleEdit = async () => {
    if (!selectedRole || !validateForm()) return;

    try {
      setIsSubmitting(true);
      setError("");
      const accessToken = auth.accessToken;

      // First get the role to see its current data
      const getResponse = await fetch(`${BASE_URL}/roles/${selectedRole.id}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!getResponse.ok) {
        const errorData = await getResponse.json();
        throw new Error(errorData.message || "Failed to fetch role data");
      }

      const getResult = await getResponse.json();

      if (!getResult.success) {
        throw new Error(getResult.message || "Failed to fetch role data");
      }

      // Update the role with new data
      const updateResponse = await fetch(
        `${BASE_URL}/roles/${selectedRole.id}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: formData.name,
            permissionIds: formData.permissionIds,
          }),
        }
      );

      if (!updateResponse.ok) {
        const errorData = await updateResponse.json();
        throw new Error(errorData.message || "Failed to update role");
      }

      const updateResult = await updateResponse.json();

      if (updateResult.success) {
        setSuccess("Role updated successfully!");
        setShowEditModal(false);
        resetForm();
        fetchRoles(pagination.page); // Refresh current page
      } else {
        throw new Error(updateResult.message || "Failed to update role");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update role");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle delete
  const handleDelete = async () => {
    if (!selectedRole) return;

    try {
      setIsSubmitting(true);
      setError("");
      const accessToken = auth.accessToken;

      const response = await fetch(`${BASE_URL}/roles/${selectedRole.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete role");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Role deleted successfully!");
        setShowDeleteDialog(false);

        // Remove the deleted item from state immediately
        setRoles((prev) => prev.filter((role) => role.id !== selectedRole.id));

        // Update pagination total
        setPagination((prev) => ({
          ...prev,
          total: prev.total - 1,
        }));

        setSelectedRole(null);
      } else {
        throw new Error(result.message || "Failed to delete role");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete role");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle assign all permissions
  const handleAssignAllPermissions = async () => {
    if (!selectedRole) return;

    try {
      setIsAssigningAll(true);
      setError("");
      const accessToken = auth.accessToken;

      const response = await fetch(
        `${BASE_URL}/roles/assign-all-permissions-to-role/${selectedRole.id}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({}),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || "Failed to assign all permissions"
        );
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("All permissions assigned to role successfully!");
        setShowAssignAllDialog(false);
        fetchRoles(pagination.page); // Refresh current page
      } else {
        throw new Error(result.message || "Failed to assign all permissions");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to assign all permissions"
      );
    } finally {
      setIsAssigningAll(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      name: "",
      permissionIds: [],
    });
    setFormErrors({});
    setSelectedRole(null);
  };

  // Open edit modal
  const openEditModal = (role: Role) => {
    setSelectedRole(role);
    setFormData({
      name: role.name,
      permissionIds: role.permissions.map((permission) => permission.id),
    });
    setShowEditModal(true);
  };

  // Open delete dialog
  const openDeleteDialog = (role: Role) => {
    setSelectedRole(role);
    setShowDeleteDialog(true);
  };

  // Open assign all permissions dialog
  const openAssignAllDialog = (role: Role) => {
    setSelectedRole(role);
    setShowAssignAllDialog(true);
  };

  // Handle permission checkbox change
  const handlePermissionChange = (permissionId: string, checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      permissionIds: checked
        ? [...prev.permissionIds, permissionId]
        : prev.permissionIds.filter((id) => id !== permissionId),
    }));
  };

  // Select all permissions
  const selectAllPermissions = () => {
    setFormData((prev) => ({
      ...prev,
      permissionIds: permissions.map((p) => p.id),
    }));
  };

  // Clear all permissions
  const clearAllPermissions = () => {
    setFormData((prev) => ({
      ...prev,
      permissionIds: [],
    }));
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
      fetchRoles(page);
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
                <TriangleAlert /> Permissions
              </CardDescription>
            </div>
            <div className="flex gap-2">
              {/* course Permissions redirect */}
              <Link target="_blank" href="/dashboard/Permissions">
              <Button variant={"outline"}>
                Go to Permissions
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
              <CardTitle>Roles Management</CardTitle>
              <CardDescription>
                Manage user roles and their permissions. Showing {roles.length}{" "}
                of {pagination.total} roles.
              </CardDescription>
            </div>
            {permissionNames.includes("create_role") && (
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Role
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

          {/* Roles Table */}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : roles.length === 0 ? (
            <div className="text-center py-12">
              <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                <Shield className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">No roles found</h3>
              <p className="text-muted-foreground mb-6">
                Create your first role by clicking the button above
              </p>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Role
              </Button>
            </div>
          ) : (
            <>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Permissions</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Updated</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {roles.map((role) => (
                      <TableRow key={role.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4 text-muted-foreground" />
                            {role.name}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1 max-w-md">
                            {role.permissions.length === 0 ? (
                              <Badge variant="outline" className="text-xs">
                                No permissions
                              </Badge>
                            ) : (
                              <>
                                {role.permissions
                                  .slice(0, 3)
                                  .map((permission) => (
                                    <Badge
                                      key={permission.id}
                                      variant="secondary"
                                      className="text-xs"
                                    >
                                      {permission.name}
                                    </Badge>
                                  ))}
                                {role.permissions.length > 3 && (
                                  <Badge variant="outline" className="text-xs">
                                    +{role.permissions.length - 3} more
                                  </Badge>
                                )}
                              </>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(role.createdAt)}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(role.updatedAt)}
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
                              {permissionNames.includes("update_role") && (
                                <DropdownMenuItem
                                  onClick={() => openEditModal(role)}
                                >
                                  Edit
                                </DropdownMenuItem>
                              )}
                              {permissionNames.includes("update_role") && (
                                <DropdownMenuItem
                                  onClick={() => openAssignAllDialog(role)}
                                >
                                  <Key className="mr-2 h-4 w-4" />
                                  Assign All Permissions
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuSeparator />
                              {permissionNames.includes("delete_role") && (
                                <DropdownMenuItem
                                  className="text-destructive"
                                  onClick={() => openDeleteDialog(role)}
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
                    {pagination.total} total roles
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Create Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Create New Role</DialogTitle>
            <DialogDescription>
              Create a new role and assign permissions to it.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Role Name *</Label>
              <Input
                id="name"
                placeholder="Admin"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
              {formErrors.name && (
                <p className="text-sm text-destructive">{formErrors.name}</p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label>Permissions *</Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={selectAllPermissions}
                  >
                    Select All
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={clearAllPermissions}
                  >
                    Clear All
                  </Button>
                </div>
              </div>

              {formErrors.permissionIds && (
                <p className="text-sm text-destructive">
                  {formErrors.permissionIds}
                </p>
              )}

              {loadingPermissions ? (
                <div className="flex justify-center items-center h-32">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : permissions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No permissions available. Please create permissions first.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 p-2 border rounded-lg max-h-64 overflow-y-auto">
                  {permissions.map((permission) => (
                    <div
                      key={permission.id}
                      className="flex items-center space-x-2"
                    >
                      <Checkbox
                        id={`perm-${permission.id}`}
                        checked={formData.permissionIds.includes(permission.id)}
                        onCheckedChange={(checked) =>
                          handlePermissionChange(
                            permission.id,
                            checked as boolean
                          )
                        }
                      />
                      <Label
                        htmlFor={`perm-${permission.id}`}
                        className="text-sm cursor-pointer flex-1"
                      >
                        <div className="font-mono text-xs">
                          {permission.name}
                        </div>
                      </Label>
                    </div>
                  ))}
                </div>
              )}

              <div className="text-xs text-muted-foreground">
                Selected: {formData.permissionIds.length} of{" "}
                {permissions.length} permissions
              </div>
            </div>
          </div>

          <DialogFooter className="pt-4 border-t">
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
              Create Role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Edit Role</DialogTitle>
            <DialogDescription>
              Update role details and permissions.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Role Name *</Label>
              <Input
                id="edit-name"
                placeholder="Admin"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
              {formErrors.name && (
                <p className="text-sm text-destructive">{formErrors.name}</p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label>Permissions *</Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={selectAllPermissions}
                  >
                    Select All
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={clearAllPermissions}
                  >
                    Clear All
                  </Button>
                </div>
              </div>

              {formErrors.permissionIds && (
                <p className="text-sm text-destructive">
                  {formErrors.permissionIds}
                </p>
              )}

              {loadingPermissions ? (
                <div className="flex justify-center items-center h-32">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 p-2 border rounded-lg max-h-64 overflow-y-auto">
                  {permissions.map((permission) => (
                    <div
                      key={permission.id}
                      className="flex items-center space-x-2"
                    >
                      <Checkbox
                        id={`edit-perm-${permission.id}`}
                        checked={formData.permissionIds.includes(permission.id)}
                        onCheckedChange={(checked) =>
                          handlePermissionChange(
                            permission.id,
                            checked as boolean
                          )
                        }
                      />
                      <Label
                        htmlFor={`edit-perm-${permission.id}`}
                        className="text-sm cursor-pointer flex-1"
                      >
                        <div className="font-mono text-xs">
                          {permission.name}
                        </div>
                      </Label>
                    </div>
                  ))}
                </div>
              )}

              <div className="text-xs text-muted-foreground">
                Selected: {formData.permissionIds.length} of{" "}
                {permissions.length} permissions
              </div>
            </div>
          </div>

          <DialogFooter className="pt-4 border-t">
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
              Update Role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Role</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the role "
              <span className="font-medium">{selectedRole?.name}</span>"?
              <br />
              <span className="text-destructive mt-2 block">
                This action cannot be undone. Users with this role will lose
                their permissions.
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

      {/* Assign All Permissions Dialog */}
      <AlertDialog
        open={showAssignAllDialog}
        onOpenChange={setShowAssignAllDialog}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Assign All Permissions</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to assign ALL available permissions to the
              role "<span className="font-medium">{selectedRole?.name}</span>"?
              <br />
              <span className="mt-2 block">
                This will grant this role access to every system permission (
                {permissions.length} permissions).
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isAssigningAll}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleAssignAllPermissions}
              disabled={isAssigningAll}
            >
              {isAssigningAll && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Assign All Permissions
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
