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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Eye,
  Trash2,
  Home,
  Users,
  Info,
  Mail,
  Type,
  Globe,
  Calendar,
  Image as ImageIcon,
  Star,
  Phone,
  MapPin,
  CheckCircle,
  ExternalLink,
} from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";
import Image from "next/image";

const BASE_URL =
  API_BASE_URL;

// AWS S3 Configuration for media
const AWS_REGION = S3_REGION;
const AWS_S3_BUCKET = S3_BUCKET;
const AWS_S3_BASE_URL = `https://${AWS_S3_BUCKET}.s3.${AWS_REGION}.amazonaws.com`;

// Interfaces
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
    color: "bg-blue-50 border-blue-200",
  },
  {
    key: "service_banner",
    name: "Services Banner",
    icon: Users,
    description: "Services section banner",
    color: "bg-green-50 border-green-200",
  },
  {
    key: "about",
    name: "About Section",
    icon: Info,
    description: "About us section",
    color: "bg-purple-50 border-purple-200",
  },
  {
    key: "contact",
    name: "Contact Section",
    icon: Mail,
    description: "Contact information section",
    color: "bg-orange-50 border-orange-200",
  },
  {
    key: "testimonials",
    name: "Testimonials",
    icon: Users,
    description: "Customer testimonials section",
    color: "bg-pink-50 border-pink-200",
  },
  {
    key: "features",
    name: "Features",
    icon: Type,
    description: "Key features section",
    color: "bg-indigo-50 border-indigo-200",
  },
  {
    key: "footer",
    name: "Footer",
    icon: Globe,
    description: "Website footer section",
    color: "bg-gray-50 border-gray-200",
  },
];

