"use client";

import { API_BASE_URL } from "@/lib/config";
import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/authContext";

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

interface EditCouponModalProps {
  coupon: Coupon;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCouponUpdated: () => void;
}

const BASE_URL = API_BASE_URL;

export function EditCouponModal({
  coupon,
  open,
  onOpenChange,
  onCouponUpdated,
}: EditCouponModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
   const { auth } = useAuth();
  const [formData, setFormData] = useState<{
    code: string;
    type: "fixed" | "percentage";
    value: number;
    max_redemptions: number;
    expiry_date: Date;
    is_active: boolean;
  }>({
    code: "",
    type: "fixed",
    value: 0,
    max_redemptions: 1,
    expiry_date: new Date(),
    is_active: true,
  });


  useEffect(() => {
    if (coupon) {
      setFormData({
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        max_redemptions: coupon.max_redemptions,
        expiry_date: new Date(coupon.expiry_date),
        is_active: coupon.is_active,
      });
    }
  }, [coupon]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const accessToken = auth.accessToken;
      if (!accessToken) {
        throw new Error("No authentication token found");
      }

      // Validate form
      if (!formData.code.trim()) {
        throw new Error("Coupon code is required");
      }
      if (formData.value <= 0) {
        throw new Error("Value must be greater than 0");
      }
      if (formData.max_redemptions <= 0) {
        throw new Error("Max redemptions must be greater than 0");
      }
      if (formData.type === "percentage" && formData.value > 100) {
        throw new Error("Percentage value cannot exceed 100");
      }

      const payload = {
        code: formData.code.toUpperCase(),
        type: formData.type,
        value: formData.value,
        max_redemptions: formData.max_redemptions,
        expiry_date: formData.expiry_date.toISOString(),
        is_active: formData.is_active,
      };

      const response = await fetch(`${BASE_URL}/coupons/${coupon.id}`, {
        method: "PATCH",
        headers: {
          "Authorization": `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `Failed to update coupon: ${response.status}`);
      }

      if (data.success) {
        onCouponUpdated();
        onOpenChange(false);
        
        alert("Coupon updated successfully!");
      } else {
        throw new Error(data.message || "Failed to update coupon");
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to update coupon";
      setError(errorMessage);
      
        alert("Error updating coupon!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Edit Coupon: {coupon.code}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="code">Coupon Code *</Label>
            <Input
              id="code"
              placeholder="e.g., CH002"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              required
              className="uppercase"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="type">Discount Type *</Label>
              <Select
                value={formData.type}
                onValueChange={(value: "fixed" | "percentage") =>
                  setFormData({ ...formData, type: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fixed">Fixed Amount</SelectItem>
                  <SelectItem value="percentage">Percentage</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="value">
                {formData.type === "fixed" ? "Discount Amount *" : "Percentage *"}
              </Label>
              <Input
                id="value"
                type="number"
                min="0"
                step={formData.type === "percentage" ? "0.1" : "1"}
                value={formData.value || ""}
                onChange={(e) => setFormData({ ...formData, value: parseFloat(e.target.value) })}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="max_redemptions">Max Redemptions *</Label>
            <Input
              id="max_redemptions"
              type="number"
              min="1"
              value={formData.max_redemptions}
              onChange={(e) =>
                setFormData({ ...formData, max_redemptions: parseInt(e.target.value) })
              }
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="expiry_date">Expiry Date *</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !formData.expiry_date && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {formData.expiry_date ? (
                    format(formData.expiry_date, "PPP")
                  ) : (
                    <span>Pick a date</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={formData.expiry_date}
                  onSelect={(date) => date && setFormData({ ...formData, expiry_date: date })}
                  initialFocus
                  disabled={(date) => date < new Date()}
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="flex items-center space-x-2 pt-2">
            <Switch
              id="is_active"
              checked={formData.is_active}
              onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
            />
            <Label htmlFor="is_active" className="text-sm font-medium leading-none">
              Active Status
            </Label>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Updating...
                </>
              ) : (
                "Update Coupon"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}