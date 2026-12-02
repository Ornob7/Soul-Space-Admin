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
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  User, 
  Mail, 
  Shield, 
  Calendar, 
  CheckCircle, 
  Edit, 
  Save, 
  X, 
  Image as ImageIcon, 
  Search,
  Loader2,
  Key,
  Eye,
  EyeOff
} from "lucide-react";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";
import Image from "next/image";

const BASE_URL = API_BASE_URL;

// AWS S3 Configuration for media
const AWS_REGION = S3_REGION;
const AWS_S3_BUCKET = S3_BUCKET;
const AWS_S3_BASE_URL = `https://${AWS_S3_BUCKET}.s3.${AWS_REGION}.amazonaws.com`;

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

// Profile interface
interface ProfileData {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  is_active: boolean;
  avatar: string | null;
  role: {
    id: string;
    name: string;
  };
}

interface ProfileApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  meta: any;
  data: ProfileData;
}

// Get S3 URL for media
const getS3Url = (url: string | null): string => {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return encodeURI(url);
  }
  const key = url.startsWith("/") ? url.substring(1) : url;
  return `${AWS_S3_BASE_URL}/${encodeURIComponent(key)}`;
};

// Form validation schema
const profileFormSchema = z.object({
  first_name: z.string().min(2, "First name must be at least 2 characters"),
  last_name: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  is_active: z.boolean().default(true),
});

