"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import {
  UserCheck,
  UserX,
  Calendar,
  Tag,
} from "lucide-react";
import { BlogCategoryActionCell } from "@/components/blog-category-action-cell";

export interface BlogCategory {
  id: string;
  title: string;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
}

export const baseColumns: ColumnDef<BlogCategory>[] = [
  {
    accessorKey: "title",
    header: "Title",
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <Tag className="h-4 w-4 text-gray-500" />
        <span className="font-medium">{row.getValue("title")}</span>
      </div>
    ),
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
              ? "bg-green-100 text-green-800 hover:bg-green-100" 
              : "bg-gray-100 text-gray-800 hover:bg-gray-100"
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
    accessorKey: "createdAt",
    header: "Created At",
    cell: ({ row }) => {
      const date = new Date(row.getValue("createdAt"));
      const formatted = date.toLocaleDateString("en-US", {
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
  {
    accessorKey: "updatedAt",
    header: "Updated At",
    cell: ({ row }) => {
      const date = new Date(row.getValue("updatedAt"));
      const formatted = date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
      
      return <div className="text-sm text-gray-600">{formatted}</div>;
    },
  },
];

export const createColumns = (onCategoryUpdated: () => void): ColumnDef<BlogCategory>[] => [
  ...baseColumns,
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => {
      const category = row.original;
      return <BlogCategoryActionCell category={category} onCategoryUpdated={onCategoryUpdated} />;
    },
  },
];