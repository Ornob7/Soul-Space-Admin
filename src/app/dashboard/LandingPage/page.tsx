"use client";

import { API_BASE_URL, S3_BUCKET, S3_REGION } from "@/lib/config";
import { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Plus,
  Image as ImageIcon,
  Type,
  Globe,
  Home,
  Info,
  Users,
  Mail,
  AlertTriangle,
} from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import Image from "next/image";

const BASE_URL =
  API_BASE_URL;

// AWS S3 Configuration for media
const AWS_REGION = S3_REGION;
const AWS_S3_BUCKET = S3_BUCKET;
const AWS_S3_BASE_URL = `https://${AWS_S3_BUCKET}.s3.${AWS_REGION}.amazonaws.com`;

// Interfaces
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
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface LandingPage {
  key: string;
  value: any;
  updatedAt: string;
}

interface LandingPageApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: LandingPage;
}

// Landing page sections configuration
const LANDING_PAGE_SECTIONS = [
  {
    key: "home_banner",
    name: "Home Banner",
    icon: Home,
    description: "Main banner section for the homepage",
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "subtitle", label: "Subtitle", type: "text", required: false },
      { name: "description", label: "Description", type: "textarea", required: false },
      { name: "primaryButtonText", label: "Primary Button Text", type: "text", required: false },
      { name: "primaryButtonLink", label: "Primary Button Link", type: "text", required: false },
      { name: "secondaryButtonText", label: "Secondary Button Text", type: "text", required: false },
      { name: "secondaryButtonLink", label: "Secondary Button Link", type: "text", required: false },
      { name: "backgroundImage", label: "Background Image", type: "media", multiple: false, required: false },
    ],
  },
  {
    key: "service_banner",
    name: "Services Banner",
    icon: Users,
    description: "Services section banner",
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "subtitle", label: "Subtitle", type: "text", required: false },
      { name: "description", label: "Description", type: "textarea", required: false },
      { name: "services", label: "Services", type: "array", fields: [
        { name: "title", label: "Service Title", type: "text", required: true },
        { name: "description", label: "Service Description", type: "textarea", required: false },
        { name: "icon", label: "Service Icon", type: "text", required: false },
        { name: "image", label: "Service Image", type: "media", multiple: false, required: false },
      ], required: false },
    ],
  },
  {
    key: "about",
    name: "About Section",
    icon: Info,
    description: "About us section",
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "Sessions_Delivered", label: "Sessions Delivered", type: "text", required: false },
      { name: "description", label: "Description", type: "textarea", required: false },
      { name: "Companies_Supported", label: "Companies Supported", type: "textarea", required: false },
      { name: "vision", label: "Vision Statement", type: "textarea", required: false },
      { name: "images", label: "About Images", type: "media", multiple: true, required: false },
    ],
  },
  {
    key: "contact",
    name: "Contact Section",
    icon: Mail,
    description: "Contact information section",
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "subtitle", label: "Subtitle", type: "text", required: false },
      { name: "description", label: "Description", type: "textarea", required: false },
      { name: "email", label: "Email", type: "text", required: false },
      { name: "phone", label: "Phone", type: "text", required: false },
      { name: "address", label: "Address", type: "textarea", required: false },
      { name: "mapEmbed", label: "Map Embed Code", type: "textarea", required: false },
      { name: "contactImage", label: "Contact Image", type: "media", multiple: false, required: false },
    ],
  },
  {
    key: "testimonials",
    name: "Testimonials",
    icon: Users,
    description: "Customer testimonials section",
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "subtitle", label: "Subtitle", type: "text", required: false },
      { name: "testimonials", label: "Testimonials", type: "array", fields: [
        { name: "name", label: "Client Name", type: "text", required: true },
        { name: "role", label: "Client Role/Company", type: "text", required: false },
        { name: "content", label: "Testimonial Content", type: "textarea", required: true },
        { name: "avatar", label: "Client Avatar", type: "media", multiple: false, required: false },
        { name: "rating", label: "Rating (1-5)", type: "number", required: false },
      ], required: false },
    ],
  },
  {
    key: "features",
    name: "Features",
    icon: Type,
    description: "Key features section",
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "subtitle", label: "Subtitle", type: "text", required: false },
      { name: "features", label: "Features", type: "array", fields: [
        { name: "title", label: "Feature Title", type: "text", required: true },
        { name: "description", label: "Feature Description", type: "textarea", required: false },
        { name: "icon", label: "Feature Icon", type: "text", required: false },
        { name: "image", label: "Feature Image", type: "media", multiple: false, required: false },
      ], required: false },
    ],
  },
  {
    key: "footer",
    name: "Footer",
    icon: Globe,
    description: "Website footer section",
    fields: [
      { name: "copyright", label: "Copyright Text", type: "text", required: true },
      { name: "description", label: "Footer Description", type: "textarea", required: false },
      { name: "quickLinks", label: "Quick Links", type: "array", fields: [
        { name: "title", label: "Link Title", type: "text", required: true },
        { name: "url", label: "Link URL", type: "text", required: true },
      ], required: false },
      { name: "socialLinks", label: "Social Links", type: "array", fields: [
        { name: "platform", label: "Platform (Facebook, Twitter, etc.)", type: "text", required: true },
        { name: "url", label: "Profile URL", type: "text", required: true },
        { name: "icon", label: "Icon Class", type: "text", required: false },
      ], required: false },
    ],
  },
];

