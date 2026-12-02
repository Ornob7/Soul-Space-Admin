"use client";

import { API_ORIGIN } from "@/lib/config";
import React from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Calendar,
  Mail,
  User as UserIcon,
  Shield,
  UserCheck,
  UserX,
  Clock,
} from "lucide-react";
import { UserActionCell } from "@/components/user-action-cell";

export interface UserProfile {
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

export interface User {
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

export const baseColumns: ColumnDef<User>[] = [
  {
    id: "avatar",
    header: "Avatar",
    cell: ({ row }) => {
      const user = row.original;
      const profile = user.profile;
      const avatarUrl = profile?.avatar;
      
      // Get initials from profile name
      let initials = "U";
      if (profile?.name) {
        const nameParts = profile.name.split(" ");
        if (nameParts.length >= 2) {
          initials = `${nameParts[0][0]}${nameParts[nameParts.length - 1][0]}`.toUpperCase();
        } else if (nameParts[0]) {
          initials = nameParts[0][0].toUpperCase();
        }
      }
      
      return (
        <Avatar className="h-8 w-8">
          {avatarUrl ? (
            <AvatarImage 
              src={avatarUrl.startsWith('http') ? avatarUrl : `${API_ORIGIN}/${avatarUrl}`} 
              alt={profile?.name || "User"} 
            />
          ) : null}
          <AvatarFallback className="bg-blue-100 text-blue-600 text-xs">
            {initials}
          </AvatarFallback>
        </Avatar>
      );
    },
  },
  {
    id: "name",
    header: "Name",
    cell: ({ row }) => {
      const user = row.original;
      const displayName = user.profile?.name || "Unnamed User";
      
      return (
        <div className="flex items-center gap-2">
          <UserIcon className="h-4 w-4 text-gray-500" />
          <span>{displayName}</span>
        </div>
      );
    },
  },
  {
    accessorKey: "email",
    header: "Email",
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <Mail className="h-4 w-4 text-gray-500" />
        <span className="font-medium">{row.getValue("email")}</span>
      </div>
    ),
  },
  {
    accessorKey: "user_type",
    header: "User Type",
    cell: ({ row }) => {
      const userType = row.getValue("user_type") as string;
      
      const typeConfig: Record<string, { color: string; icon: React.ReactElement; label: string }> = {
        admin: { color: "bg-purple-100 text-purple-800", icon: <Shield className="h-3 w-3" />, label: "Admin" },
        psychologist: { color: "bg-blue-100 text-blue-800", icon: <UserIcon className="h-3 w-3" />, label: "Psychologist" },
        client: { color: "bg-green-100 text-green-800", icon: <UserIcon className="h-3 w-3" />, label: "Client" },
        user: { color: "bg-gray-100 text-gray-800", icon: <UserIcon className="h-3 w-3" />, label: "User" },
      };

      const config = typeConfig[userType] || { color: "bg-gray-100 text-gray-800", icon: <UserIcon className="h-3 w-3" />, label: userType };

      return (
        <Badge 
          variant="secondary"
          className={`flex items-center gap-1 capitalize ${config.color}`}
        >
          {config.icon}
          {config.label}
        </Badge>
      );
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as string;
      
      const statusConfig: Record<string, { color: string; icon: React.ReactElement; label: string }> = {
        approved: { color: "bg-green-100 text-green-800", icon: <UserCheck className="h-3 w-3" />, label: "Approved" },
        active: { color: "bg-green-100 text-green-800", icon: <UserCheck className="h-3 w-3" />, label: "Active" },
        pending: { color: "bg-yellow-100 text-yellow-800", icon: <Clock className="h-3 w-3" />, label: "Pending" },
        rejected: { color: "bg-red-100 text-red-800", icon: <UserX className="h-3 w-3" />, label: "Rejected" },
        inactive: { color: "bg-gray-100 text-gray-800", icon: <UserX className="h-3 w-3" />, label: "Inactive" },
      };

      const config = statusConfig[status] || { color: "bg-gray-100 text-gray-800", icon: <UserIcon className="h-3 w-3" />, label: status };

      return (
        <Badge 
          variant="secondary"
          className={`flex items-center gap-1 capitalize ${config.color}`}
        >
          {config.icon}
          {config.label}
        </Badge>
      );
    },
  },
  {
    id: "last_login",
    header: "Last Login",
    cell: ({ row }) => {
      const user = row.original;
      const lastLogin = user.last_login_at;
      
      if (!lastLogin) {
        return (
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <Calendar className="h-4 w-4" />
            Never
          </div>
        );
      }
      
      const formatted = new Date(lastLogin).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
      
      return (
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Calendar className="h-4 w-4" />
          {formatted}
        </div>
      );
    },
  },
];

export const createColumns = (onUserUpdated: () => void): ColumnDef<User>[] => [
  ...baseColumns,
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => {
      const user = row.original;
      return <UserActionCell user={user} onUserUpdated={onUserUpdated} />;
    },
  },
];