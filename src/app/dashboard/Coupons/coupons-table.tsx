"use client";

import { API_BASE_URL, API_ORIGIN } from "@/lib/config";
import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Edit, Trash2, RefreshCw } from "lucide-react";
import { format } from "date-fns";
import { EditCouponModal } from "@/components/edit-coupon-modal";
import { DeleteCouponDialog } from "@/components/delete-coupon-dialog";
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

interface CouponsTableProps {
  coupons: Coupon[];
  loading: boolean;
  error: string;
  onRefresh: () => void;
  onCouponUpdated: () => void;
  onCouponDeleted: () => void;
}

export function CouponsTable({
  coupons,
  loading,
  error,
  onRefresh,
  onCouponUpdated,
  onCouponDeleted,
}: CouponsTableProps) {
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [deletingCoupon, setDeletingCoupon] = useState<Coupon | null>(null);
  const { auth, getPermissionNames } = useAuth();

  const permissionNames = getPermissionNames();
  const { loading: authLoading } = useAuthGuard();

  const handleToggleActive = async (coupon: Coupon) => {
    try {
      const accessToken = auth.accessToken;

      if (!accessToken) {
        throw new Error("No authentication token found");
      }

      const response = await fetch(
        `${API_BASE_URL}/coupons/${coupon.id}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            is_active: !coupon.is_active,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to update coupon status");
      }

      onCouponUpdated();
    } catch (error) {
      console.error("Error toggling coupon status:", error);
    }
  };

  if (loading) {
    return (
      <div className="rounded-lg border">
        <div className="p-8 text-center">
          <div className="inline-flex items-center gap-2">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            <span>Loading coupons...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6">
        <div className="text-center space-y-3">
          <p className="text-red-600 font-medium">{error}</p>
          <Button onClick={onRefresh} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Value</TableHead>
              <TableHead>Max Uses</TableHead>
              <TableHead>Expiry Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {coupons.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="text-center py-8 text-gray-500"
                >
                  No coupons found. Create your first coupon to get started.
                </TableCell>
              </TableRow>
            ) : (
              coupons.map((coupon) => (
                <TableRow key={coupon.id}>
                  <TableCell className="font-mono font-bold">
                    {coupon.code}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        coupon.type === "fixed"
                          ? "bg-blue-50 text-blue-700 border-blue-200"
                          : "bg-purple-50 text-purple-700 border-purple-200"
                      }
                    >
                      {coupon.type}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">
                      {coupon.type === "fixed" ? "$" : ""}
                      {coupon.value}
                      {coupon.type === "percentage" ? "%" : ""}
                    </div>
                  </TableCell>
                  <TableCell>{coupon.max_redemptions}</TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {format(new Date(coupon.expiry_date), "MMM dd, yyyy")}
                      <div className="text-xs text-gray-500">
                        {new Date(coupon.expiry_date) < new Date()
                          ? "Expired"
                          : "Active"}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={coupon.is_active}
                        onCheckedChange={() => handleToggleActive(coupon)}
                      />
                      <Badge
                        variant="outline"
                        className={
                          coupon.is_active
                            ? "bg-green-50 text-green-700 border-green-200"
                            : "bg-gray-50 text-gray-700 border-gray-200"
                        }
                      >
                        {coupon.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-gray-500">
                    {format(new Date(coupon.createdAt), "MMM dd, yyyy")}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {permissionNames.includes("update_coupon") && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingCoupon(coupon)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      )}
                      {permissionNames.includes("delete_coupon") && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={() => setDeletingCoupon(coupon)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Edit Modal */}
      {editingCoupon && (
        <EditCouponModal
          coupon={editingCoupon}
          open={!!editingCoupon}
          onOpenChange={(open) => !open && setEditingCoupon(null)}
          onCouponUpdated={() => {
            setEditingCoupon(null);
            onCouponUpdated();
          }}
        />
      )}

      {/* Delete Dialog */}
      {deletingCoupon && (
        <DeleteCouponDialog
          coupon={deletingCoupon}
          open={!!deletingCoupon}
          onOpenChange={(open) => !open && setDeletingCoupon(null)}
          onCouponDeleted={() => {
            setDeletingCoupon(null);
            onCouponDeleted();
          }}
        />
      )}
    </>
  );
}
