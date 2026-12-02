"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import {
  Calendar,
  FileText,
  Eye,
  EyeOff,
  Tag,
} from "lucide-react";
import { BlogActionCell } from "@/components/blog-action-cell";
import { BlogCategory } from "../blogCategories/columns";

export interface Blog {
  id: string;
  title: string;
  content: string;
  tags: string[];
  status: "published" | "draft";
  category: {
    id: string;
    title: string;
  };
  createdAt: string;
  updatedAt: string;
}

export const baseColumns: ColumnDef<Blog>[] = [
  {
    accessorKey: "title",
    header: "Title",
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <FileText className="h-4 w-4 text-gray-500" />
        <span className="font-medium line-clamp-1">{row.getValue("title")}</span>
      </div>
    ),
  },
  {
    accessorKey: "category",
    header: "Category",
    cell: ({ row }) => {
      const category = row.getValue("category") as { title: string };
      return (
        <div className="flex items-center gap-2">
          <Tag className="h-4 w-4 text-gray-500" />
          <span>{category?.title || "Uncategorized"}</span>
        </div>
      );
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as string;
      const isPublished = status === "published";
      
      return (
        <Badge 
          variant={isPublished ? "default" : "secondary"}
          className={`flex items-center gap-1 w-24 justify-center ${
            isPublished 
              ? "bg-green-100 text-green-800 hover:bg-green-100" 
              : "bg-gray-100 text-gray-800 hover:bg-gray-100"
          }`}
        >
          {isPublished ? (
            <>
              <Eye className="h-3 w-3" />
              Published
            </>
          ) : (
            <>
              <EyeOff className="h-3 w-3" />
              Draft
            </>
          )}
        </Badge>
      );
    },
  },
  {
    accessorKey: "tags",
    header: "Tags",
    cell: ({ row }) => {
      const tags = row.getValue("tags") as string[];
      return (
        <div className="flex flex-wrap gap-1">
          {tags?.slice(0, 2).map((tag, index) => (
            <Badge key={index} variant="outline" className="text-xs">
              {tag}
            </Badge>
          ))}
          {tags && tags.length > 2 && (
            <Badge variant="secondary" className="text-xs">
              +{tags.length - 2}
            </Badge>
          )}
        </div>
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

export const createColumns = (
  onBlogUpdated: () => void,
  categories: BlogCategory[] = []
): ColumnDef<Blog>[] => [
  ...baseColumns,
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => {
      const blog = row.original;
      return <BlogActionCell blog={blog} onBlogUpdated={onBlogUpdated} categories={categories} />;
    },
  },
];