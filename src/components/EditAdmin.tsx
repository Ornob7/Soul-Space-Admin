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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { Upload, Save, Loader2 } from "lucide-react";

const editFormSchema = z.object({
  first_name: z.string().min(2, "First name must be at least 2 characters"),
  last_name: z.string().min(2, "Last name must be at least 2 characters"),
  is_active: z.boolean().default(true),
});

interface Admin {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  is_active: boolean;
  avatar: string | null;
}

interface EditAdminSheetProps {
  admin: Admin;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdminUpdated: () => void;
}

export function EditAdminSheet({ admin, open, onOpenChange, onAdminUpdated }: EditAdminSheetProps) {
  const { auth } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState(admin.avatar || "");

  const form = useForm({
    resolver: zodResolver(editFormSchema),
    defaultValues: {
      first_name: admin.first_name,
      last_name: admin.last_name,
      is_active: admin.is_active,
    },
  });

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError("Please select an image file");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size should be less than 5MB");
      return;
    }

    setAvatarFile(file);
    
    const reader = new FileReader();
    reader.onload = (e) => {
      setAvatarPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const onSubmit = async (values: any) => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const accessToken = auth.accessToken;
      if (!accessToken) throw new Error("No authentication token found");

      const endpoint = `${API_BASE_URL}/admins/${admin.id}`;

      let res: Response;
      
      if (avatarFile) {
        // Use FormData when avatar is included
        const formData = new FormData();
        formData.append("first_name", values.first_name);
        formData.append("last_name", values.last_name);
        formData.append("is_active", values.is_active.toString());
        formData.append("avatar", avatarFile);

        res = await fetch(endpoint, {
          method: "PATCH",
          headers: { "Authorization": `Bearer ${accessToken}` },
          body: formData,
        });
      } else {
        // Use JSON when no avatar file
        const jsonData = {
          first_name: values.first_name,
          last_name: values.last_name,
          is_active: values.is_active,
        };

        res = await fetch(endpoint, {
          method: "PATCH",
          headers: {
            "Authorization": `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(jsonData),
        });
      }

      const data = await res.json();

      if (res.ok && data.success) {
        setSuccess("Admin updated successfully!");
        onAdminUpdated();
        setTimeout(() => {
          onOpenChange(false);
          setAvatarFile(null);
          setAvatarPreview("");
        }, 1000);
      } else {
        if (data.errorMessages) {
          const errorDetails = data.errorMessages.map((err: any) => 
            `${err.path}: ${err.message}`
          ).join(', ');
          throw new Error(`Validation error: ${errorDetails}`);
        }
        throw new Error(data.message || `Failed to update admin: ${res.status}`);
      }

    } catch (err: any) {
      setError(err.message || "Failed to update admin");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    form.reset();
    setAvatarFile(null);
    setAvatarPreview("");
    setError("");
    setSuccess("");
  };

  const initials = `${admin.first_name[0]}${admin.last_name[0]}`.toUpperCase();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Edit Admin</SheetTitle>
          <SheetDescription>Update admin information and status</SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 mt-6">
            {/* Avatar Upload */}
            <div className="flex flex-col items-center gap-4">
              <Avatar className="h-24 w-24 border-2 border-gray-200">
                {avatarPreview ? (
                  <AvatarImage src={avatarPreview} alt="Avatar preview" />
                ) : admin.avatar ? (
                  <AvatarImage src={admin.avatar} alt={`${admin.first_name} ${admin.last_name}`} />
                ) : null}
                <AvatarFallback className="bg-blue-100 text-blue-600 text-lg">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="text-center">
                <Input
                  id="edit-avatar"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
                <label htmlFor="edit-avatar">
                  <Button type="button" variant="outline" className="cursor-pointer">
                    <Upload className="h-4 w-4 mr-2" />
                    Change Avatar
                  </Button>
                </label>
                <p className="text-xs text-gray-500 mt-2">PNG, JPG, JPEG up to 5MB</p>
              </div>
            </div>

            {/* Email (readonly) */}
            <div className="space-y-2">
              <FormLabel>Email</FormLabel>
              <Input value={admin.email} disabled className="bg-gray-50" />
              <FormDescription>Email address cannot be changed</FormDescription>
            </div>

            {/* Name Fields */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="first_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="First name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="last_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="Last name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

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
                        ? "Admin can login and access the system"
                        : "Admin cannot login to the system"
                      }
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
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
              <Button type="submit" disabled={loading} className="flex-1">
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