"use client";
import { API_BASE_URL, S3_BUCKET, S3_REGION } from "@/lib/config";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/authContext";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Eye, EyeOff, Upload, UserPlus, ArrowLeft, Image as ImageIcon, Search, Check, X, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";
import { ScrollArea } from "@/components/ui/scroll-area";
import Image from "next/image";

const BASE_URL = API_BASE_URL;

// AWS S3 Configuration for media
const AWS_REGION = S3_REGION;
const AWS_S3_BUCKET = S3_BUCKET;
const AWS_S3_BASE_URL = `https://${AWS_S3_BUCKET}.s3.${AWS_REGION}.amazonaws.com`;

// Form validation schema
const formSchema = z.object({
  first_name: z.string().min(2, "First name must be at least 2 characters"),
  last_name: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.string().min(1, "Please select a role"),
});

// Media interface
interface Media {
  id: string;
  file_name: string;
  url: string;
  file_type: string;
  file_size: number;
  createdAt: string;
}

interface MediaApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: Media[];
  meta: any;
}

interface Role {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  permissions: Array<{
    id: string;
    name: string;
    createdAt: string;
    updatedAt: string;
  }>;
}

interface RolesResponse {
  statusCode: number;
  success: boolean;
  message: string;
  meta: {
    total: number;
    page: number;
    limit: number;
  };
  data: Role[];
}

// Get S3 URL for media
const getS3Url = (url: string): string => {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return encodeURI(url);
  }
  const key = url.startsWith("/") ? url.substring(1) : url;
  return `${AWS_S3_BASE_URL}/${encodeURIComponent(key)}`;
};

