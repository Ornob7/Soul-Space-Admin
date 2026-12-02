"use client";
import { API_BASE_URL } from "@/lib/config";
import { useState, useEffect, useCallback, useMemo } from "react";
import { useAuth } from "@/contexts/authContext";
import { Button } from "@/components/ui/button";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";
import { DataTable } from "./data-table";
import { BlogCategory, createColumns } from "./columns";
import { CreateBlogCategorySheet } from "@/components/create-blog-category-sheet";

interface ApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  meta: {
    page: number;
    limit: number;
    total: number;
  };
  data: BlogCategory[];
}

export default function BlogCategoriesPage() {
  const { auth, getPermissionNames } = useAuth();

  const permissionNames = getPermissionNames();

  const { loading: authLoading } = useAuthGuard();
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [createSheetOpen, setCreateSheetOpen] = useState(false);

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      const res = await fetch(
        `${API_BASE_URL}/blog-categories`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!res.ok) {
        throw new Error(`Failed to fetch categories: ${res.status}`);
      }

      const data: ApiResponse = await res.json();

      if (data.success) {
        setCategories(data.data || []);
      } else {
        throw new Error(data.message);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch categories"
      );
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    if (auth.accessToken && !authLoading) {
      fetchCategories();
    }
  }, [auth.accessToken, authLoading, fetchCategories]);

  const columns = useMemo(
    () => createColumns(fetchCategories),
    [fetchCategories]
  );

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Blog Categories</h1>
          <p className="text-gray-600 mt-2">
            Manage and organize your blog categories
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={fetchCategories}
            variant="outline"
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh"}
          </Button>
          {permissionNames.includes("create_blog_category") && (
            <Button onClick={() => setCreateSheetOpen(true)}>
              Create Category
            </Button>
          )}
        </div>
      </div>

      {/* Data Table */}
      <DataTable
        columns={columns}
        data={categories}
        loading={loading}
        error={error}
        onRefresh={fetchCategories}
      />

      {/* Create Category Sheet */}
      <CreateBlogCategorySheet
        open={createSheetOpen}
        onOpenChange={setCreateSheetOpen}
        onCategoryCreated={fetchCategories}
      />
    </div>
  );
}
