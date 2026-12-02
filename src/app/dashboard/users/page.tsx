"use client";
import { API_BASE_URL } from "@/lib/config";
import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/authContext";
import { DataTable } from "./data-table";
import { createColumns, User } from "./columns";
import { Button } from "@/components/ui/button";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";

interface ApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  meta: {
    page: number;
    limit: number;
    total: number;
  };
  data: User[];
}

export default function UsersPage() {
  const { auth } = useAuth();
  const { loading: authLoading } = useAuthGuard();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      const res = await fetch(
        `${API_BASE_URL}/users`,
        {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!res.ok) {
        throw new Error(`Failed to fetch users: ${res.status}`);
      }

      const data: ApiResponse = await res.json();

      if (data.success) {
        setUsers(data.data || []);
      } else {
        throw new Error(data.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch users");
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    if (auth.accessToken && !authLoading) {
      fetchUsers();
    }
  }, [auth.accessToken, authLoading, fetchUsers]);

  const columns = useMemo(() => createColumns(fetchUsers), [fetchUsers]);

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
          <h1 className="text-3xl font-bold tracking-tight">Users</h1>
          <p className="text-gray-600 mt-2">
            Manage and view all users in the system
          </p>
        </div>
        <Button onClick={fetchUsers} variant="outline" disabled={loading}>
          {loading ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      {/* Data Table */}
      <DataTable
        columns={columns}
        data={users}
        loading={loading}
        error={error}
        onRefresh={fetchUsers}
      />
    </div>
  );
}