export default function AddAdminPage() {
  const {
    auth,
    getPermissionNames
  } = useAuth();

  const permissionNames = getPermissionNames();
  const { loading: authLoading } = useAuthGuard();
  const router = useRouter();
  
  const [roles, setRoles] = useState<Role[]>([]);
  const [medias, setMedias] = useState<Media[]>([]);
  const [loading, setLoading] = useState(false);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [mediasLoading, setMediasLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showMediaSelector, setShowMediaSelector] = useState(false);
  const [mediaSearchTerm, setMediaSearchTerm] = useState("");
  const [selectedAvatarUrl, setSelectedAvatarUrl] = useState<string>("");

  // Initialize form
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      email: "",
      password: "",
      role: "",
    },
  });

  // Fetch roles
  const fetchRoles = async () => {
    try {
      setRolesLoading(true);
      const accessToken = auth.accessToken;

      const res = await fetch(
        `${BASE_URL}/roles`,
        {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!res.ok) {
        throw new Error(`Failed to fetch roles: ${res.status}`);
      }

      const data: RolesResponse = await res.json();

      if (data.success) {
        setRoles(data.data);
      } else {
        throw new Error(data.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch roles");
    } finally {
      setRolesLoading(false);
    }
  };

  // Fetch medias for avatar selection
  const fetchMedias = async () => {
    try {
      setMediasLoading(true);
      const accessToken = auth.accessToken;

      const response = await fetch(`${BASE_URL}/medias?limit=100`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const result: MediaApiResponse = await response.json();
        if (result.success) {
          setMedias(result.data);
        }
      }
    } catch (err) {
      console.error("Failed to fetch medias:", err);
    } finally {
      setMediasLoading(false);
    }
  };

  useEffect(() => {
    if (auth.accessToken && !authLoading) {
      fetchRoles();
      fetchMedias();
    }
  }, [auth.accessToken, authLoading]);

  // Handle media selection
  const handleMediaSelect = (url: string) => {
    setSelectedAvatarUrl(url); // Store the original uploads/... URL
    setShowMediaSelector(false);
  };

  // Filter image medias
  const getImageMedias = () => {
    return medias.filter(mediaItem => {
      if (!mediaItem || !mediaItem.file_type) return false;
      const isImage = mediaItem.file_type.startsWith("image/");
      const matchesSearch = !mediaSearchTerm || 
        (mediaItem.file_name && mediaItem.file_name.toLowerCase().includes(mediaSearchTerm.toLowerCase())) ||
        (mediaItem.url && mediaItem.url.toLowerCase().includes(mediaSearchTerm.toLowerCase()));
      return isImage && matchesSearch;
    });
  };

  // Handle form submission
  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();
      
      // Append form fields
      formData.append("first_name", values.first_name);
      formData.append("last_name", values.last_name);
      formData.append("email", values.email);
      formData.append("password", values.password);
      formData.append("role", values.role);
      
      // Append avatar URL if selected (using the original uploads/... URL)
      if (selectedAvatarUrl) {
        formData.append("avatar", selectedAvatarUrl);
      }

      const accessToken = auth.accessToken;

      const res = await fetch(
        `${BASE_URL}/admins/add`,
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${accessToken}`,
            // Don't set Content-Type for FormData, browser will set it with boundary
          },
          body: formData,
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || `Failed to create admin: ${res.status}`);
      }

      if (data.success) {
        setSuccess("Admin created successfully!");
        form.reset();
        setSelectedAvatarUrl("");
        
        // Redirect to admins list after 2 seconds
        setTimeout(() => {
          router.push("/dashboard/Admins");
        }, 2000);
      } else {
        throw new Error(data.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create admin");
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if(!permissionNames.includes("create_admin") )
  {return (
    <div className="bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-lg shadow-sm p-4 mb-6">
      <div className="flex items-start">
        <div className="flex-shrink-0 pt-0.5">
          <AlertTriangle className="h-5 w-5 text-red-500" />
        </div>
        <div className="ml-3 flex-1">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-red-800">
              Permission Required
            </h3>
          </div>
          <div className="mt-1">
            <p className="text-sm text-red-700">
              <span className="font-medium">You don't have the authority to create Admin!</span>
              <br />
              <span className="text-red-600">
                Please contact Super Admin for access privileges.
              </span>
            </p>
            <div className="mt-2 flex items-center space-x-2">
              <div className="flex-1 h-px bg-red-200"></div>
              <span className="text-xs text-red-500 font-medium">ADMIN ACCESS ONLY</span>
              <div className="flex-1 h-px bg-red-200"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/dashboard/Admins/">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Add New Admin</h1>
          <p className="text-gray-600 mt-2">
            Create a new admin user with specific role and permissions
          </p>
        </div>
      </div>

      {/* Main Form */}
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Admin Information
          </CardTitle>
          <CardDescription>
            Fill in the details below to create a new admin user
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Avatar Selection - UPDATED */}
              <div className="flex flex-col items-center gap-4 mb-6">
                <Avatar className="h-24 w-24 border-2 border-gray-300">
                  {selectedAvatarUrl ? (
                    <AvatarImage 
                      src={getS3Url(selectedAvatarUrl)} 
                      alt="Avatar preview" 
                    />
                  ) : null}
                  <AvatarFallback className="bg-blue-100 text-blue-600 text-lg">
                    <UserPlus className="h-8 w-8" />
                  </AvatarFallback>
                </Avatar>
                <div className="text-center space-y-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="cursor-pointer"
                    onClick={() => setShowMediaSelector(true)}
                  >
                    <ImageIcon className="h-4 w-4 mr-2" />
                    {selectedAvatarUrl ? "Change Avatar" : "Select from Media Library"}
                  </Button>
                  {selectedAvatarUrl && (
                    <div className="flex items-center justify-center gap-2">
                      <p className="text-xs text-gray-500 truncate max-w-xs">
                        {medias.find(m => m.url === selectedAvatarUrl)?.file_name || "Selected"}
                      </p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedAvatarUrl("")}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                  <p className="text-xs text-gray-500">
                    Select an image from your media library
                  </p>
                </div>
              </div>

              {/* Name Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="first_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter first name" {...field} />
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
                        <Input placeholder="Enter last name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Email */}
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email *</FormLabel>
                    <FormControl>
                      <Input 
                        type="email" 
                        placeholder="Enter email address" 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Password */}
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password *</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter password"
                          {...field}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Role Selection */}
              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Role *</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                      disabled={rolesLoading}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a role" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {rolesLoading ? (
                          <SelectItem value="loading" disabled>
                            Loading roles...
                          </SelectItem>
                        ) : roles.length > 0 ? (
                          roles.map((role) => (
                            <SelectItem key={role.id} value={role.id}>
                              {role.name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="no-roles" disabled>
                            No roles available
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Error and Success Messages */}
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}

              {success && (
                <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
                  {success}
                </div>
              )}

              {/* Form Actions */}
              <div className="flex gap-4 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push("/dashboard/Admins")}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={loading || rolesLoading}
                  className="flex-1"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Creating...
                    </>
                  ) : (
                    "Create Admin"
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Media Selector Modal */}
      <Dialog open={showMediaSelector} onOpenChange={setShowMediaSelector}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Select Avatar</DialogTitle>
            <DialogDescription>
              Choose an image from your media library
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search images..."
                value={mediaSearchTerm}
                onChange={(e) => setMediaSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <ScrollArea className="h-[400px]">
              {mediasLoading ? (
                <div className="flex justify-center items-center h-64">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : getImageMedias().length === 0 ? (
                <div className="text-center py-12">
                  <ImageIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">No images found</h3>
                  <p className="text-muted-foreground">
                    {mediaSearchTerm ? "No images match your search" : "No images in your media library"}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 p-1">
                  {getImageMedias().map((mediaItem) => {
                    const imageUrl = getS3Url(mediaItem.url);
                    const fileName = mediaItem.file_name || "Unnamed";
                    const isSelected = selectedAvatarUrl === mediaItem.url;
                    
                    return (
                      <div
                        key={mediaItem.id}
                        className={`relative h-48 rounded-lg overflow-hidden border-2 cursor-pointer transition-all hover:scale-[1.02] ${
                          isSelected 
                            ? "border-primary ring-2 ring-primary/20" 
                            : "border-transparent hover:border-primary/50"
                        }`}
                        onClick={() => handleMediaSelect(mediaItem.url)}
                      >
                        {imageUrl ? (
                          <Image
                            src={imageUrl}
                            alt={fileName}
                            fill
                            className="object-cover"
                            sizes="(max-width: 200px) 100vw, 200px"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.style.display = 'none';
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-muted">
                            <ImageIcon className="h-12 w-12 text-muted-foreground" />
                          </div>
                        )}
                        
                        {isSelected && (
                          <div className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full p-1">
                            <Check className="h-4 w-4" />
                          </div>
                        )}
                        
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3">
                          <span className="text-sm text-white font-medium block truncate">
                            {fileName}
                          </span>
                          <span className="text-xs text-white/80 block">
                            {mediaItem.file_type.split('/')[1]?.toUpperCase() || 'IMAGE'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowMediaSelector(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                setSelectedAvatarUrl("");
                setShowMediaSelector(false);
              }}
              variant="destructive"
            >
              Clear Selection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Role Permissions Info */}
      {roles.length > 0 && (
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle>Available Roles & Permissions</CardTitle>
            <CardDescription>
              Overview of permissions for each role
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {roles.map((role) => (
                <div key={role.id} className="border rounded-lg p-4">
                  <h4 className="font-semibold mb-2 capitalize">
                    {role.name.replace(/_/g, ' ')}
                  </h4>
                  <div className="flex flex-wrap gap-1">
                    {role.permissions.slice(0, 5).map((permission) => (
                      <span
                        key={permission.id}
                        className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded"
                      >
                        {permission.name.replace(/_/g, ' ')}
                      </span>
                    ))}
                    {role.permissions.length > 5 && (
                      <span className="text-gray-500 text-xs">
                        +{role.permissions.length - 5} more
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}