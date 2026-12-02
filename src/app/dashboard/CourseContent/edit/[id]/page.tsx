"use client";

import { API_BASE_URL } from "@/lib/config";
import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Loader2, ArrowLeft, Save, Video, FileText, HelpCircle, Lock } from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";

const BASE_URL =
  API_BASE_URL;

interface CourseModule {
  id: string;
  title: string;
  order: number;
}

interface CourseContent {
  id: string;
  title: string;
  order: number;
  module: string;
  type: "video" | "text" | "quiz";
  text_content: string;
  video: string;
  is_locked: boolean;
  createdAt: string;
  updatedAt: string;
}

interface CourseModulesApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: CourseModule[];
}

interface SingleCourseContentApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: CourseContent;
}

export default function EditCourseContentPage() {
  const { auth } = useAuth();
  const { loading: authLoading } = useAuthGuard();
  const router = useRouter();
  const params = useParams();
  const contentId = params.id as string;

  const [content, setContent] = useState<CourseContent | null>(null);
  const [courseModules, setCourseModules] = useState<CourseModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingModules, setLoadingModules] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    order: 1,
    module: "",
    type: "text" as "video" | "text" | "quiz",
    text_content: "",
    video: "",
    is_locked: false,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Fetch content by ID
  const fetchContent = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      const response = await fetch(`${BASE_URL}/course-content/${contentId}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch content: ${response.status}`);
      }

      const result: SingleCourseContentApiResponse = await response.json();

      if (result.success) {
        setContent(result.data);
        setFormData({
          title: result.data.title,
          order: result.data.order,
          module: result.data.module,
          type: result.data.type,
          text_content: result.data.text_content || "",
          video: result.data.video || "",
          is_locked: result.data.is_locked,
        });
      } else {
        throw new Error(result.message || "Failed to fetch content");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken, contentId]);

  // Fetch modules for dropdown
  const fetchCourseModules = useCallback(async () => {
    try {
      setLoadingModules(true);
      const accessToken = auth.accessToken;

      if (!accessToken) return;

      const modulesResponse = await fetch(`${BASE_URL}/course-modules?limit=100`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (modulesResponse.ok) {
        const modulesResult: CourseModulesApiResponse = await modulesResponse.json();
        if (modulesResult.success) {
          setCourseModules(modulesResult.data);
        }
      }
    } catch (err) {
      console.error("Failed to fetch modules:", err);
    } finally {
      setLoadingModules(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    if (!authLoading) {
      fetchContent();
      fetchCourseModules();
    }
  }, [authLoading, fetchContent, fetchCourseModules]);

  // Validate form
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.title.trim()) {
      errors.title = "Title is required";
    }

    if (formData.order < 1) {
      errors.order = "Order must be at least 1";
    }

    if (!formData.module) {
      errors.module = "Module is required";
    }

    if (!formData.type) {
      errors.type = "Content type is required";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle update
  const handleUpdate = async () => {
    if (!validateForm()) return;

    try {
      setIsSubmitting(true);
      setError("");
      const accessToken = auth.accessToken;

      // Prepare request data exactly as per your Postman example
      const requestData = {
        title: formData.title,
        order: formData.order,
        module: formData.module,
        type: formData.type,
        text_content: formData.text_content || "",
        video: formData.video || "",
        quizzes: [""], // Required field from your Postman example
        is_locked: formData.is_locked,
      };

      console.log("Updating with data:", requestData); // Debug log

      const response = await fetch(`${BASE_URL}/course-content/${contentId}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      console.log("Response status:", response.status); // Debug log

      if (!response.ok) {
        const errorData = await response.json();
        console.log("Error response:", errorData); // Debug log
        throw new Error(errorData.message || "Failed to update content");
      }

      const result = await response.json();
      console.log("Success response:", result); // Debug log

      if (result.success) {
        setSuccess("Content updated successfully!");
        // Optionally navigate back after a delay
        setTimeout(() => {
          router.push("/dashboard/CourseContent");
        }, 1500);
      } else {
        throw new Error(result.message || "Failed to update content");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update content");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle type change
  const handleTypeChange = (value: "video" | "text" | "quiz") => {
    setFormData({
      ...formData,
      type: value,
    });
    
    if (formErrors.type) {
      setFormErrors(prev => ({ ...prev, type: "" }));
    }
  };

  // Get content type icon
  const getContentTypeIcon = (type: string) => {
    switch (type) {
      case "video":
        return <Video className="h-5 w-5" />;
      case "quiz":
        return <HelpCircle className="h-5 w-5" />;
      case "text":
        return <FileText className="h-5 w-5" />;
      default:
        return <FileText className="h-5 w-5" />;
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (error && !content) {
    return (
      <div className="container mx-auto py-10">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <div className="mx-auto w-24 h-24 bg-destructive/10 rounded-full flex items-center justify-center mb-4">
                <Lock className="h-12 w-12 text-destructive" />
              </div>
              <h3 className="text-lg font-medium mb-2">Content Not Found</h3>
              <p className="text-muted-foreground mb-6">{error}</p>
              <Button onClick={() => router.push("/admin/course-contents")}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Contents
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-10">
      <div className="mb-6">
        <Button
          variant="outline"
          onClick={() => router.push("/admin/course-contents")}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Contents
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Edit Course Content</CardTitle>
              <CardDescription>
                Update content details for: {content?.title}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {content && (
                <>
                  {getContentTypeIcon(content.type)}
                  <Badge variant="outline">
                    {content.type}
                  </Badge>
                </>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Messages */}
          {error && (
            <div className="mb-4 p-3 bg-destructive/10 text-destructive rounded-md">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-4 p-3 bg-green-50 text-green-700 rounded-md">
              {success}
            </div>
          )}

          <div className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  name="title"
                  placeholder="Content Title"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                />
                {formErrors.title && (
                  <p className="text-sm text-destructive">{formErrors.title}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="order">Order *</Label>
                  <Input
                    id="order"
                    name="order"
                    type="number"
                    min="1"
                    placeholder="Content order"
                    value={formData.order}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        order: parseInt(e.target.value) || 1,
                      })
                    }
                  />
                  {formErrors.order && (
                    <p className="text-sm text-destructive">{formErrors.order}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="module">Module *</Label>
                  <Select
                    value={formData.module}
                    onValueChange={(value) =>
                      setFormData({ ...formData, module: value })
                    }
                    disabled={loadingModules}
                  >
                    <SelectTrigger id="module" name="module">
                      <SelectValue placeholder="Select module" />
                    </SelectTrigger>
                    <SelectContent>
                      {courseModules.map((courseModule) => (
                        <SelectItem key={courseModule.id} value={courseModule.id}>
                          {courseModule.title} (Order: {courseModule.order})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {formErrors.module && (
                    <p className="text-sm text-destructive">{formErrors.module}</p>
                  )}
                  {loadingModules && (
                    <p className="text-xs text-muted-foreground">
                      Loading modules...
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="type">Content Type *</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(value: "video" | "text" | "quiz") =>
                      handleTypeChange(value)
                    }
                  >
                    <SelectTrigger id="type" name="type">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="text">Text</SelectItem>
                      <SelectItem value="video">Video</SelectItem>
                      <SelectItem value="quiz">Quizzes</SelectItem>
                    </SelectContent>
                  </Select>
                  {formErrors.type && (
                    <p className="text-sm text-destructive">{formErrors.type}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center space-x-2 pt-6">
                    <Switch
                      id="is_locked"
                      name="is_locked"
                      checked={formData.is_locked}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, is_locked: checked })
                      }
                    />
                    <Label htmlFor="is_locked" className="cursor-pointer">
                      Lock Content
                    </Label>
                  </div>
                </div>
              </div>

              {/* Text Content Field */}
              <div className="space-y-2">
                <Label htmlFor="text_content">Text Content</Label>
                <Textarea
                  id="text_content"
                  name="text_content"
                  placeholder="Enter text content here (optional)"
                  value={formData.text_content}
                  onChange={(e) =>
                    setFormData({ ...formData, text_content: e.target.value })
                  }
                  rows={6}
                />
                <p className="text-xs text-muted-foreground">
                  Text content for the content item
                </p>
              </div>

              {/* Video URL Field */}
              <div className="space-y-2">
                <Label htmlFor="video">Video URL</Label>
                <Input
                  id="video"
                  name="video"
                  placeholder="Enter video URL (optional)"
                  value={formData.video}
                  onChange={(e) =>
                    setFormData({ ...formData, video: e.target.value })
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Video URL for the content item
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-4 pt-6 border-t">
              <Button
                variant="outline"
                onClick={() => router.push("/admin/course-contents")}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button onClick={handleUpdate} disabled={isSubmitting}>
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                <Save className="mr-2 h-4 w-4" />
                Update Content
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}