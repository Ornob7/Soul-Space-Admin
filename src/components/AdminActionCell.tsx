"use client";
import { API_BASE_URL, API_ORIGIN } from "@/lib/config";
import { useState } from "react";
import { useAuth } from "@/contexts/authContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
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
import { MoreHorizontal, Edit, Trash2 } from "lucide-react";
import { EditAdminSheet } from "./EditAdmin";

interface Admin {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  is_active: boolean;
  avatar: string | null;
  last_login_at: string;
  createdAt: string;
  updatedAt: string;
}

interface AdminActionCellProps {
  admin: Admin;
  onAdminUpdated: () => void;
}

export function AdminActionCell({ admin, onAdminUpdated }: AdminActionCellProps) {
  const {
    auth,
    getPermissionNames
  } = useAuth();

  const permissionNames = getPermissionNames();
  const [showEditSheet, setShowEditSheet] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleDelete = async () => {
    setLoading(true);
    setError("");

    try {
      const accessToken = auth.accessToken;

      if (!accessToken) {
        throw new Error("No authentication token found");
      }

      const endpoint = `${API_BASE_URL}/admins/${admin.id}`;

      const res = await fetch(endpoint, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || `Failed to delete admin: ${res.status}`);
      }

      if (data.success) {
        // Call the refresh callback to update the parent component
        onAdminUpdated();
        setShowDeleteDialog(false);
      } else {
        throw new Error(data.message || "Unknown error occurred");
      }

    } catch (err) {
      console.error("Delete error:", err);
      const errorMessage = err instanceof Error ? err.message : "Failed to delete admin";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const isCurrentUser = auth.user?.id === admin.id;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Open menu</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
{permissionNames.includes("update_admin") && (
          <DropdownMenuItem onClick={() => setShowEditSheet(true)}>
            <Edit className="h-4 w-4 mr-2" />
            Edit
          </DropdownMenuItem>
)}
          <DropdownMenuSeparator />
{permissionNames.includes("delete_admin") && (
          <DropdownMenuItem 
            onClick={() => setShowDeleteDialog(true)}
            className="text-red-600 focus:text-red-600"
            disabled={isCurrentUser}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            {isCurrentUser ? "Cannot delete yourself" : "Delete"}
          </DropdownMenuItem>
)}

        </DropdownMenuContent>
      </DropdownMenu>

      {/* Edit Sheet */}
      <EditAdminSheet
        admin={admin}
        open={showEditSheet}
        onOpenChange={setShowEditSheet}
        onAdminUpdated={onAdminUpdated}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isCurrentUser ? "Cannot Delete Yourself" : "Are you sure?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isCurrentUser ? (
                "You cannot delete your own admin account. Please contact another administrator."
              ) : (
                <>
                  This action cannot be undone. This will permanently delete the admin user{" "}
                  <strong>{admin.first_name} {admin.last_name}</strong> ({admin.email}).
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={loading}>
              {isCurrentUser ? "OK" : "Cancel"}
            </AlertDialogCancel>
            {!isCurrentUser && (
              <AlertDialogAction
                onClick={handleDelete}
                disabled={loading}
                className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Deleting...
                  </>
                ) : (
                  "Delete"
                )}
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}