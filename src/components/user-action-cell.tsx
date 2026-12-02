"use client";
import { API_BASE_URL, API_ORIGIN } from "@/lib/config";
import { useState } from "react";
import { useAuth } from "@/contexts/authContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  MoreHorizontal,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  User,
  Mail,
  Calendar,
  Shield,
  Phone,
  BookOpen,
  Briefcase,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";

interface UserProfile {
  id: string;
  name: string | null;
  number: string | null;
  bio: string | null;
  avatar: string | null;
  cover_image: string | null;
  gender: string | null;
  date_of_birth: string | null;
  experiences: any;
  educations: any;
  add_emergency_contact: any;
  relationship_contact: any;
}

interface UserData {
  id: string;
  email: string;
  user_type: "client" | "psychologist" | "admin" | "user";
  provider: string | null;
  provider_id: string | null;
  status: "pending" | "approved" | "rejected" | "active" | "inactive";
  is_online: boolean;
  password_reset_otp: string | null;
  password_reset_otp_expires: string | null;
  last_password_changed_at: string | null;
  last_login_at: string | null;
  last_seen_at: string | null;
  createdAt: string;
  updatedAt: string;
  profile: UserProfile;
}

interface UserActionCellProps {
  user: UserData;
  onUserUpdated: () => void;
}

