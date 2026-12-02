"use client";

import { API_BASE_URL } from "@/lib/config";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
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
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/authContext";

interface CreateCouponModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCouponCreated: () => void;
}

const BASE_URL = API_BASE_URL;

export function CreateCouponModal({
  open,
  onOpenChange,
  onCouponCreated,
}: CreateCouponModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { auth } = useAuth();
  const [formData, setFormData] = useState({
    code: "",
    type: "fixed" as "fixed" | "percentage",
    value: 0,
    max_redemptions: 1,
    expiry_date: new Date(),
    is_active: true,
  });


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

      const response = await fetch(`${BASE_URL}/coupons`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `Failed to create coupon: ${response.status}`);
      }

      if (data.success) {
        onCouponCreated();
        resetForm();
      } else {
        throw new Error(data.message || "Failed to create coupon");
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to create coupon";
      setError(errorMessage);
      
        alert("Failed to create coupon!");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      code: "",
      type: "fixed",
      value: 0,
      max_redemptions: 1,
      expiry_date: new Date(new Date().setMonth(new Date().getMonth() + 1)), // Default to 1 month from now
      is_active: true,
    });
    setError("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Create New Coupon</DialogTitle>
          <DialogDescription>
            Create a new discount coupon for your customers
          </DialogDescription>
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
            <p className="text-xs text-gray-500">
              Enter a unique coupon code (will be converted to uppercase)
            </p>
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
                placeholder={formData.type === "fixed" ? "e.g., 10" : "e.g., 15"}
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
              placeholder="e.g., 100"
              value={formData.max_redemptions}
              onChange={(e) =>
                setFormData({ ...formData, max_redemptions: parseInt(e.target.value) })
              }
              required
            />
            <p className="text-xs text-gray-500">
              Maximum number of times this coupon can be used
            </p>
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
            <input
              type="checkbox"
              id="is_active"
              checked={formData.is_active}
              onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
              className="h-4 w-4 rounded border-gray-300"
            />
            <Label htmlFor="is_active" className="text-sm font-medium leading-none">
              Activate coupon immediately
            </Label>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onOpenChange(false);
                resetForm();
              }}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Creating...
                </>
              ) : (
                "Create Coupon"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}