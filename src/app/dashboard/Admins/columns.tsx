"use client";

import { S3_BUCKET, S3_REGION } from "@/lib/config";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import {
  UserCheck,
  UserX,
  Calendar,
  Mail,
  User,
} from "lucide-react";
import { AdminActionCell } from "@/components/AdminActionCell";
import Image from "next/image";

// AWS S3 Configuration for media
const AWS_REGION = S3_REGION;
const AWS_S3_BUCKET = S3_BUCKET;
const AWS_S3_BASE_URL = `https://${AWS_S3_BUCKET}.s3.${AWS_REGION}.amazonaws.com`;

export interface Admin {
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

// Get S3 URL for avatar - PROPERLY ENCODED
const getS3Url = (url: string | null): string => {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return encodeURI(url);
  }
  const key = url.startsWith("/") ? url.substring(1) : url;
  // Properly encode the URL for spaces and special characters
  return `${AWS_S3_BASE_URL}/${encodeURIComponent(key)}`;
};

// Export base columns without the actions column
export const baseColumns: ColumnDef<Admin>[] = [
  {
    id: "avatar",
    header: "Avatar",
    cell: ({ row }) => {
      const admin = row.original;
      const initials = `${admin.first_name[0]}${admin.last_name[0]}`.toUpperCase();
      
      // Get S3 URL if avatar exists
      const avatarUrl = admin.avatar ? getS3Url(admin.avatar) : "";
      
      return (
        <div className="flex items-center justify-center">
          <div className="relative h-10 w-10">
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt={`${admin.first_name} ${admin.last_name}`}
                fill
                className="rounded-full object-cover border-2 border-gray-200"
                sizes="40px"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  // Show fallback when image fails to load
                  const parent = target.parentElement;
                  if (parent) {
                    const fallback = document.createElement('div');
                    fallback.className = 'w-full h-full flex items-center justify-center bg-blue-100 text-blue-600 rounded-full text-xs font-medium';
                    fallback.textContent = initials;
                    parent.appendChild(fallback);
                  }
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-blue-100 text-blue-600 rounded-full text-sm font-medium border-2 border-blue-200">
                {initials}
              </div>
            )}
          </div>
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
        <span className="font-medium truncate max-w-[200px]">{row.getValue("email")}</span>
      </div>
    ),
  },
  {
    id: "name",
    header: "Name",
    cell: ({ row }) => {
      const admin = row.original;
      return (
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-gray-500" />
          <span className="truncate max-w-[150px]">{`${admin.first_name} ${admin.last_name}`}</span>
        </div>
      );
    },
  },
  {
    accessorKey: "is_active",
    header: "Status",
    cell: ({ row }) => {
      const isActive = row.getValue("is_active") as boolean;
      
      return (
        <Badge 
          variant={isActive ? "default" : "secondary"}
          className={`flex items-center gap-1 w-20 justify-center ${
            isActive 
              ? "bg-green-100 text-green-800 hover:bg-green-100 border-green-200" 
              : "bg-gray-100 text-gray-800 hover:bg-gray-100 border-gray-200"
          }`}
        >
          {isActive ? (
            <>
              <UserCheck className="h-3 w-3" />
              Active
            </>
          ) : (
            <>
              <UserX className="h-3 w-3" />
              Inactive
            </>
          )}
        </Badge>
      );
    },
  },
  {
    accessorKey: "last_login_at",
    header: "Last Login",
    cell: ({ row }) => {
      const lastLogin = row.getValue("last_login_at") as string;
      
      if (!lastLogin) {
        return (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Calendar className="h-4 w-4" />
            <span className="italic">Never logged in</span>
          </div>
        );
      }
      
      try {
        const date = new Date(lastLogin);
        const now = new Date();
        const diffTime = Math.abs(now.getTime() - date.getTime());
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        let timeColor = "text-gray-600";
        if (diffDays === 0) {
          timeColor = "text-green-600";
        } else if (diffDays <= 7) {
          timeColor = "text-blue-600";
        } else if (diffDays <= 30) {
          timeColor = "text-yellow-600";
        } else {
          timeColor = "text-red-600";
        }
        
        const formatted = date.toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
        
        return (
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-gray-500" />
            <span className={timeColor}>{formatted}</span>
          </div>
        );
      } catch (error) {
        return (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Calendar className="h-4 w-4" />
            <span className="italic">Invalid date</span>
          </div>
        );
      }
    },
  },
  {
    accessorKey: "createdAt",
    header: "Created At",
    cell: ({ row }) => {
      const createdAt = row.getValue("createdAt") as string;
      
      try {
        const date = new Date(createdAt);
        const formatted = date.toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        });
        
        return (
          <div className="text-sm text-gray-600">
            {formatted}
          </div>
        );
      } catch (error) {
        return (
          <div className="text-sm text-gray-500 italic">
            Invalid date
          </div>
        );
      }
    },
  },
];

// Create a memoized version that includes actions
export const createColumns = (onAdminUpdated: () => void): ColumnDef<Admin>[] => [
  ...baseColumns,
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => {
      const admin = row.original;
      return <AdminActionCell admin={admin} onAdminUpdated={onAdminUpdated} />;
    },
  },
];