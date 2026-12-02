"use client";

import { API_BASE_URL } from "@/lib/config";
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Plus, RefreshCw } from "lucide-react";
import { CouponsTable } from "./coupons-table";
import { CreateCouponModal } from "@/components/create-coupon-modal";
import { useAuth } from "@/contexts/authContext";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";

interface Coupon {
  id: string;
  code: string;
  type: "fixed" | "percentage";
  value: number;
  max_redemptions: number;
  expiry_date: string;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
}

interface ApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  meta: {
    total: number;
    page: number;
    limit: number;
  };
  data: Coupon[];
}

const BASE_URL = API_BASE_URL;

export default function CouponsPage() {
  const { auth, getPermissionNames } = useAuth();

  const permissionNames = getPermissionNames();
  const { loading: authLoading } = useAuthGuard();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);

  const fetchCoupons = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      const response = await fetch(`${BASE_URL}/coupons`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch coupons: ${response.status}`);
      }

      const data: ApiResponse = await response.json();

      if (data.success) {
        setCoupons(data.data || []);
      } else {
        throw new Error(data.message);
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to fetch coupons";
      setError(errorMessage);
      alert("Failed to fetch coupons");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons]);

  const handleCouponCreated = () => {
    setShowCreateModal(false);
    fetchCoupons();
    alert("Coupon created successfully");
  };

  const handleCouponUpdated = () => {
    fetchCoupons();
    alert("Coupon updated successfully");
  };

  const handleCouponDeleted = () => {
    fetchCoupons();
    alert("Coupon deleted successfully");
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Coupons</h1>
          <p className="text-gray-600 mt-2">
            Manage discount coupons for your platform
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            onClick={fetchCoupons}
            variant="outline"
            disabled={loading}
            size="sm"
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`}
            />
            {loading ? "Refreshing..." : "Refresh"}
          </Button>
          {permissionNames.includes("create_coupon") && (
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Coupon
            </Button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border p-4">
          <div className="text-sm font-medium text-gray-500">Total Coupons</div>
          <div className="text-2xl font-bold mt-1 text-blue-600">
            {coupons.length}
          </div>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <div className="text-sm font-medium text-gray-500">
            Active Coupons
          </div>
          <div className="text-2xl font-bold mt-1 text-green-600">
            {coupons.filter((c) => c.is_active).length}
          </div>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <div className="text-sm font-medium text-gray-500">
            Fixed Discounts
          </div>
          <div className="text-2xl font-bold mt-1 text-blue-600">
            {coupons.filter((c) => c.type === "fixed").length}
          </div>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <div className="text-sm font-medium text-gray-500">
            Percentage Discounts
          </div>
          <div className="text-2xl font-bold mt-1 text-purple-600">
            {coupons.filter((c) => c.type === "percentage").length}
          </div>
        </div>
      </div>

      {/* Table */}
      <CouponsTable
        coupons={coupons}
        loading={loading}
        error={error}
        onRefresh={fetchCoupons}
        onCouponUpdated={handleCouponUpdated}
        onCouponDeleted={handleCouponDeleted}
      />

      {/* Create Coupon Modal */}
      <CreateCouponModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
        onCouponCreated={handleCouponCreated}
      />
    </div>
  );
}
