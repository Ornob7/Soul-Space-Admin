"use client";
import { API_BASE_URL } from "@/lib/config";
import { useState, useEffect, useCallback } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Loader2, MoreHorizontal, Plus, Calendar, Clock } from "lucide-react";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";
import { useAuth } from "@/contexts/authContext";
import Link from "next/link";

const BASE_URL = API_BASE_URL;

// Types
interface User {
  id: string;
  email: string;
  user_type: string;
  status: string;
  profile: {
    name: string;
    avatar?: string;
  };
}

interface CounsellingType {
  id: string;
  slug: string;
  title: string;
  description: string;
  duration: number;
  price_min: number;
  price_max: number;
}

interface TimeSlot {
  id: string;
  start_time: string;
  end_time: string;
  is_available: boolean;
}

interface Availability {
  id: string;
  day_of_week: string;
  is_available: boolean;
  time_slots: TimeSlot[];
}

interface PsychologistService {
  id: string;
  session_type: "online" | "offline";
  session_approach: "chat" | "audio" | "video";
  price: number;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
  type: CounsellingType;
  psychologist: User;
  availabilities: Availability[];
}

interface ApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  meta: {
    total: number;
    page: number;
    limit: number;
  };
  data: PsychologistService[];
}

interface ServiceFormData {
  type: string;
  price: number;
  session_type: "online" | "offline";
  session_approach: "chat" | "audio" | "video";
  is_active: boolean;
  psychologist: string;
}