const passwordFormSchema = z.object({
  oldPassword: z.string().min(6, "Current password must be at least 6 characters"),
  newPassword: z.string().min(6, "New password must be at least 6 characters"),
  confirmPassword: z.string().min(6, "Confirm password must be at least 6 characters"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export default function MyProfilePage() {
  const { auth, logout } = useAuth();
  const { loading: authLoading } = useAuthGuard();
  const router = useRouter();
  
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [medias, setMedias] = useState<Media[]>([]);
  const [mediasLoading, setMediasLoading] = useState(false);
  const [showMediaSelector, setShowMediaSelector] = useState(false);
  const [mediaSearchTerm, setMediaSearchTerm] = useState("");
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [selectedAvatarUrl, setSelectedAvatarUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  // Define the form types
type ProfileFormValues = z.infer<typeof profileFormSchema>;
type PasswordFormValues = z.infer<typeof passwordFormSchema>;

  // Profile form
  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema) as any,
    defaultValues: {
      first_name: "",
      last_name: "",
      email: "",
      is_active: true,
    },
  });

  // Password form
   const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordFormSchema) as any,
    defaultValues: {
      oldPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  // Fetch profile data
  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      const response = await fetch(`${BASE_URL}/admin-auth/profile`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch profile: ${response.status}`);
      }

      const result: ProfileApiResponse = await response.json();
      
      if (result.success) {
        setProfile(result.data);
        setSelectedAvatarUrl(result.data.avatar);
        
        // Update form values
        profileForm.reset({
          first_name: result.data.first_name,
          last_name: result.data.last_name,
          email: result.data.email,
          is_active: result.data.is_active,
        });
      } else {
        throw new Error(result.message || "Failed to fetch profile");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load profile");
      console.error("Profile fetch error:", err);
    } finally {
      setLoading(false);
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
      fetchProfile();
      fetchMedias();
    }
  }, [auth.accessToken, authLoading]);

  // Handle media selection
  const handleMediaSelect = (url: string) => {
    setSelectedAvatarUrl(url);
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

  // Handle profile update
  const onProfileSubmit = async (values: z.infer<typeof profileFormSchema>) => {
    try {
      setUpdating(true);
      setError("");
      setSuccess("");

      const accessToken = auth.accessToken;

      // Prepare update data
      const updateData = {
        first_name: values.first_name,
        last_name: values.last_name,
        email: values.email,
        is_active: values.is_active,
        avatar: selectedAvatarUrl, // Send the original uploads/... URL
      };

      const response = await fetch(`${BASE_URL}/admins/update-my-profile`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update profile");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Profile updated successfully!");
        setIsEditing(false);
        fetchProfile(); // Refresh profile data
      } else {
        throw new Error(result.message || "Failed to update profile");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile");
      console.error("Profile update error:", err);
    } finally {
      setUpdating(false);
    }
  };

  // Handle password change
  const onPasswordSubmit = async (values: z.infer<typeof passwordFormSchema>) => {
    try {
      setChangingPassword(true);
      setError("");
      setSuccess("");

      const accessToken = auth.accessToken;

      const response = await fetch(`${BASE_URL}/admin-auth/change-password`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          oldPassword: values.oldPassword,
          newPassword: values.newPassword,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to change password");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Password changed successfully!");
        setShowPasswordForm(false);
        passwordForm.reset();
      } else {
        throw new Error(result.message || "Failed to change password");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to change password");
      console.error("Password change error:", err);
    } finally {
      setChangingPassword(false);
    }
  };

  // Handle cancel edit
  const handleCancelEdit = () => {
    if (profile) {
      profileForm.reset({
        first_name: profile.first_name,
        last_name: profile.last_name,
        email: profile.email,
        is_active: profile.is_active,
      });
      setSelectedAvatarUrl(profile.avatar);
    }
    setIsEditing(false);
    setError("");
    setSuccess("");
  };

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <User className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-700">Profile not found</h2>
          <p className="text-gray-500 mt-2">Unable to load your profile information.</p>
          <Button onClick={fetchProfile} className="mt-4">
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Profile</h1>
          <p className="text-gray-600 mt-2">
            Manage your account information and preferences
          </p>
        </div>
        <div className="flex gap-2">
          {!isEditing ? (
            <Button onClick={() => setIsEditing(true)}>
              <Edit className="h-4 w-4 mr-2" />
              Edit Profile
            </Button>
          ) : (
            <>
              <Button variant="outline" onClick={handleCancelEdit}>
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
              <Button 
                onClick={profileForm.handleSubmit(onProfileSubmit)} 
                disabled={updating}
              >
                {updating ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Save Changes
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          <div className="flex items-center gap-2">
            <X className="h-5 w-5" />
            <span>{error}</span>
          </div>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5" />
            <span>{success}</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Profile Summary */}
        <div className="lg:col-span-1 space-y-6">
          {/* Profile Card */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center space-y-4">
                <div className="relative">
                  <Avatar className="h-32 w-32 border-4 border-white shadow-lg">
                    {selectedAvatarUrl ? (
                      <AvatarImage 
                        src={getS3Url(selectedAvatarUrl)} 
                        alt={`${profile.first_name} ${profile.last_name}`}
                        className="object-cover"
                      />
                    ) : null}
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-3xl">
                      {`${profile.first_name[0]}${profile.last_name[0]}`.toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  
                  {isEditing && (
                    <Button
                      size="sm"
                      className="absolute bottom-0 right-0 rounded-full"
                      onClick={() => setShowMediaSelector(true)}
                    >
                      <ImageIcon className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                
                <div>
                  <h2 className="text-2xl font-bold">
                    {profile.first_name} {profile.last_name}
                  </h2>
                  <p className="text-gray-600 flex items-center justify-center gap-1 mt-1">
                    <Mail className="h-4 w-4" />
                    {profile.email}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 justify-center">
                  <Badge variant="secondary" className="flex items-center gap-1">
                    <Shield className="h-3 w-3" />
                    {profile.role.name.replace(/_/g, ' ').toUpperCase()}
                  </Badge>
                  <Badge variant={profile.is_active ? "default" : "secondary"}>
                    {profile.is_active ? "Active" : "Inactive"}
                  </Badge>
                </div>

                <div className="text-sm text-gray-500 space-y-1">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    <span>Member since: {new Date().toLocaleDateString()}</span>
                  </div>
                  <div>User ID: {profile.id.substring(0, 8)}...</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => setShowPasswordForm(true)}
              >
                <Key className="h-4 w-4 mr-2" />
                Change Password
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
                onClick={logout}
              >
                <X className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Profile Details & Edit Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Profile Information Card */}
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>
                Update your personal information and preferences
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...profileForm}>
                <form className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={profileForm.control}
                      name="first_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>First Name</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              disabled={!isEditing}
                              className={!isEditing ? "bg-gray-50" : ""}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={profileForm.control}
                      name="last_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Last Name</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              disabled={!isEditing}
                              className={!isEditing ? "bg-gray-50" : ""}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={profileForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email Address</FormLabel>
                        <FormControl>
                          <Input 
                            type="email"
                            {...field} 
                            disabled={!isEditing}
                            className={!isEditing ? "bg-gray-50" : ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={profileForm.control}
                    name="is_active"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Account Status</FormLabel>
                          <div className="text-sm text-gray-500">
                            {field.value 
                              ? "Your account is currently active" 
                              : "Your account is currently inactive"
                            }
                          </div>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            disabled={!isEditing}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </form>
              </Form>
            </CardContent>
          </Card>

          {/* Role Information Card */}
          <Card>
            <CardHeader>
              <CardTitle>Role & Permissions</CardTitle>
              <CardDescription>
                Your current role and associated permissions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Shield className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold capitalize">
                      {profile.role.name.replace(/_/g, ' ')}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {profile.role.name === "super_admin" 
                        ? "Full administrative access to all features and settings"
                        : profile.role.name === "admin"
                        ? "Administrative access with specified permissions"
                        : "Limited access based on assigned permissions"
                      }
                    </p>
                  </div>
                </div>
                
                <div className="border-t pt-4">
                  <h4 className="font-medium mb-2">Common Permissions:</h4>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" className="bg-blue-50 dark:text-gray-700">
                      View Dashboard
                    </Badge>
                    <Badge variant="outline" className="bg-blue-50 dark:text-gray-700">
                      Manage Users
                    </Badge>
                    <Badge variant="outline" className="bg-blue-50 dark:text-gray-700">
                      View Reports
                    </Badge>
                    {profile.role.name === "super_admin" && (
                      <>
                        <Badge variant="outline" className="bg-purple-50 text-purple-700">
                          Manage Admins
                        </Badge>
                        <Badge variant="outline" className="bg-purple-50 text-purple-700">
                          System Settings
                        </Badge>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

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
                  <Loader2 className="h-8 w-8 animate-spin" />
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
                            <CheckCircle className="h-4 w-4" />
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
                setSelectedAvatarUrl(null);
                setShowMediaSelector(false);
              }}
              variant="destructive"
            >
              Clear Avatar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Password Change Dialog */}
      <Dialog open={showPasswordForm} onOpenChange={setShowPasswordForm}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
            <DialogDescription>
              Update your password. Make sure it's strong and secure.
            </DialogDescription>
          </DialogHeader>

          <Form {...passwordForm}>
            <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-4">
              <FormField
                control={passwordForm.control}
                name="oldPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Current Password</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          type={showCurrentPassword ? "text" : "password"}
                          placeholder="Enter current password"
                          {...field}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        >
                          {showCurrentPassword ? (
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

              <FormField
                control={passwordForm.control}
                name="newPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>New Password</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          type={showNewPassword ? "text" : "password"}
                          placeholder="Enter new password"
                          {...field}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                        >
                          {showNewPassword ? (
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

              <FormField
                control={passwordForm.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirm New Password</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          type={showConfirmPassword ? "text" : "password"}
                          placeholder="Confirm new password"
                          {...field}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        >
                          {showConfirmPassword ? (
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

              {/* Password strength indicator */}
              {passwordForm.watch("newPassword") && (
                <div className="space-y-2">
                  <div className="text-sm text-gray-600">Password strength:</div>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((level) => {
                      const password = passwordForm.watch("newPassword") || "";
                      let color = "bg-gray-200";
                      
                      if (password.length >= 6) {
                        if (level === 1) color = "bg-red-500";
                        if (password.length >= 8 && level <= 2) color = "bg-yellow-500";
                        if (password.length >= 10 && /[A-Z]/.test(password) && /[0-9]/.test(password) && level <= 3) color = "bg-blue-500";
                        if (password.length >= 12 && /[A-Z]/.test(password) && /[0-9]/.test(password) && /[^A-Za-z0-9]/.test(password) && level <= 4) color = "bg-green-500";
                      }
                      
                      return (
                        <div
                          key={level}
                          className={`h-1 flex-1 rounded-full transition-all ${color}`}
                        />
                      );
                    })}
                  </div>
                  <div className="text-xs text-gray-500">
                    {(() => {
                      const password = passwordForm.watch("newPassword") || "";
                      if (password.length < 6) return "Too short";
                      if (password.length < 8) return "Weak";
                      if (password.length < 10 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) return "Fair";
                      if (password.length < 12 || !/[^A-Za-z0-9]/.test(password)) return "Good";
                      return "Strong";
                    })()}
                  </div>
                </div>
              )}

              <DialogFooter className="pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowPasswordForm(false)}
                  disabled={changingPassword}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={changingPassword || !passwordForm.formState.isValid}
                >
                  {changingPassword ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : null}
                  Update Password
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}