export function UserActionCell({ user, onUserUpdated }: UserActionCellProps) {
  const {
    auth,
    getPermissionNames,
  } = useAuth();

  const permissionNames = getPermissionNames();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [statusLoading, setStatusLoading] = useState("");
  const [userDetails, setUserDetails] = useState<UserData | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editForm, setEditForm] = useState<any>(null);

  const handleEdit = async () => {
    setEditLoading(true);
    setError("");
    
    try {
      const accessToken = auth.accessToken;
      if (!accessToken) throw new Error("No authentication token found");

      // Fetch user details from API
      const response = await fetch(
        `${API_BASE_URL}/users/${user.id}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `Failed to fetch user: ${response.status}`);
      }

      if (data.success) {
        setUserDetails(data.data);
        setEditForm({
          name: data.data.profile?.name || "",
          email: data.data.email,
          user_type: data.data.user_type,
          status: data.data.status,
          bio: data.data.profile?.bio || "",
          number: data.data.profile?.number || "",
          gender: data.data.profile?.gender || "",
          date_of_birth: data.data.profile?.date_of_birth || "",
        });
        setShowEditDialog(true);
      } else {
        throw new Error(data.message || "Failed to fetch user details");
      }
    } catch (err: any) {
      setError(err.message || "Failed to load user details");
    } finally {
      setEditLoading(false);
    }
  };

  const handleSaveEdit = async () => {
    setLoading(true);
    setError("");

    try {
      const accessToken = auth.accessToken;
      if (!accessToken) throw new Error("No authentication token found");

      // Update user details
      const response = await fetch(
        `${API_BASE_URL}/users/${user.id}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: editForm.email,
            user_type: editForm.user_type,
            status: editForm.status,
            profile: {
              name: editForm.name,
              bio: editForm.bio,
              number: editForm.number,
              gender: editForm.gender,
              date_of_birth: editForm.date_of_birth,
            },
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `Failed to update user: ${response.status}`);
      }

      if (data.success) {
        setShowEditDialog(false);
        onUserUpdated(); // Refresh the user list
      } else {
        throw new Error(data.message || "Failed to update user");
      }
    } catch (err: any) {
      setError(err.message || "Failed to update user");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    setStatusLoading(newStatus);
    setError("");

    try {
      const accessToken = auth.accessToken;
      if (!accessToken) throw new Error("No authentication token found");

      const endpoint = `${API_BASE_URL}/users/${user.id}/status`;

      const jsonData = {
        status: newStatus,
      };

      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(jsonData),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.message || `Failed to update status: ${res.status}`
        );
      }

      if (data.success) {
        onUserUpdated();
      } else {
        throw new Error(data.message || "Unknown error occurred");
      }
    } catch (err: any) {
      setError(err.message || "Failed to update status");
    } finally {
      setStatusLoading("");
    }
  };

  const handleDelete = async () => {
    setLoading(true);
    setError("");

    try {
      const accessToken = auth.accessToken;
      if (!accessToken) throw new Error("No authentication token found");

      const endpoint = `${API_BASE_URL}/users/${user.id}`;

      const res = await fetch(endpoint, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || `Failed to delete user: ${res.status}`);
      }

      if (data.success) {
        onUserUpdated();
        setShowDeleteDialog(false);
      } else {
        throw new Error(data.message || "Unknown error occurred");
      }
    } catch (err: any) {
      setError(err.message || "Failed to delete user");
    } finally {
      setLoading(false);
    }
  };

  // Format date for display
  const formatDate = (dateString: string | null) => {
    if (!dateString) return "Not set";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  // Get initials for avatar
  const getInitials = (name: string | null) => {
    if (!name) return "U";
    const nameParts = name.split(" ");
    if (nameParts.length >= 2) {
      return `${nameParts[0][0]}${nameParts[nameParts.length - 1][0]}`.toUpperCase();
    }
    return name[0].toUpperCase();
  };

  // Get status badge color
  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
      case "active":
        return "bg-green-100 text-green-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "rejected":
      case "inactive":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Get user type badge color
  const getUserTypeColor = (userType: string) => {
    switch (userType) {
      case "admin":
        return "bg-purple-100 text-purple-800";
      case "psychologist":
        return "bg-blue-100 text-blue-800";
      case "client":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Check if current user is trying to modify themselves
  const isCurrentUser = auth.user?.id === user.id;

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
          {/* Edit Details Button */}
          {permissionNames.includes("update_subscription") && (
          <DropdownMenuItem onClick={handleEdit} disabled={editLoading}>
            <Edit className="h-4 w-4 mr-2" />
            {editLoading ? "Loading..." : "View/Edit Details"}
          </DropdownMenuItem>
          )}
          {/* Status Change Submenu */}
          {permissionNames.includes("update_subscription") && (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <User className="h-4 w-4 mr-2" />
              Change Status
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem
                onClick={() => handleStatusChange("pending")}
                disabled={
                  statusLoading === "pending" ||
                  user.status === "pending" ||
                  isCurrentUser
                }
              >
                <Clock className="h-4 w-4 mr-2" />
                {statusLoading === "pending" ? "Updating..." : "Set to Pending"}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleStatusChange("approved")}
                disabled={
                  statusLoading === "approved" ||
                  user.status === "approved" ||
                  isCurrentUser
                }
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                {statusLoading === "approved" ? "Updating..." : "Approve"}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleStatusChange("rejected")}
                disabled={
                  statusLoading === "rejected" ||
                  user.status === "rejected" ||
                  isCurrentUser
                }
              >
                <XCircle className="h-4 w-4 mr-2" />
                {statusLoading === "rejected" ? "Updating..." : "Reject"}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleStatusChange("active")}
                disabled={
                  statusLoading === "active" ||
                  user.status === "active" ||
                  isCurrentUser
                }
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                {statusLoading === "active" ? "Updating..." : "Activate"}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleStatusChange("inactive")}
                disabled={
                  statusLoading === "inactive" ||
                  user.status === "inactive" ||
                  isCurrentUser
                }
              >
                <XCircle className="h-4 w-4 mr-2" />
                {statusLoading === "inactive" ? "Updating..." : "Deactivate"}
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          )}
          
          <DropdownMenuSeparator />
          {permissionNames.includes("delete_subscription") && (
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

      {/* Edit User Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              User Details: {userDetails?.profile?.name || user.email}
            </DialogTitle>
            <DialogDescription>
              View and edit user information
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          {userDetails ? (
            <div className="space-y-6">
              {/* User Profile Header */}
              <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
                <Avatar className="h-20 w-20">
                  <AvatarImage 
                    src={userDetails.profile?.avatar || ""} 
                    alt={userDetails.profile?.name || "User"} 
                  />
                  <AvatarFallback className="text-lg">
                    {getInitials(userDetails.profile?.name)}
                  </AvatarFallback>
                </Avatar>
                
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold">
                    {userDetails.profile?.name || "Unnamed User"}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <Badge className={getUserTypeColor(userDetails.user_type)}>
                      <Shield className="h-3 w-3 mr-1" />
                      {userDetails.user_type}
                    </Badge>
                    <Badge className={getStatusColor(userDetails.status)}>
                      {userDetails.status}
                    </Badge>
                    {userDetails.is_online && (
                      <Badge className="bg-green-100 text-green-800">
                        <div className="h-2 w-2 rounded-full bg-green-500 mr-1"></div>
                        Online
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <Separator />

              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="font-semibold text-lg">Basic Information</h4>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium text-gray-500">Email</label>
                      <div className="flex items-center gap-2 mt-1">
                        <Mail className="h-4 w-4 text-gray-400" />
                        <input
                          type="email"
                          value={editForm?.email || ""}
                          onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                          className="flex-1 border rounded-lg px-3 py-2"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-sm font-medium text-gray-500">Full Name</label>
                      <input
                        type="text"
                        value={editForm?.name || ""}
                        onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                        className="w-full border rounded-lg px-3 py-2 mt-1"
                      />
                    </div>

                    <div>
                      <label className="text-sm font-medium text-gray-500">Phone Number</label>
                      <div className="flex items-center gap-2 mt-1">
                        <Phone className="h-4 w-4 text-gray-400" />
                        <input
                          type="tel"
                          value={editForm?.number || ""}
                          onChange={(e) => setEditForm({...editForm, number: e.target.value})}
                          className="flex-1 border rounded-lg px-3 py-2"
                          placeholder="Not provided"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2">
                        <label className="text-sm font-medium text-gray-500">Gender</label>
                        <select
                          value={editForm?.gender || ""}
                          onChange={(e) => setEditForm({...editForm, gender: e.target.value})}
                          className="w-full border rounded-lg px-3 py-2 mt-1"
                        >
                          <option value="">Select gender</option>
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="other">Other</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-sm font-medium text-gray-500">Date of Birth</label>
                        <div className="flex items-center gap-2 mt-1">
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <input
                            type="date"
                            value={editForm?.date_of_birth?.split('T')[0] || ""}
                            onChange={(e) => setEditForm({...editForm, date_of_birth: e.target.value})}
                            className="flex-1 border rounded-lg px-3 py-2"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="font-semibold text-lg">Account Information</h4>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium text-gray-500">User Type</label>
                      <select
                        value={editForm?.user_type || ""}
                        onChange={(e) => setEditForm({...editForm, user_type: e.target.value})}
                        className="w-full border rounded-lg px-3 py-2 mt-1"
                      >
                        <option value="user">User</option>
                        <option value="client">Client</option>
                        <option value="psychologist">Psychologist</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-sm font-medium text-gray-500">Status</label>
                      <select
                        value={editForm?.status || ""}
                        onChange={(e) => setEditForm({...editForm, status: e.target.value})}
                        className="w-full border rounded-lg px-3 py-2 mt-1"
                      >
                        <option value="pending">Pending</option>
                        <option value="approved">Approved</option>
                        <option value="rejected">Rejected</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-sm font-medium text-gray-500">Bio</label>
                      <textarea
                        value={editForm?.bio || ""}
                        onChange={(e) => setEditForm({...editForm, bio: e.target.value})}
                        rows={3}
                        className="w-full border rounded-lg px-3 py-2 mt-1"
                        placeholder="No bio provided"
                      />
                    </div>

                    <div className="space-y-2 pt-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">Last Login:</span>
                        <span>{formatDate(userDetails.last_login_at)}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">Created At:</span>
                        <span>{formatDate(userDetails.createdAt)}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">Last Updated:</span>
                        <span>{formatDate(userDetails.updatedAt)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Additional Information (if available) */}
              {(userDetails.profile?.experiences || userDetails.profile?.educations) && (
                <>
                  <Separator />
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {userDetails.profile?.experiences && (
                      <div>
                        <h4 className="font-semibold text-lg flex items-center gap-2">
                          <Briefcase className="h-5 w-5" />
                          Experiences
                        </h4>
                        <pre className="mt-2 text-sm bg-gray-50 p-4 rounded-lg overflow-auto max-h-40">
                          {JSON.stringify(userDetails.profile.experiences, null, 2)}
                        </pre>
                      </div>
                    )}

                    {userDetails.profile?.educations && (
                      <div>
                        <h4 className="font-semibold text-lg flex items-center gap-2">
                          <BookOpen className="h-5 w-5" />
                          Education
                        </h4>
                        <pre className="mt-2 text-sm bg-gray-50 p-4 rounded-lg overflow-auto max-h-40">
                          {JSON.stringify(userDetails.profile.educations, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Dialog Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => setShowEditDialog(false)}
                  disabled={loading}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSaveEdit}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isCurrentUser ? "Cannot Delete Yourself" : "Are you sure?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isCurrentUser ? (
                "You cannot delete your own account. Please contact another administrator."
              ) : (
                <>
                  This action cannot be undone. This will permanently delete the
                  user <strong>{user.profile?.name || user.email}</strong> (
                  {user.email}).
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