export default function ServicesPage() {
  const { auth, getPermissionNames } = useAuth();

  const permissionNames = getPermissionNames();
  const { loading: authLoading } = useAuthGuard();

  const [services, setServices] = useState<PsychologistService[]>([]);
  const [counsellingTypes, setCounsellingTypes] = useState<CounsellingType[]>(
    []
  );
  const [psychologists, setPsychologists] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedService, setSelectedService] =
    useState<PsychologistService | null>(null);
  const [formData, setFormData] = useState<ServiceFormData>({
    type: "",
    price: 0,
    session_type: "online",
    session_approach: "video",
    is_active: true,
    psychologist: "",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch all required data
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      // Fetch services
      const servicesResponse = await fetch(
        `${BASE_URL}/psychologist-services`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!servicesResponse.ok) {
        throw new Error(`Failed to fetch services: ${servicesResponse.status}`);
      }

      const servicesResult: ApiResponse = await servicesResponse.json();

      if (servicesResult.success) {
        setServices(servicesResult.data);
      } else {
        throw new Error(servicesResult.message || "Failed to fetch services");
      }

      // Fetch counselling types
      const typesResponse = await fetch(`${BASE_URL}/counselling-types`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (typesResponse.ok) {
        const typesResult = await typesResponse.json();
        if (typesResult.success) {
          setCounsellingTypes(typesResult.data);
        }
      }

      // Fetch users (psychologists)
      const usersResponse = await fetch(`${BASE_URL}/users`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (usersResponse.ok) {
        const usersResult = await usersResponse.json();
        if (usersResult.success) {
          // Filter psychologists only
          const filteredPsychologists = usersResult.data.filter(
            (user: User) =>
              user.user_type === "psychologist" && user.status === "approved"
          );
          setPsychologists(filteredPsychologists);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    if (!authLoading) {
      fetchData();
    }
  }, [authLoading, fetchData]);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.type) {
      errors.type = "Counselling type is required";
    }

    if (formData.price <= 0) {
      errors.price = "Price must be greater than 0";
    }

    if (!formData.psychologist) {
      errors.psychologist = "Psychologist is required";
    }

    if (!formData.session_type) {
      errors.session_type = "Session type is required";
    }

    if (!formData.session_approach) {
      errors.session_approach = "Session approach is required";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreate = async () => {
    if (!validateForm()) return;

    try {
      setIsSubmitting(true);
      const accessToken = auth.accessToken;

      const response = await fetch(`${BASE_URL}/psychologist-services`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create service");
      }

      await fetchData();
      setShowCreateModal(false);
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create service");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (!selectedService || !validateForm()) return;

    try {
      setIsSubmitting(true);
      const accessToken = auth.accessToken;

      const response = await fetch(
        `${BASE_URL}/psychologist-services/${selectedService.id}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update service");
      }

      await fetchData();
      setShowEditModal(false);
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update service");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedService) return;

    try {
      setIsSubmitting(true);
      const accessToken = auth.accessToken;

      const response = await fetch(
        `${BASE_URL}/psychologist-services/${selectedService.id}`,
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
        throw new Error(errorData.message || "Failed to delete service");
      }

      await fetchData();
      setShowDeleteDialog(false);
      setSelectedService(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete service");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      type: "",
      price: 0,
      session_type: "online",
      session_approach: "video",
      is_active: true,
      psychologist: "",
    });
    setFormErrors({});
  };

  const openEditModal = (service: PsychologistService) => {
    setSelectedService(service);
    setFormData({
      type: service.type.id,
      price: service.price,
      session_type: service.session_type,
      session_approach: service.session_approach,
      is_active: service.is_active,
      psychologist: service.psychologist.id,
    });
    setShowEditModal(true);
  };

  const openDeleteDialog = (service: PsychologistService) => {
    setSelectedService(service);
    setShowDeleteDialog(true);
  };

  const formatDayOfWeek = (day: string) => {
    return day.charAt(0).toUpperCase() + day.slice(1);
  };

  const formatTime = (time: string) => {
    return time;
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
      {/* prerequisite */}
      <Card className="mb-10">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Prerequisites</CardTitle>
              <CardDescription className="text-destructive">
                psychologists and Counselling Type
              </CardDescription>
            </div>
              <Link target="_blank" href="/dashboard/CounsellingTypes">
              <Button variant={"outline"}>
                Add Counselling Type
                </Button>
              </Link>
          </div>
        </CardHeader>
        <CardContent>

        </CardContent>
      </Card>


      {/* table */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Psychologist Services</CardTitle>
              <CardDescription>
                Manage psychologist services and their availabilities
              </CardDescription>
            </div>
            {permissionNames.includes("create_psychologist_service") && (
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Service
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-4 p-3 bg-destructive/10 text-destructive rounded-md">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Price Range</TableHead>
                  <TableHead>Service Price</TableHead>
                  <TableHead>Session</TableHead>
                  <TableHead>Psychologist</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Availabilities</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {services.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={9}
                      className="text-center py-8 text-muted-foreground"
                    >
                      No services found. Create your first one!
                    </TableCell>
                  </TableRow>
                ) : (
                  services.map((service) => (
                    <TableRow key={service.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {service.type.title}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {service.type.slug}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{service.type.duration} min</TableCell>
                      <TableCell>
                        ৳{service.type.price_min} - ৳{service.type.price_max}
                      </TableCell>
                      <TableCell className="font-medium">
                        ৳{service.price}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <Badge variant="outline" className="w-fit">
                            {service.session_type}
                          </Badge>
                          <Badge variant="secondary" className="w-fit">
                            {service.session_approach}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {service.psychologist.profile.name}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {service.psychologist.email}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={service.is_active ? "default" : "secondary"}
                        >
                          {service.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-xs">
                          <Accordion type="single" collapsible>
                            <AccordionItem
                              value="availabilities"
                              className="border-0"
                            >
                              <AccordionTrigger className="py-0 hover:no-underline">
                                <div className="flex items-center gap-2 text-sm">
                                  <Calendar className="h-4 w-4" />
                                  <span>
                                    {service.availabilities.length} day
                                    {service.availabilities.length !== 1
                                      ? "s"
                                      : ""}
                                  </span>
                                </div>
                              </AccordionTrigger>
                              <AccordionContent>
                                <div className="space-y-2 mt-2 dark:text-black">
                                  {service.availabilities.length === 0 ? (
                                    <div className="text-sm text-muted-foreground">
                                      No availabilities set
                                    </div>
                                  ) : (
                                    service.availabilities.map(
                                      (availability) => (
                                        <div
                                          key={availability.id}
                                          className={`p-2 rounded border text-sm ${
                                            availability.is_available
                                              ? "bg-green-50 border-green-200"
                                              : "bg-gray-50 border-gray-200"
                                          }`}
                                        >
                                          <div className="font-medium">
                                            {formatDayOfWeek(
                                              availability.day_of_week
                                            )}
                                          </div>
                                          {availability.time_slots.length >
                                            0 && (
                                            <div className="mt-1 space-y-1">
                                              {availability.time_slots.map(
                                                (slot) => (
                                                  <div
                                                    key={slot.id}
                                                    className="flex items-center gap-2"
                                                  >
                                                    <Clock className="h-3 w-3" />
                                                    <span>
                                                      {formatTime(
                                                        slot.start_time
                                                      )}{" "}
                                                      -{" "}
                                                      {formatTime(
                                                        slot.end_time
                                                      )}
                                                    </span>
                                                    <Badge
                                                      variant={
                                                        slot.is_available
                                                          ? "default"
                                                          : "secondary"
                                                      }
                                                      className="h-4 text-xs"
                                                    >
                                                      {slot.is_available
                                                        ? "Available"
                                                        : "Booked"}
                                                    </Badge>
                                                  </div>
                                                )
                                              )}
                                            </div>
                                          )}
                                        </div>
                                      )
                                    )
                                  )}
                                </div>
                              </AccordionContent>
                            </AccordionItem>
                          </Accordion>
                        </div>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {permissionNames.includes(
                              "update_psychologist_service"
                            ) && (
                              <DropdownMenuItem
                                onClick={() => openEditModal(service)}
                              >
                                Edit
                              </DropdownMenuItem>
                            )}
                            {permissionNames.includes(
                              "delete_psychologist_service"
                            ) && (
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => openDeleteDialog(service)}
                              >
                                Delete
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Service</DialogTitle>
            <DialogDescription>
              Add a new psychologist service. Fill in the details below.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="type">Counselling Type *</Label>
              <Select
                value={formData.type}
                onValueChange={(value) =>
                  setFormData({ ...formData, type: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a counselling type" />
                </SelectTrigger>
                <SelectContent>
                  {counsellingTypes.map((type) => (
                    <SelectItem key={type.id} value={type.id}>
                      {type.title} (৳{type.price_min}-{type.price_max})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {formErrors.type && (
                <p className="text-sm text-destructive">{formErrors.type}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="psychologist">Psychologist *</Label>
              <Select
                value={formData.psychologist}
                onValueChange={(value) =>
                  setFormData({ ...formData, psychologist: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a psychologist" />
                </SelectTrigger>
                <SelectContent>
                  {psychologists.map((psych) => (
                    <SelectItem key={psych.id} value={psych.id}>
                      {psych.profile.name} ({psych.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {formErrors.psychologist && (
                <p className="text-sm text-destructive">
                  {formErrors.psychologist}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="price">Price (৳) *</Label>
              <Input
                id="price"
                type="number"
                value={formData.price}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    price: parseInt(e.target.value) || 0,
                  })
                }
              />
              {formErrors.price && (
                <p className="text-sm text-destructive">{formErrors.price}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="session_type">Session Type *</Label>
                <Select
                  value={formData.session_type}
                  onValueChange={(value: "online" | "offline") =>
                    setFormData({ ...formData, session_type: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="online">Online</SelectItem>
                    <SelectItem value="offline">Offline</SelectItem>
                  </SelectContent>
                </Select>
                {formErrors.session_type && (
                  <p className="text-sm text-destructive">
                    {formErrors.session_type}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="session_approach">Session Approach *</Label>
                <Select
                  value={formData.session_approach}
                  onValueChange={(value: "chat" | "audio" | "video") =>
                    setFormData({ ...formData, session_approach: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select approach" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="chat">Chat</SelectItem>
                    <SelectItem value="audio">Audio</SelectItem>
                    <SelectItem value="video">Video</SelectItem>
                  </SelectContent>
                </Select>
                {formErrors.session_approach && (
                  <p className="text-sm text-destructive">
                    {formErrors.session_approach}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-2 pt-2">
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, is_active: checked })
                }
              />
              <Label htmlFor="is_active">Active</Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowCreateModal(false);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Service</DialogTitle>
            <DialogDescription>Update the service details.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-type">Counselling Type *</Label>
              <Select
                value={formData.type}
                onValueChange={(value) =>
                  setFormData({ ...formData, type: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a counselling type" />
                </SelectTrigger>
                <SelectContent>
                  {counsellingTypes.map((type) => (
                    <SelectItem key={type.id} value={type.id}>
                      {type.title} (৳{type.price_min}-{type.price_max})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {formErrors.type && (
                <p className="text-sm text-destructive">{formErrors.type}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-psychologist">Psychologist *</Label>
              <Select
                value={formData.psychologist}
                onValueChange={(value) =>
                  setFormData({ ...formData, psychologist: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a psychologist" />
                </SelectTrigger>
                <SelectContent>
                  {psychologists.map((psych) => (
                    <SelectItem key={psych.id} value={psych.id}>
                      {psych.profile.name} ({psych.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {formErrors.psychologist && (
                <p className="text-sm text-destructive">
                  {formErrors.psychologist}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-price">Price (৳) *</Label>
              <Input
                id="edit-price"
                type="number"
                value={formData.price}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    price: parseInt(e.target.value) || 0,
                  })
                }
              />
              {formErrors.price && (
                <p className="text-sm text-destructive">{formErrors.price}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-session_type">Session Type *</Label>
                <Select
                  value={formData.session_type}
                  onValueChange={(value: "online" | "offline") =>
                    setFormData({ ...formData, session_type: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="online">Online</SelectItem>
                    <SelectItem value="offline">Offline</SelectItem>
                  </SelectContent>
                </Select>
                {formErrors.session_type && (
                  <p className="text-sm text-destructive">
                    {formErrors.session_type}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-session_approach">
                  Session Approach *
                </Label>
                <Select
                  value={formData.session_approach}
                  onValueChange={(value: "chat" | "audio" | "video") =>
                    setFormData({ ...formData, session_approach: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select approach" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="chat">Chat</SelectItem>
                    <SelectItem value="audio">Audio</SelectItem>
                    <SelectItem value="video">Video</SelectItem>
                  </SelectContent>
                </Select>
                {formErrors.session_approach && (
                  <p className="text-sm text-destructive">
                    {formErrors.session_approach}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-2 pt-2">
              <Switch
                id="edit-is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, is_active: checked })
                }
              />
              <Label htmlFor="edit-is_active">Active</Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowEditModal(false);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleEdit} disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              service for "{selectedService?.type.title}" by{" "}
              {selectedService?.psychologist.profile.name}
              and remove all associated availabilities.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isSubmitting}
            >
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