export default function LandingPageViewer() {
  const { auth, getPermissionNames } = useAuth();

  const permissionNames = getPermissionNames();
  const { loading: authLoading } = useAuthGuard();

  const [landingPages, setLandingPages] = useState<Record<string, LandingPage>>(
    {}
  );
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedSection, setSelectedSection] = useState<string | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [sectionToDelete, setSectionToDelete] = useState<string | null>(null);

  // Fetch landing page data for a specific key
  const fetchLandingPage = useCallback(
    async (key: string) => {
      try {
        setLoading((prev) => ({ ...prev, [key]: true }));
        setError("");

        const accessToken = auth.accessToken;
        if (!accessToken) {
          setError("No authentication token found");
          return;
        }

        const response = await fetch(`${BASE_URL}/landing-pages/${key}`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        });

        if (response.ok) {
          const result: LandingPageApiResponse = await response.json();
          if (result.success) {
            setLandingPages((prev) => ({
              ...prev,
              [key]: result.data,
            }));
          } else {
            // If section doesn't exist yet, set empty data
            setLandingPages((prev) => ({
              ...prev,
              [key]: {
                key,
                value: null,
                updatedAt: "",
              },
            }));
          }
        } else if (response.status === 404) {
          // Section doesn't exist yet
          setLandingPages((prev) => ({
            ...prev,
            [key]: {
              key,
              value: null,
              updatedAt: "",
            },
          }));
        } else {
          throw new Error(`Failed to fetch ${key}: ${response.status}`);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : `Failed to fetch ${key}`);
      } finally {
        setLoading((prev) => ({ ...prev, [key]: false }));
      }
    },
    [auth.accessToken]
  );

  // Fetch all landing page sections
  const fetchAllLandingPages = useCallback(async () => {
    try {
      setError("");

      // Fetch data for all sections
      const promises = LANDING_PAGE_SECTIONS.map((section) =>
        fetchLandingPage(section.key)
      );

      await Promise.all(promises);
    } catch (err) {
      setError("Failed to load landing page data");
    }
  }, [fetchLandingPage]);

  useEffect(() => {
    if (!authLoading) {
      fetchAllLandingPages();
    }
  }, [authLoading, fetchAllLandingPages]);

  // Get S3 URL for media
  const getS3Url = (url: string): string => {
    if (!url) return "";
    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url;
    }
    const key = url.startsWith("/") ? url.substring(1) : url;
    return `${AWS_S3_BASE_URL}/${key}`;
  };

  // Handle view section
  const handleViewSection = (key: string) => {
    setSelectedSection(key);
    setViewDialogOpen(true);
  };

  // Handle delete section
  const handleDeleteSection = (key: string) => {
    setSectionToDelete(key);
    setDeleteDialogOpen(true);
  };

  // Confirm delete
  const confirmDelete = async () => {
    if (!sectionToDelete) return;

    try {
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      const response = await fetch(
        `${BASE_URL}/landing-pages/${sectionToDelete}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || `Failed to delete ${sectionToDelete}`
        );
      }

      const result = await response.json();

      if (result.success) {
        setSuccess(`${sectionToDelete} deleted successfully!`);

        // Update local state
        setLandingPages((prev) => ({
          ...prev,
          [sectionToDelete]: {
            key: sectionToDelete,
            value: null,
            updatedAt: "",
          },
        }));

        setDeleteDialogOpen(false);
        setSectionToDelete(null);
      } else {
        throw new Error(
          result.message || `Failed to delete ${sectionToDelete}`
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Failed to delete ${sectionToDelete}`
      );
    }
  };

  // Format date
  const formatDate = (dateString: string) => {
    if (!dateString) return "Never";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Render section content based on key
  const renderSectionContent = (section: LandingPage) => {
    if (!section.value) {
      return (
        <div className="text-center py-8">
          <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
            <Info className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-medium mb-2">No Data</h3>
          <p className="text-muted-foreground">
            This section hasn't been configured yet.
          </p>
        </div>
      );
    }

    const { value } = section;
    const sectionConfig = LANDING_PAGE_SECTIONS.find(
      (s) => s.key === section.key
    );

    switch (section.key) {
      case "home_banner":
        return (
          <div className="space-y-6">
            {value.backgroundImage && (
              <div className="relative h-48 md:h-64 rounded-lg overflow-hidden">
                <Image
                  src={getS3Url(value.backgroundImage)}
                  alt="Banner Background"
                  width={222}
                  height={222}
                  className="object-cover w-full h-full"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
              </div>
            )}

            <div className="space-y-4">
              <div>
                <h2 className="text-3xl font-bold text-gray-900">
                  {value.title}
                </h2>
                {value.subtitle && (
                  <p className="text-xl text-gray-600 mt-2">{value.subtitle}</p>
                )}
              </div>

              {value.description && (
                <p className="text-gray-700 leading-relaxed">
                  {value.description}
                </p>
              )}

              {(value.primaryButtonText || value.secondaryButtonText) && (
                <div className="flex flex-wrap gap-3 pt-4">
                  {value.primaryButtonText && (
                    <Button className="bg-primary hover:bg-primary/90">
                      {value.primaryButtonText}
                      {value.primaryButtonLink && (
                        <ExternalLink className="ml-2 h-4 w-4" />
                      )}
                    </Button>
                  )}
                  {value.secondaryButtonText && (
                    <Button variant="outline">
                      {value.secondaryButtonText}
                      {value.secondaryButtonLink && (
                        <ExternalLink className="ml-2 h-4 w-4" />
                      )}
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        );

      case "service_banner":
        return (
          <div className="space-y-6">
            <div className="text-center space-y-2">
              {value.title && (
                <h2 className="text-3xl font-bold">{value.title}</h2>
              )}
              {value.subtitle && (
                <p className="text-xl text-gray-600">{value.subtitle}</p>
              )}
              {value.description && (
                <p className="text-gray-700">{value.description}</p>
              )}
            </div>

            {value.services && value.services.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-6">
                {value.services.map((service: any, index: number) => (
                  <Card
                    key={index}
                    className="hover:shadow-lg transition-shadow"
                  >
                    <CardContent className="pt-6">
                      {service.image && (
                        <div className="h-40 mb-4 rounded-lg overflow-hidden">
                          <Image
                            src={getS3Url(service.image)}
                            alt={service.title}
                            width={222}
                            height={222}
                            className="object-cover w-full h-full"
                          />
                        </div>
                      )}

                      <div className="space-y-3">
                        {service.icon && (
                          <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                            <CheckCircle className="h-6 w-6 text-primary" />
                          </div>
                        )}

                        <h3 className="text-xl font-semibold">
                          {service.title}
                        </h3>

                        {service.description && (
                          <p className="text-gray-600">{service.description}</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        );

      case "about":
        return (
          <div className="space-y-6">
            <div className="space-y-4">
              {value.title && (
                <h2 className="text-3xl font-bold">{value.title}</h2>
              )}
              {value.subtitle && (
                <p className="text-xl text-gray-600">{value.subtitle}</p>
              )}
              {value.description && (
                <p className="text-gray-700 leading-relaxed">
                  {value.description}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {value.mission && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Target className="h-5 w-5 text-primary" />
                      Mission
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-700">{value.mission}</p>
                  </CardContent>
                </Card>
              )}

              {value.vision && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Eye className="h-5 w-5 text-primary" />
                      Vision
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-700">{value.vision}</p>
                  </CardContent>
                </Card>
              )}
            </div>

            {value.images && value.images.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-6">
                {value.images.map((image: string, index: number) => (
                  <div key={index} className="rounded-lg overflow-hidden">
                    <Image
                      src={getS3Url(image)}
                      alt={`About image ${index + 1}`}
                      width={222}
                      height={222}
                      className="object-cover w-full h-48"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case "contact":
        return (
          <div className="space-y-6">
            <div className="text-center space-y-2">
              {value.title && (
                <h2 className="text-3xl font-bold">{value.title}</h2>
              )}
              {value.subtitle && (
                <p className="text-xl text-gray-600">{value.subtitle}</p>
              )}
              {value.description && (
                <p className="text-gray-700">{value.description}</p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-6">
                {(value.email || value.phone || value.address) && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Contact Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {value.email && (
                        <div className="flex items-center gap-3">
                          <Mail className="h-5 w-5 text-gray-500" />
                          <div>
                            <p className="font-medium">Email</p>
                            <p className="text-gray-600">{value.email}</p>
                          </div>
                        </div>
                      )}

                      {value.phone && (
                        <div className="flex items-center gap-3">
                          <Phone className="h-5 w-5 text-gray-500" />
                          <div>
                            <p className="font-medium">Phone</p>
                            <p className="text-gray-600">{value.phone}</p>
                          </div>
                        </div>
                      )}

                      {value.address && (
                        <div className="flex items-start gap-3">
                          <MapPin className="h-5 w-5 text-gray-500 mt-1" />
                          <div>
                            <p className="font-medium">Address</p>
                            <p className="text-gray-600 whitespace-pre-line">
                              {value.address}
                            </p>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
              </div>

              {value.contactImage && (
                <div className="rounded-lg overflow-hidden">
                  <Image
                    src={getS3Url(value.contactImage)}
                    alt="Contact"
                    width={222}
                    height={222}
                    className="object-cover w-full h-64"
                  />
                </div>
              )}
            </div>

            {value.mapEmbed && (
              <div className="pt-6">
                <div
                  className="w-full h-64 rounded-lg overflow-hidden"
                  dangerouslySetInnerHTML={{ __html: value.mapEmbed }}
                />
              </div>
            )}
          </div>
        );

      case "testimonials":
        return (
          <div className="space-y-6">
            <div className="text-center space-y-2">
              {value.title && (
                <h2 className="text-3xl font-bold">{value.title}</h2>
              )}
              {value.subtitle && (
                <p className="text-xl text-gray-600">{value.subtitle}</p>
              )}
            </div>

            {value.testimonials && value.testimonials.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-6">
                {value.testimonials.map((testimonial: any, index: number) => (
                  <Card
                    key={index}
                    className="hover:shadow-lg transition-shadow"
                  >
                    <CardContent className="pt-6">
                      <div className="space-y-4">
                        <div className="flex items-center gap-3">
                          {testimonial.avatar ? (
                            <div className="w-12 h-12 rounded-full overflow-hidden">
                              <Image
                                src={getS3Url(testimonial.avatar)}
                                alt={testimonial.name}
                                width={222}
                                height={222}
                                className="object-cover w-full h-full"
                              />
                            </div>
                          ) : (
                            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                              <Users className="h-6 w-6 text-primary" />
                            </div>
                          )}

                          <div>
                            <h4 className="font-semibold">
                              {testimonial.name}
                            </h4>
                            {testimonial.role && (
                              <p className="text-sm text-gray-600">
                                {testimonial.role}
                              </p>
                            )}
                          </div>
                        </div>

                        {testimonial.rating && (
                          <div className="flex items-center">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`h-4 w-4 ${
                                  i < testimonial.rating
                                    ? "text-yellow-400 fill-yellow-400"
                                    : "text-gray-300"
                                }`}
                              />
                            ))}
                            <span className="ml-2 text-sm text-gray-600">
                              ({testimonial.rating}/5)
                            </span>
                          </div>
                        )}

                        <p className="text-gray-700 italic">
                          "{testimonial.content}"
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        );

      case "features":
        return (
          <div className="space-y-6">
            <div className="text-center space-y-2">
              {value.title && (
                <h2 className="text-3xl font-bold">{value.title}</h2>
              )}
              {value.subtitle && (
                <p className="text-xl text-gray-600">{value.subtitle}</p>
              )}
            </div>

            {value.features && value.features.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-6">
                {value.features.map((feature: any, index: number) => (
                  <Card
                    key={index}
                    className="hover:shadow-lg transition-shadow"
                  >
                    <CardContent className="pt-6">
                      <div className="space-y-4">
                        {feature.image && (
                          <div className="h-40 mb-4 rounded-lg overflow-hidden">
                            <Image
                              src={getS3Url(feature.image)}
                              alt={feature.title}
                              width={222}
                              height={222}
                              className="object-cover w-full h-full"
                            />
                          </div>
                        )}

                        {feature.icon && (
                          <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                            <CheckCircle className="h-6 w-6 text-primary" />
                          </div>
                        )}

                        <h3 className="text-xl font-semibold">
                          {feature.title}
                        </h3>

                        {feature.description && (
                          <p className="text-gray-600">{feature.description}</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        );

      case "footer":
        return (
          <div className="space-y-6">
            <div className="space-y-4">
              {value.description && (
                <p className="text-gray-700">{value.description}</p>
              )}

              {value.copyright && (
                <div className="pt-4 border-t">
                  <p className="text-gray-600">{value.copyright}</p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {value.quickLinks && value.quickLinks.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Quick Links</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {value.quickLinks.map((link: any, index: number) => (
                        <li key={index}>
                          <a
                            href={link.url}
                            className="text-primary hover:underline flex items-center gap-2"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink className="h-3 w-3" />
                            {link.title}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {value.socialLinks && value.socialLinks.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Social Links</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {value.socialLinks.map((link: any, index: number) => (
                        <div key={index} className="flex items-center gap-3">
                          {link.icon ? (
                            <div className="w-8 h-8 flex items-center justify-center">
                              <span className={link.icon} />
                            </div>
                          ) : (
                            <Globe className="h-5 w-5 text-gray-500" />
                          )}
                          <div>
                            <p className="font-medium capitalize">
                              {link.platform}
                            </p>
                            <a
                              href={link.url}
                              className="text-sm text-primary hover:underline"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Visit Profile
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        );

      default:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Raw Data</h3>
            <pre className="bg-gray-50 p-4 rounded-lg overflow-auto text-sm">
              {JSON.stringify(value, null, 2)}
            </pre>
          </div>
        );
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-10">
      {permissionNames.includes("view_page") && (
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Landing Page Viewer</CardTitle>
            <CardDescription>
              View and manage all landing page sections. Click on any section to
              view its content.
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

          {/* Loading state for all sections */}
          {LANDING_PAGE_SECTIONS.every((section) => loading[section.key]) ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {LANDING_PAGE_SECTIONS.map((section) => {
                const Icon = section.icon;
                const sectionData = landingPages[section.key];
                const isLoading = loading[section.key];
                const hasData = sectionData && sectionData.value !== null;
                const lastUpdated = sectionData
                  ? formatDate(sectionData.updatedAt)
                  : "Never";

                return (
                  <Card
                    key={section.key}
                    className={`${section.color} hover:shadow-lg transition-shadow`}
                  >
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-white rounded-lg dark:bg-gray-300/40">
                            <Icon className="h-6 w-6 dark:text-black" />
                          </div>
                          <div>
                            <CardTitle className="text-lg">
                              {section.name}
                            </CardTitle>
                            <CardDescription className="text-xs">
                              {section.description}
                            </CardDescription>
                          </div>
                        </div>

                        <Badge variant={hasData ? "default" : "outline"}>
                          {hasData ? "Configured" : "Empty"}
                        </Badge>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          <span>Last updated: {lastUpdated}</span>
                        </div>

                        {isLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <div className="flex items-center gap-2">
                            <Button
                            className="dark:text-black"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewSection(section.key)}
                              disabled={!hasData}
                            >
                              <Eye className="h-4 w-4 mr-1 dark:text-black" />
                              View
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteSection(section.key)}
                              disabled={!hasData}
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </div>

                      {!hasData && !isLoading && (
                        <div className="text-center py-4">
                          <p className="text-sm text-muted-foreground">
                            No content configured yet
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
      )}

      {/* View Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          {selectedSection && landingPages[selectedSection] && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3">
                  {(() => {
                    const section = LANDING_PAGE_SECTIONS.find(
                      (s) => s.key === selectedSection
                    );
                    const Icon = section?.icon;
                    return Icon ? <Icon className="h-6 w-6" /> : null;
                  })()}
                  <DialogTitle>
                    {
                      LANDING_PAGE_SECTIONS.find(
                        (s) => s.key === selectedSection
                      )?.name
                    }
                  </DialogTitle>
                </div>
                <DialogDescription>
                  {
                    LANDING_PAGE_SECTIONS.find((s) => s.key === selectedSection)
                      ?.description
                  }
                </DialogDescription>
              </DialogHeader>

              <div className="py-4">
                {renderSectionContent(landingPages[selectedSection])}
              </div>

              <DialogFooter className="border-t pt-4">
                <div className="flex items-center justify-between w-full">
                  <div className="text-sm text-muted-foreground">
                    Last updated:{" "}
                    {formatDate(landingPages[selectedSection].updatedAt)}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => setViewDialogOpen(false)}
                    >
                      Close
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => {
                        setViewDialogOpen(false);
                        handleDeleteSection(selectedSection);
                      }}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete Section
                    </Button>
                  </div>
                </div>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Section</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the "
              <span className="font-medium">
                {sectionToDelete &&
                  LANDING_PAGE_SECTIONS.find((s) => s.key === sectionToDelete)
                    ?.name}
              </span>
              " section?
              <br />
              <span className="text-destructive mt-2 block">
                This action cannot be undone. All section data will be
                permanently removed.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setDeleteDialogOpen(false);
                setSectionToDelete(null);
              }}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// Helper components
const Target = ({ className = "h-6 w-6" }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
    />
  </svg>
);

const EyeIcon = ({ className = "h-6 w-6" }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
    />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
    />
  </svg>
);