export default function LandingPageManager() {
  const { auth, getPermissionNames } = useAuth();

  const permissionNames = getPermissionNames();
  const { loading: authLoading } = useAuthGuard();

  const [media, setMedia] = useState<Media[]>([]);
  const [landingPages, setLandingPages] = useState<Record<string, LandingPage>>({});
  const [loading, setLoading] = useState(true);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [activeSection, setActiveSection] = useState(LANDING_PAGE_SECTIONS[0].key);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch media
  const fetchMedia = useCallback(async () => {
    try {
      setLoadingMedia(true);
      const accessToken = auth.accessToken;

      if (!accessToken) return;

      // Fetch media
      const mediaResponse = await fetch(`${BASE_URL}/medias?limit=100`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (mediaResponse.ok) {
        const mediaResult: MediaApiResponse = await mediaResponse.json();
        if (mediaResult.success) {
          setMedia(mediaResult.data);
        }
      }
    } catch (err) {
      console.error("Failed to fetch media:", err);
    } finally {
      setLoadingMedia(false);
    }
  }, [auth.accessToken]);

  // Fetch landing page data for a specific key
  const fetchLandingPage = useCallback(async (key: string) => {
    try {
      const accessToken = auth.accessToken;
      if (!accessToken) return;

      const response = await fetch(`${BASE_URL}/landing-pages/${key}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const result: LandingPageApiResponse = await response.json();
        if (result.success) {
          setLandingPages(prev => ({
            ...prev,
            [key]: result.data,
          }));
          return result.data.value;
        }
      }
      return {};
    } catch (err) {
      console.error(`Failed to fetch landing page ${key}:`, err);
      return {};
    }
  }, [auth.accessToken]);

  // Fetch all landing page sections
  const fetchAllLandingPages = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      // Fetch data for all sections
      const promises = LANDING_PAGE_SECTIONS.map(section => 
        fetchLandingPage(section.key)
      );
      
      await Promise.all(promises);
    } catch (err) {
      setError("Failed to load landing page data");
    } finally {
      setLoading(false);
    }
  }, [fetchLandingPage]);

  useEffect(() => {
    if (!authLoading) {
      fetchMedia();
      fetchAllLandingPages();
    }
  }, [authLoading, fetchMedia, fetchAllLandingPages]);

  // Get S3 URL for media
  const getS3Url = (url: string): string => {
    if (!url) return "";
    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url;
    }
    const key = url.startsWith("/") ? url.substring(1) : url;
    return `${AWS_S3_BASE_URL}/${key}`;
  };

  // Get current section configuration
  const getCurrentSection = () => {
    return LANDING_PAGE_SECTIONS.find(section => section.key === activeSection);
  };

  // Initialize form data for current section
  useEffect(() => {
    const section = getCurrentSection();
    if (section) {
      const existingData = landingPages[section.key]?.value || {};
      
      // Initialize form data with existing values or defaults
      const initialData: Record<string, any> = {};
      
      section.fields.forEach(field => {
        if (field.type === "array") {
          initialData[field.name] = existingData[field.name] || [];
        } else {
          initialData[field.name] = existingData[field.name] || "";
        }
      });
      
      setFormData(initialData);
      setFormErrors({});
    }
  }, [activeSection, landingPages]);

  // Handle form input change
  const handleInputChange = (fieldName: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [fieldName]: value,
    }));
    
    // Clear error for this field
    if (formErrors[fieldName]) {
      setFormErrors(prev => ({
        ...prev,
        [fieldName]: "",
      }));
    }
  };

  // Handle array field item change
  const handleArrayItemChange = (fieldName: string, index: number, itemField: string, value: any) => {
    setFormData(prev => {
      const array = [...(prev[fieldName] || [])];
      if (!array[index]) {
        array[index] = {};
      }
      array[index][itemField] = value;
      return {
        ...prev,
        [fieldName]: array,
      };
    });
  };

  // Add new item to array field
  const addArrayItem = (fieldName: string, fields: any[]) => {
    setFormData(prev => {
      const array = [...(prev[fieldName] || [])];
      const newItem: Record<string, any> = {};
      fields.forEach(field => {
        newItem[field.name] = "";
      });
      array.push(newItem);
      return {
        ...prev,
        [fieldName]: array,
      };
    });
  };

  // Remove item from array field
  const removeArrayItem = (fieldName: string, index: number) => {
    setFormData(prev => {
      const array = [...(prev[fieldName] || [])];
      array.splice(index, 1);
      return {
        ...prev,
        [fieldName]: array,
      };
    });
  };

  // Validate form
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    const section = getCurrentSection();
    
    if (!section) return false;

    section.fields.forEach(field => {
      if (field.required) {
        if (field.type === "array") {
          if (!formData[field.name] || formData[field.name].length === 0) {
            errors[field.name] = `${field.label} is required`;
          }
        } else {
          if (!formData[field.name]) {
            errors[field.name] = `${field.label} is required`;
          }
        }
      }
    });

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle save
  const handleSave = async () => {
    const section = getCurrentSection();
    if (!section || !validateForm()) return;

    try {
      setIsSubmitting(true);
      setError("");
      const accessToken = auth.accessToken;

      const requestData = {
        key: section.key,
        value: formData,
      };

      const response = await fetch(`${BASE_URL}/landing-pages/${section.key}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to save section");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess(`${section.name} saved successfully!`);
        
        // Update local state
        setLandingPages(prev => ({
          ...prev,
          [section.key]: {
            key: section.key,
            value: formData,
            updatedAt: new Date().toISOString(),
          },
        }));
      } else {
        throw new Error(result.message || "Failed to save section");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save section");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Render field based on type
  const renderField = (field: any) => {
    const { name, label, type, required, multiple, fields: arrayFields } = field;
    const value = formData[name] || (type === "array" ? [] : "");
    const error = formErrors[name];

    switch (type) {
      case "text":
        return (
          <div className="space-y-2" key={name}>
            <Label htmlFor={name}>
              {label} {required && <span className="text-destructive">*</span>}
            </Label>
            <Input
              id={name}
              value={value}
              onChange={(e) => handleInputChange(name, e.target.value)}
              placeholder={`Enter ${label.toLowerCase()}`}
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
        );

      case "textarea":
        return (
          <div className="space-y-2" key={name}>
            <Label htmlFor={name}>
              {label} {required && <span className="text-destructive">*</span>}
            </Label>
            <Textarea
              id={name}
              value={value}
              onChange={(e) => handleInputChange(name, e.target.value)}
              placeholder={`Enter ${label.toLowerCase()}`}
              rows={4}
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
        );

      case "number":
        return (
          <div className="space-y-2" key={name}>
            <Label htmlFor={name}>
              {label} {required && <span className="text-destructive">*</span>}
            </Label>
            <Input
              id={name}
              type="number"
              value={value}
              onChange={(e) => handleInputChange(name, e.target.value)}
              placeholder={`Enter ${label.toLowerCase()}`}
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
        );

      case "media":
        return (
          <div className="space-y-2" key={name}>
            <Label htmlFor={name}>
              {label} {required && <span className="text-destructive">*</span>}
            </Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  disabled={loadingMedia}
                >
                  {value ? (
                    <div className="flex items-center gap-2">
                      <ImageIcon className="h-4 w-4" />
                      <span className="truncate">
                        {multiple 
                          ? `${value.length} image${value.length !== 1 ? 's' : ''} selected`
                          : media.find((m) => m.url === value)?.file_name || "Selected"
                        }
                      </span>
                    </div>
                  ) : (
                    `Select ${label.toLowerCase()}`
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[400px] p-0" align="start">
                <ScrollArea className="h-[300px]">
                  {loadingMedia ? (
                    <div className="flex justify-center items-center h-20">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : media.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      No media files found
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 p-2">
                      {media
                        .filter((m) => m.file_type.startsWith("image/"))
                        .map((item) => {
                          const isSelected = multiple 
                            ? value.includes(item.url)
                            : value === item.url;
                          
                          return (
                            <Button
                              key={item.id}
                              variant="outline"
                              className={`h-auto p-2 flex flex-col items-center justify-center ${
                                isSelected ? "border-primary" : ""
                              }`}
                              onClick={() => {
                                if (multiple) {
                                  const newValue = isSelected
                                    ? value.filter((url: string) => url !== item.url)
                                    : [...value, item.url];
                                  handleInputChange(name, newValue);
                                } else {
                                  handleInputChange(name, item.url);
                                }
                              }}
                            >
                              <div className="h-16 w-16 mb-2 rounded overflow-hidden">
                                <Image
                                  src={getS3Url(item.url)}
                                  alt={item.file_name}
                                  height={222}
                                  width={222}
                                  className="object-cover w-full h-full"
                                />
                              </div>
                              <span className="text-xs truncate w-full">
                                {item.file_name}
                              </span>
                            </Button>
                          );
                        })}
                    </div>
                  )}
                </ScrollArea>
              </PopoverContent>
            </Popover>
            {error && <p className="text-sm text-destructive">{error}</p>}
            {value && multiple && (
              <div className="flex flex-wrap gap-2 mt-2">
                {value.map((url: string, index: number) => {
                  const mediaItem = media.find((m) => m.url === url);
                  return (
                    <Badge
                      key={index}
                      variant="outline"
                      className="flex items-center gap-1"
                    >
                      {mediaItem?.file_name || "Image"}
                      <button
                        onClick={() => {
                          const newValue = value.filter((_: string, i: number) => i !== index);
                          handleInputChange(name, newValue);
                        }}
                        className="ml-1 hover:text-destructive"
                      >
                        ×
                      </button>
                    </Badge>
                  );
                })}
              </div>
            )}
          </div>
        );

      case "array":
        return (
          <div className="space-y-4" key={name}>
            <div className="flex items-center justify-between">
              <Label>
                {label} {required && <span className="text-destructive">*</span>}
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addArrayItem(name, arrayFields)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add {label.slice(0, -1)}
              </Button>
            </div>
            
            {error && <p className="text-sm text-destructive">{error}</p>}

            {value.map((item: any, index: number) => (
              <Card key={index} className="relative">
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    {arrayFields.map((arrayField: any) => (
                      <div key={arrayField.name} className="space-y-2">
                        <Label htmlFor={`${name}-${index}-${arrayField.name}`}>
                          {arrayField.label} {arrayField.required && <span className="text-destructive">*</span>}
                        </Label>
                        {arrayField.type === "textarea" ? (
                          <Textarea
                            id={`${name}-${index}-${arrayField.name}`}
                            value={item[arrayField.name] || ""}
                            onChange={(e) => handleArrayItemChange(name, index, arrayField.name, e.target.value)}
                            placeholder={`Enter ${arrayField.label.toLowerCase()}`}
                            rows={3}
                          />
                        ) : arrayField.type === "media" ? (
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                className="w-full justify-start"
                                disabled={loadingMedia}
                              >
                                {item[arrayField.name] ? (
                                  <div className="flex items-center gap-2">
                                    <ImageIcon className="h-4 w-4" />
                                    <span className="truncate">
                                      {media.find((m) => m.url === item[arrayField.name])?.file_name || "Selected"}
                                    </span>
                                  </div>
                                ) : (
                                  `Select ${arrayField.label.toLowerCase()}`
                                )}
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[400px] p-0" align="start">
                              <ScrollArea className="h-[300px]">
                                <div className="grid grid-cols-2 gap-2 p-2">
                                  {media
                                    .filter((m) => m.file_type.startsWith("image/"))
                                    .map((mediaItem) => (
                                      <Button
                                        key={mediaItem.id}
                                        variant="outline"
                                        className={`h-auto p-2 flex flex-col items-center justify-center ${
                                          item[arrayField.name] === mediaItem.url ? "border-primary" : ""
                                        }`}
                                        onClick={() => handleArrayItemChange(name, index, arrayField.name, mediaItem.url)}
                                      >
                                        <div className="h-16 w-16 mb-2 rounded overflow-hidden">
                                          <img
                                            src={getS3Url(mediaItem.url)}
                                            alt={mediaItem.file_name}
                                            className="object-cover w-full h-full"
                                          />
                                        </div>
                                        <span className="text-xs truncate w-full">
                                          {mediaItem.file_name}
                                        </span>
                                      </Button>
                                    ))}
                                </div>
                              </ScrollArea>
                            </PopoverContent>
                          </Popover>
                        ) : (
                          <Input
                            id={`${name}-${index}-${arrayField.name}`}
                            type={arrayField.type === "number" ? "number" : "text"}
                            value={item[arrayField.name] || ""}
                            onChange={(e) => handleArrayItemChange(name, index, arrayField.name, e.target.value)}
                            placeholder={`Enter ${arrayField.label.toLowerCase()}`}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                  
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="absolute top-2 right-2"
                    onClick={() => removeArrayItem(name, index)}
                  >
                    Remove
                  </Button>
                </CardContent>
              </Card>
            ))}
            
            {value.length === 0 && (
              <div className="text-center py-6 border-2 border-dashed rounded-lg">
                <p className="text-muted-foreground">No {label.toLowerCase()} added yet</p>
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const currentSection = getCurrentSection();
  const sectionData = landingPages[activeSection];

  if(permissionNames.includes("update_page")){
  return (
    <div className="container mx-auto py-10">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Landing Page Manager</CardTitle>
            <CardDescription>
              Manage different sections of your landing page. Each section can have custom content, images, and configuration.
            </CardDescription>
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

          <Tabs value={activeSection} onValueChange={setActiveSection} className="w-full">
            <TabsList className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2 mb-36 lg:mb-16">
              {LANDING_PAGE_SECTIONS.map((section) => {
                const Icon = section.icon;
                return (
                  <TabsTrigger key={section.key} value={section.key} className="flex flex-col items-center h-auto py-3">
                    <Icon className="h-5 w-5 mb-2" />
                    <span className="text-xs">{section.name}</span>
                  </TabsTrigger>
                );
              })}
            </TabsList>

            {LANDING_PAGE_SECTIONS.map((section) => (
              <TabsContent key={section.key} value={section.key} className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold">{section.name}</h3>
                    <p className="text-sm text-muted-foreground">{section.description}</p>
                  </div>
                  {landingPages[section.key] && (
                    <div className="text-sm text-muted-foreground">
                      Last updated: {formatDate(landingPages[section.key].updatedAt)}
                    </div>
                  )}
                </div>

                {loading ? (
                  <div className="flex justify-center items-center h-64">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {section.fields.map((field) => renderField(field))}
                    </div>

                    <div className="flex justify-end space-x-2 pt-6 border-t">
                      <Button
                        variant="outline"
                        onClick={() => {
                          // Reset form to saved data
                          if (sectionData) {
                            setFormData(sectionData.value);
                          }
                        }}
                        disabled={isSubmitting}
                      >
                        Reset
                      </Button>
                      <Button
                        onClick={handleSave}
                        disabled={isSubmitting}
                      >
                        {isSubmitting && (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        Save {section.name}
                      </Button>
                    </div>
                  </div>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
  }else{
    return (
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
              <span className="font-medium">You don't have the authority to create Pages!</span>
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
}