"use client";
import { API_BASE_URL } from "@/lib/config";
import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/authContext";
import { DataTable } from "./data-table";
import { createColumns, Admin } from "./columns";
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
  data: Admin[];
}

export default function AdminsPage() {
  const { auth } = useAuth();
  const { loading: authLoading } = useAuthGuard();
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  console.log("🔁 AdminsPage rendering, loading:", loading, "admins count:", admins.length);

  // Use useCallback with proper dependencies
  const fetchAdmins = useCallback(async () => {
    console.log("🔄 fetchAdmins called");
    
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        console.log("❌ No access token");
        setError("No authentication token found");
        return;
      }

      console.log("📡 Fetching admins from API...");
      const res = await fetch(
        `${API_BASE_URL}/admins`,
        {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      console.log("📥 API response status:", res.status);

      if (!res.ok) {
        throw new Error(`Failed to fetch admins: ${res.status}`);
      }

      const data: ApiResponse = await res.json();
      console.log("✅ API response data success:", data.success, "admins count:", data.data?.length);

      if (data.success) {
        console.log("📊 Setting admins state with", data.data.length, "admins");
        setAdmins(data.data || []);
      } else {
        throw new Error(data.message);
      }
    } catch (err) {
      console.error("❌ Fetch admins error:", err);
      setError(err instanceof Error ? err.message : "Failed to fetch admins");
    } finally {
      console.log("🏁 Setting loading to false");
      setLoading(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    console.log("🎯 useEffect triggered, authLoading:", authLoading, "has accessToken:", !!auth.accessToken);
    if (auth.accessToken && !authLoading) {
      console.log("🚀 Initial fetchAdmins call");
      fetchAdmins();
    }
  }, [auth.accessToken, authLoading, fetchAdmins]);

  // Create columns - but let's be careful about re-creating on every render
  const columns = createColumns(fetchAdmins);
  console.log("📋 Columns created");

  if (authLoading) {
    console.log("⏳ Auth loading...");
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  console.log("🎨 Rendering main content");
  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Admin Users</h1>
          <p className="text-gray-600 mt-2">
            Manage and view all admin users in the system
          </p>
        </div>
        <Button onClick={fetchAdmins} disabled={loading}>
          {loading ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      {/* Data Table */}
      <DataTable
        columns={columns}
        data={admins}
        loading={loading}
        error={error}
        onRefresh={fetchAdmins}
      />
    </div>
  );
}