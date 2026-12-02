"use client";
import { API_BASE_URL, API_ORIGIN } from "@/lib/config";
import { useState } from "react";
import { useAuth } from "@/contexts/authContext";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Save, Loader2 } from "lucide-react";

const editFormSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters"),
  is_active: z.boolean().default(true),
});

interface BlogCategory {
  id: string;
  title: string;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
}

interface EditBlogCategorySheetProps {
  category: BlogCategory;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCategoryUpdated: () => void;
}

export function EditBlogCategorySheet({ 
  category, 
  open, 
  onOpenChange, 
  onCategoryUpdated 
}: EditBlogCategorySheetProps) {
  const { auth } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const form = useForm({
    resolver: zodResolver(editFormSchema),
    defaultValues: {
      title: category.title,
      is_active: category.is_active,
    },
  });

  const onSubmit = async (values: any) => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const accessToken = auth.accessToken;
      if (!accessToken) throw new Error("No authentication token found");

      const endpoint = `${API_BASE_URL}/blog-categories/${category.id}`;

      const jsonData = {
        title: values.title,
        is_active: values.is_active,
      };

      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: {
          "Authorization": `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(jsonData),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setSuccess("Category updated successfully!");
        onCategoryUpdated();
        
        setTimeout(() => {
          onOpenChange(false);
        }, 1000);
      } else {
        if (data.errorMessages) {
          const errorDetails = data.errorMessages.map((err: any) => 
            `${err.path}: ${err.message}`
          ).join(', ');
          throw new Error(`Validation error: ${errorDetails}`);
        }
        throw new Error(data.message || `Failed to update category: ${res.status}`);
      }

    } catch (err: any) {
      setError(err.message || "Failed to update category");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    form.reset({
      title: category.title,
      is_active: category.is_active,
    });
    setError("");
    setSuccess("");
  };

  return (
    <Sheet open={open} onOpenChange={(newOpen) => {
      if (!newOpen) resetForm();
      onOpenChange(newOpen);
    }}>
      <SheetContent className="sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Edit Blog Category</SheetTitle>
          <SheetDescription>
            Update category information and status
          </SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 mt-6">
            {/* Title Field */}
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title *</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter category title" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Status Switch */}
            <FormField
              control={form.control}
              name="is_active"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Active Status</FormLabel>
                    <FormDescription>
                      {field.value 
                        ? "Category will be visible and usable"
                        : "Category will be hidden and inactive"
                      }
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Error and Success Messages */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            {success && (
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
                {success}
              </div>
            )}

            {/* Form Actions */}
            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onOpenChange(false);
                  resetForm();
                }}
                className="flex-1"
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="flex-1"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}