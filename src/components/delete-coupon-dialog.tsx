
"use client";

import { API_BASE_URL } from "@/lib/config";
import { useState } from "react";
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
import { useAuth } from "@/contexts/authContext";

interface Coupon {
  id: string;
  code: string;
  type: "fixed" | "percentage";
  value: number;
}

interface DeleteCouponDialogProps {
  coupon: Coupon;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCouponDeleted: () => void;
}

const BASE_URL = API_BASE_URL;

export function DeleteCouponDialog({
  coupon,
  open,
  onOpenChange,
  onCouponDeleted,
}: DeleteCouponDialogProps) {
  const [loading, setLoading] = useState(false);
  const { auth } = useAuth();

  const handleDelete = async () => {
    setLoading(true);

    try {
      const accessToken = auth.accessToken;
      if (!accessToken) {
        throw new Error("No authentication token found");
      }

      const response = await fetch(`${BASE_URL}/coupons/${coupon.id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `Failed to delete coupon: ${response.status}`);
      }

      if (data.success) {
        onCouponDeleted();
        onOpenChange(false);
        alert("Coupon deleted successfully!");
      } else {
        throw new Error(data.message || "Failed to delete coupon");
      }
    } catch (err) {
      
        alert("Failed to delete coupon!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete the coupon{" "}
            <strong className="font-semibold">{coupon.code}</strong> (
            {coupon.type === "fixed" ? `$${coupon.value}` : `${coupon.value}%`} discount).
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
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
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}