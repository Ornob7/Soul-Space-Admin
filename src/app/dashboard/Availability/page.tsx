"use client";

import { API_BASE_URL } from "@/lib/config";
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2,
  Plus,
  Edit,
  Trash2,
  Search,
  Clock,
  Calendar,
  CheckCircle,
  XCircle,
  ChevronDown,
  ChevronUp,
  TriangleAlert,
  X,
} from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";
import Link from "next/link";

const BASE_URL =
  API_BASE_URL;

// Interfaces
interface TimeSlot {
  id?: string;
  start_time: string; // Always in 24-hour format "HH:MM"
  end_time: string;   // Always in 24-hour format "HH:MM"
  is_available: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface Service {
  id: string;
  session_type: string;
  session_approach: string;
  price: number;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
  type: {
    id: string;
    slug: string;
    title: string;
    duration: number;
    is_active: boolean;
  };
  psychologist: {
    id: string;
    email: string;
    user_type: string;
    status: string;
    profile: {
      name: string;
    };
  };
}

interface Availability {
  id: string;
  day_of_week: string;
  is_available: boolean;
  service_id: string;
  createdAt: string;
  updatedAt: string;
  time_slots: TimeSlot[];
  service: Service;
}

interface AvailabilitiesApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: Availability[];
  meta: {
    limit: number;
    page: number;
    total: number;
  };
}

interface SingleAvailabilityApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: Availability;
}

interface CreateMultipleAvailabilityData {
  day_of_weeks: string[];
  is_available: boolean;
  service_id: string;
  time_slots: TimeSlot[];
}

interface UpdateAvailabilityData {
  time_slots?: TimeSlot[];
  is_available?: boolean;
}

interface PsychologistServicesResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: Service[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
}

export default function AvailabilityPage() {
  const { auth, getPermissionNames } = useAuth();
  const permissionNames = getPermissionNames();
  const { loading: authLoading } = useAuthGuard();

  // State
  const [availabilities, setAvailabilities] = useState<Availability[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingServices, setLoadingServices] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [expandedAvailability, setExpandedAvailability] = useState<string | null>(null);
  const [selectedAvailability, setSelectedAvailability] = useState<Availability | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [dayFilter, setDayFilter] = useState<string>("all");
  const [serviceFilter, setServiceFilter] = useState<string>("all");

  // Form Data
  const [createFormData, setCreateFormData] = useState<CreateMultipleAvailabilityData>({
    day_of_weeks: ["monday"],
    is_available: true,
    service_id: "",
    time_slots: [
      { start_time: "09:00", end_time: "10:00", is_available: true },
      { start_time: "10:00", end_time: "11:00", is_available: true },
    ],
  });

  const [editFormData, setEditFormData] = useState<UpdateAvailabilityData>({
    time_slots: [],
    is_available: true,
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Constants
  const daysOfWeek = [
    { value: "monday", label: "Monday" },
    { value: "tuesday", label: "Tuesday" },
    { value: "wednesday", label: "Wednesday" },
    { value: "thursday", label: "Thursday" },
    { value: "friday", label: "Friday" },
    { value: "saturday", label: "Saturday" },
    { value: "sunday", label: "Sunday" },
  ];

  // Helper functions for 24-hour format
  const validate24HourTime = (time: string): boolean => {
    return /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(time);
  };

  const formatTimeForDisplay = (time: string): string => {
    // Return as-is for 24-hour format display
    return time;
  };

  const getNextHourSlot = (lastEndTime: string): { start: string; end: string } => {
    const [hours, minutes] = lastEndTime.split(":").map(Number);
    const date = new Date();
    date.setHours(hours);
    date.setMinutes(minutes);
    
    const startTime = `${date.getHours().toString().padStart(2, "0")}:${date
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;
    
    date.setHours(date.getHours() + 1);
    const endTime = `${date.getHours().toString().padStart(2, "0")}:${date
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;
    
    return { start: startTime, end: endTime };
  };

  // Fetch data
  const fetchAvailabilities = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      const response = await fetch(`${BASE_URL}/availabilities`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch availabilities: ${response.status}`);
      }

      const result: AvailabilitiesApiResponse = await response.json();
      if (result.success) {
        setAvailabilities(result.data);
      } else {
        throw new Error(result.message || "Failed to fetch availabilities");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken]);

  const fetchServices = useCallback(async () => {
    try {
      setLoadingServices(true);
      const accessToken = auth.accessToken;
      if (!accessToken) return;

      const response = await fetch(`${BASE_URL}/psychologist-services`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const result: PsychologistServicesResponse = await response.json();
        if (result.success) {
          setServices(result.data || []);
        }
      } else {
        console.error("Failed to fetch services:", response.status);
      }
    } catch (err) {
      console.error("Failed to fetch services:", err);
    } finally {
      setLoadingServices(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    if (!authLoading) {
      fetchAvailabilities();
      fetchServices();
    }
  }, [authLoading, fetchAvailabilities, fetchServices]);

  // Validation
  const validateCreateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!createFormData.service_id) {
      errors.service_id = "Service is required";
    }

    if (createFormData.day_of_weeks.length === 0) {
      errors.day_of_weeks = "At least one day must be selected";
    }

    // Check for duplicate day/service combination for each selected day
    const duplicateDays = createFormData.day_of_weeks.filter(day => {
      return availabilities.some(
        (avail) =>
          avail.service_id === createFormData.service_id &&
          avail.day_of_week.toLowerCase() === day.toLowerCase()
      );
    });

    if (duplicateDays.length > 0) {
      errors.day_of_weeks = `Availability already exists for this service on: ${duplicateDays.map(d => formatDayOfWeek(d)).join(", ")}. Please edit the existing ones instead.`;
    }

    // Validate time slots
    if (createFormData.time_slots.length === 0) {
      errors.time_slots = "At least one time slot is required";
    } else {
      createFormData.time_slots.forEach((slot, index) => {
        if (!slot.start_time || !slot.end_time) {
          errors[`time_slot_${index}`] = "Start and end time are required";
        } else if (!validate24HourTime(slot.start_time)) {
          errors[`time_slot_${index}`] = `Start time "${slot.start_time}" must be in 24-hour format (HH:MM)`;
        } else if (!validate24HourTime(slot.end_time)) {
          errors[`time_slot_${index}`] = `End time "${slot.end_time}" must be in 24-hour format (HH:MM)`;
        } else if (slot.start_time >= slot.end_time) {
          errors[`time_slot_${index}`] = "Start time must be before end time";
        }
      });

      // Check for overlapping time slots
      const sortedSlots = [...createFormData.time_slots].sort((a, b) =>
        a.start_time.localeCompare(b.start_time)
      );

      for (let i = 0; i < sortedSlots.length - 1; i++) {
        if (sortedSlots[i].end_time > sortedSlots[i + 1].start_time) {
          errors.time_slots = "Time slots cannot overlap";
          break;
        }
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateEditForm = (): boolean => {
    const errors: Record<string, string> = {};

    // Validate time slots
    if (editFormData.time_slots && editFormData.time_slots.length === 0) {
      errors.time_slots = "At least one time slot is required";
    } else if (editFormData.time_slots) {
      editFormData.time_slots.forEach((slot, index) => {
        if (!slot.start_time || !slot.end_time) {
          errors[`time_slot_${index}`] = "Start and end time are required";
        } else if (!validate24HourTime(slot.start_time)) {
          errors[`time_slot_${index}`] = `Start time "${slot.start_time}" must be in 24-hour format (HH:MM)`;
        } else if (!validate24HourTime(slot.end_time)) {
          errors[`time_slot_${index}`] = `End time "${slot.end_time}" must be in 24-hour format (HH:MM)`;
        } else if (slot.start_time >= slot.end_time) {
          errors[`time_slot_${index}`] = "Start time must be before end time";
        }
      });

      // Check for overlapping time slots
      const sortedSlots = [...editFormData.time_slots].sort((a, b) =>
        a.start_time.localeCompare(b.start_time)
      );

      for (let i = 0; i < sortedSlots.length - 1; i++) {
        if (sortedSlots[i].end_time > sortedSlots[i + 1].start_time) {
          errors.time_slots = "Time slots cannot overlap";
          break;
        }
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handlers
  const handleCreateAvailability = async () => {
    if (!validateCreateForm()) return;

    try {
      setIsSubmitting(true);
      setError("");

      const requestData = {
        day_of_weeks: createFormData.day_of_weeks.map(day => day.toLowerCase()),
        is_available: createFormData.is_available,
        service_id: createFormData.service_id,
        time_slots: createFormData.time_slots.map((slot) => ({
          start_time: slot.start_time,
          end_time: slot.end_time,
          is_available: slot.is_available,
        })),
      };

      const response = await fetch(`${BASE_URL}/availabilities/create-multiple-availability`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(responseData.message || `Failed to create availability: ${response.status}`);
      }

      if (responseData.success) {
        setSuccess("Availabilities created successfully!");
        setShowCreateModal(false);
        resetCreateForm();
        fetchAvailabilities();
      } else {
        throw new Error(responseData.message || "Failed to create availability");
      }
    } catch (err) {
      console.error("Error creating availability:", err);
      setError(err instanceof Error ? err.message : "Failed to create availability");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateAvailability = async () => {
    if (!selectedAvailability || !validateEditForm()) return;

    try {
      setIsSubmitting(true);
      setError("");

      const requestData = {
        time_slots: (editFormData.time_slots || []).map((slot) => ({
          start_time: slot.start_time,
          end_time: slot.end_time,
          is_available: slot.is_available,
        })),
      };

      const response = await fetch(
        `${BASE_URL}/availabilities/${selectedAvailability.id}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${auth.accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestData),
        }
      );

      const responseData = await response.json();

      if (!response.ok) {
        if (responseData.message?.includes("conflicts with booked slot")) {
          throw new Error(
            `Cannot update time slot because there are existing bookings. Error: ${responseData.message}`
          );
        }
        throw new Error(responseData.message || `Failed to update availability: ${response.status}`);
      }

      if (responseData.success) {
        setSuccess("Availability updated successfully!");
        setShowEditModal(false);
        resetEditForm();
        fetchAvailabilities();
      } else {
        throw new Error(responseData.message || "Failed to update availability");
      }
    } catch (err) {
      console.error("Error updating availability:", err);
      setError(err instanceof Error ? err.message : "Failed to update availability");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAvailability = async () => {
    if (!selectedAvailability) return;

    try {
      setIsSubmitting(true);
      setError("");

      const response = await fetch(
        `${BASE_URL}/availabilities/${selectedAvailability.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${auth.accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(responseData.message || `Failed to delete availability: ${response.status}`);
      }

      if (responseData.success) {
        setSuccess("Availability deleted successfully!");
        setShowDeleteDialog(false);
        setAvailabilities((prev) => prev.filter((avail) => avail.id !== selectedAvailability.id));
        setSelectedAvailability(null);
      } else {
        throw new Error(responseData.message || "Failed to delete availability");
      }
    } catch (err) {
      console.error("Error deleting availability:", err);
      setError(err instanceof Error ? err.message : "Failed to delete availability");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Form helpers
  const resetCreateForm = () => {
    setCreateFormData({
      day_of_weeks: ["monday"],
      is_available: true,
      service_id: "",
      time_slots: [
        { start_time: "09:00", end_time: "10:00", is_available: true },
        { start_time: "10:00", end_time: "11:00", is_available: true },
      ],
    });
    setFormErrors({});
  };

  const resetEditForm = () => {
    setEditFormData({
      time_slots: [],
      is_available: true,
    });
    setFormErrors({});
    setSelectedAvailability(null);
  };

  const openEditModal = (availability: Availability) => {
    setSelectedAvailability(availability);
    setEditFormData({
      time_slots: availability.time_slots.map((slot) => ({
        start_time: slot.start_time,
        end_time: slot.end_time,
        is_available: slot.is_available,
      })),
      is_available: availability.is_available,
    });
    setFormErrors({});
    setShowEditModal(true);
  };

  const openDeleteDialog = (availability: Availability) => {
    setSelectedAvailability(availability);
    setShowDeleteDialog(true);
  };

  const toggleExpandAvailability = (id: string) => {
    setExpandedAvailability(expandedAvailability === id ? null : id);
  };

  const addTimeSlot = () => {
    const lastSlot = createFormData.time_slots[createFormData.time_slots.length - 1];
    const { start, end } = getNextHourSlot(lastSlot.end_time);

    setCreateFormData({
      ...createFormData,
      time_slots: [
        ...createFormData.time_slots,
        { start_time: start, end_time: end, is_available: true },
      ],
    });
  };

  const updateCreateTimeSlot = (index: number, field: keyof TimeSlot, value: any) => {
    const newTimeSlots = [...createFormData.time_slots];
    newTimeSlots[index] = { ...newTimeSlots[index], [field]: value };
    setCreateFormData({ ...createFormData, time_slots: newTimeSlots });
  };

  const removeCreateTimeSlot = (index: number) => {
    const newTimeSlots = createFormData.time_slots.filter((_, i) => i !== index);
    setCreateFormData({ ...createFormData, time_slots: newTimeSlots });
  };

  const addEditTimeSlot = () => {
    const currentSlots = editFormData.time_slots || [];
    const lastSlot = currentSlots[currentSlots.length - 1];
    const { start, end } = getNextHourSlot(lastSlot ? lastSlot.end_time : "08:00");

    setEditFormData({
      ...editFormData,
      time_slots: [
        ...currentSlots,
        { start_time: start, end_time: end, is_available: true },
      ],
    });
  };

  const updateEditTimeSlot = (index: number, field: keyof TimeSlot, value: any) => {
    const currentSlots = editFormData.time_slots || [];
    const newTimeSlots = [...currentSlots];
    newTimeSlots[index] = { ...newTimeSlots[index], [field]: value };
    setEditFormData({ ...editFormData, time_slots: newTimeSlots });
  };

  const removeEditTimeSlot = (index: number) => {
    const currentSlots = editFormData.time_slots || [];
    const newTimeSlots = currentSlots.filter((_, i) => i !== index);
    setEditFormData({ ...editFormData, time_slots: newTimeSlots });
  };

  const toggleDaySelection = (dayValue: string) => {
    setCreateFormData(prev => {
      const currentDays = [...prev.day_of_weeks];
      const dayIndex = currentDays.indexOf(dayValue);
      
      if (dayIndex === -1) {
        // Add day
        return { ...prev, day_of_weeks: [...currentDays, dayValue] };
      } else {
        // Remove day
        currentDays.splice(dayIndex, 1);
        return { ...prev, day_of_weeks: currentDays };
      }
    });
  };

  const formatDayOfWeek = (day: string) => {
    return day.charAt(0).toUpperCase() + day.slice(1);
  };

  // Filtering
  const filteredAvailabilities = availabilities.filter((avail) => {
    const matchesSearch =
      !searchTerm ||
      (avail.service?.session_type &&
        avail.service.session_type.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (avail.day_of_week &&
        avail.day_of_week.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesDay = dayFilter === "all" || avail.day_of_week === dayFilter;
    const matchesService = serviceFilter === "all" || avail.service_id === serviceFilter;

    return matchesSearch && matchesDay && matchesService;
  });

  // Effects
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(""), 5000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-10">
      {/* Prerequisites */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Prerequisites</CardTitle>
              <CardDescription className="text-destructive mt-2 flex gap-2 justify-between items-center">
                <TriangleAlert /> Services
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Link target="_blank" href="/dashboard/Services">
                <Button variant="outline">Go to Services</Button>
              </Link>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Main Content */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Availability Schedule</CardTitle>
              <CardDescription>
                Manage availability for services. Showing {filteredAvailabilities.length} of{" "}
                {availabilities.length} availabilities.
              </CardDescription>
            </div>
            {permissionNames.includes("create_availability") && (
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Availability
              </Button>
            )}
          </div>

          {/* Search and Filters */}
          <div className="mt-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by service or day..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Select value={dayFilter} onValueChange={setDayFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by day" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Days</SelectItem>
                  {daysOfWeek.map((day) => (
                    <SelectItem key={day.value} value={day.value}>
                      {day.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={serviceFilter}
                onValueChange={setServiceFilter}
                disabled={loadingServices}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Filter by service" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Services</SelectItem>
                  {services.map((service) => (
                    <SelectItem key={service.id} value={service.id}>
                      {service.type?.title || "Unknown Service"} - ${service.price}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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

          {/* Availabilities List */}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : filteredAvailabilities.length === 0 ? (
            <div className="text-center py-12">
              <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                <Clock className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">No availabilities found</h3>
              <p className="text-muted-foreground mb-6">
                {searchTerm || dayFilter !== "all" || serviceFilter !== "all"
                  ? "No availabilities match your filters. Try different criteria."
                  : "Create your first availability by clicking the button above"}
              </p>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Availability
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredAvailabilities.map((availability) => (
                <Card key={availability.id} className="overflow-hidden">
                  <div className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleExpandAvailability(availability.id)}
                        >
                          {expandedAvailability === availability.id ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </Button>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <h3 className="font-semibold">
                              {formatDayOfWeek(availability.day_of_week)}
                            </h3>
                            {availability.is_available ? (
                              <Badge className="bg-green-100 text-green-800">Available</Badge>
                            ) : (
                              <Badge variant="outline">Unavailable</Badge>
                            )}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            <span className="font-medium">
                              {availability.service?.type?.title || availability.service?.session_type}
                            </span>
                            <span className="mx-2">•</span>
                            <span>{availability.service?.session_approach}</span>
                            <span className="mx-2">•</span>
                            <span>${availability.service?.price}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="text-sm text-muted-foreground">
                          {availability.time_slots.length} time slots
                        </div>
                        {permissionNames.includes("update_availability") && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditModal(availability)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        )}
                        {permissionNames.includes("delete_availability") && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => openDeleteDialog(availability)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {expandedAvailability === availability.id && (
                      <div className="mt-4 pt-4 border-t">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                          {availability.time_slots.map((slot, index) => (
                            <Card key={slot.id || index} className="border">
                              <CardContent className="p-3">
                                <div className="flex items-center justify-between">
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                      <Clock className="h-4 w-4 text-muted-foreground" />
                                      <span className="font-medium">
                                        {slot.start_time} - {slot.end_time}
                                      </span>
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                      {slot.is_available ? (
                                        <span className="flex items-center gap-1 text-green-600">
                                          <CheckCircle className="h-3 w-3" />
                                          Available
                                        </span>
                                      ) : (
                                        <span className="flex items-center gap-1 text-gray-500">
                                          <XCircle className="h-3 w-3" />
                                          Unavailable
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Availability Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Availability</DialogTitle>
            <DialogDescription>
              Set availability for a specific service across multiple days with time slots.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="service_id">Service *</Label>
                <Select
                  value={createFormData.service_id}
                  onValueChange={(value) =>
                    setCreateFormData({ ...createFormData, service_id: value })
                  }
                  disabled={loadingServices}
                >
                  <SelectTrigger id="service_id">
                    <SelectValue placeholder="Select service" />
                  </SelectTrigger>
                  <SelectContent>
                    {services.map((service) => (
                      <SelectItem key={service.id} value={service.id}>
                        {service.type?.title || "Unknown Service"} - ${service.price} - {service.psychologist.profile.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {formErrors.service_id && (
                  <p className="text-sm text-destructive">{formErrors.service_id}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Days of Week *</Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
                  {daysOfWeek.map((day) => (
                    <Button
                      key={day.value}
                      type="button"
                      variant={createFormData.day_of_weeks.includes(day.value) ? "default" : "outline"}
                      className="justify-start"
                      onClick={() => toggleDaySelection(day.value)}
                    >
                      {createFormData.day_of_weeks.includes(day.value) && (
                        <CheckCircle className="mr-2 h-4 w-4" />
                      )}
                      {day.label}
                    </Button>
                  ))}
                </div>
                {formErrors.day_of_weeks && (
                  <p className="text-sm text-destructive mt-2">{formErrors.day_of_weeks}</p>
                )}
              </div>

              {/* Selected Days Display */}
              {createFormData.day_of_weeks.length > 0 && (
                <div className="flex flex-wrap gap-2 p-2 bg-muted/30 rounded-md">
                  <span className="text-sm text-muted-foreground">Selected days:</span>
                  {createFormData.day_of_weeks.map((day) => (
                    <Badge key={day} variant="secondary" className="gap-1">
                      {formatDayOfWeek(day)}
                      <X
                        className="h-3 w-3 cursor-pointer"
                        onClick={() => toggleDaySelection(day)}
                      />
                    </Badge>
                  ))}
                </div>
              )}

              <div className="flex items-center space-x-2">
                <Switch
                  id="is_available"
                  checked={createFormData.is_available}
                  onCheckedChange={(checked) =>
                    setCreateFormData({ ...createFormData, is_available: checked })
                  }
                />
                <Label htmlFor="is_available">Available on selected days</Label>
              </div>

              {/* Time Slots */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Time Slots *</Label>
                    <p className="text-xs text-muted-foreground mt-1">
                      Use 24-hour format (HH:MM) - e.g., 09:00, 14:30, 21:00
                    </p>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={addTimeSlot}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Time Slot
                  </Button>
                </div>

                {formErrors.time_slots && (
                  <div className="p-2 bg-destructive/10 text-destructive text-sm rounded-md">
                    {formErrors.time_slots}
                  </div>
                )}

                <div className="space-y-3">
                  {createFormData.time_slots.map((slot, index) => (
                    <div key={index} className="flex items-center gap-3 p-3 border rounded-md">
                      <div className="flex-1 grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label htmlFor={`start_time_${index}`} className="text-xs">
                            Start Time (24h)
                          </Label>
                          <Input
                            id={`start_time_${index}`}
                            type="time"
                            value={slot.start_time}
                            onChange={(e) =>
                              updateCreateTimeSlot(index, "start_time", e.target.value)
                            }
                            className="font-mono"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor={`end_time_${index}`} className="text-xs">
                            End Time (24h)
                          </Label>
                          <Input
                            id={`end_time_${index}`}
                            type="time"
                            value={slot.end_time}
                            onChange={(e) =>
                              updateCreateTimeSlot(index, "end_time", e.target.value)
                            }
                            className="font-mono"
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={slot.is_available}
                          onCheckedChange={(checked) =>
                            updateCreateTimeSlot(index, "is_available", checked)
                          }
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeCreateTimeSlot(index)}
                          disabled={createFormData.time_slots.length === 1}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      {formErrors[`time_slot_${index}`] && (
                        <p className="text-xs text-destructive col-span-2">
                          {formErrors[`time_slot_${index}`]}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowCreateModal(false);
                resetCreateForm();
              }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button onClick={handleCreateAvailability} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Availability
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Availability Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Availability</DialogTitle>
            <DialogDescription>
              Update time slots for:{" "}
              {selectedAvailability
                ? `${formatDayOfWeek(selectedAvailability.day_of_week)} - ${
                    selectedAvailability.service?.type?.title ||
                    selectedAvailability.service?.session_type
                  }`
                : "Selected Availability"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="p-3 bg-yellow-50 text-yellow-800 rounded-md text-sm">
                <p className="font-medium">Note:</p>
                <p>
                  You can only update time slots. To change the day or service, please delete this
                  availability and create a new one.
                </p>
              </div>

              {/* Time Slots */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Time Slots *</Label>
                    <p className="text-xs text-muted-foreground mt-1">
                      24-hour format (HH:MM) - e.g., 09:00, 14:30, 21:00
                    </p>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={addEditTimeSlot}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Time Slot
                  </Button>
                </div>

                {formErrors.time_slots && (
                  <div className="p-2 bg-destructive/10 text-destructive text-sm rounded-md">
                    {formErrors.time_slots}
                  </div>
                )}

                <div className="space-y-3">
                  {(editFormData.time_slots || []).map((slot, index) => (
                    <div key={index} className="flex items-center gap-3 p-3 border rounded-md">
                      <div className="flex-1 grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label htmlFor={`edit_start_time_${index}`} className="text-xs">
                            Start Time (24h)
                          </Label>
                          <Input
                            id={`edit_start_time_${index}`}
                            type="time"
                            value={slot.start_time}
                            onChange={(e) =>
                              updateEditTimeSlot(index, "start_time", e.target.value)
                            }
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor={`edit_end_time_${index}`} className="text-xs">
                            End Time (24h)
                          </Label>
                          <Input
                            id={`edit_end_time_${index}`}
                            type="time"
                            value={slot.end_time}
                            onChange={(e) =>
                              updateEditTimeSlot(index, "end_time", e.target.value)
                            }
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeEditTimeSlot(index)}
                          disabled={(editFormData.time_slots || []).length === 1}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      {formErrors[`time_slot_${index}`] && (
                        <p className="text-xs text-destructive col-span-2">
                          {formErrors[`time_slot_${index}`]}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Current Availability Info */}
            <Card className="bg-muted/50">
              <CardContent className="pt-6">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Day:</span>
                    <span className="font-medium">
                      {selectedAvailability
                        ? formatDayOfWeek(selectedAvailability.day_of_week)
                        : "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Service:</span>
                    <span className="font-medium">
                      {selectedAvailability?.service?.type?.title ||
                        selectedAvailability?.service?.session_type}{" "}
                      ({selectedAvailability?.service?.session_approach})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Price:</span>
                    <span>${selectedAvailability?.service?.price}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Created:</span>
                    <span>
                      {selectedAvailability
                        ? new Date(selectedAvailability.createdAt).toLocaleDateString()
                        : "N/A"}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowEditModal(false);
                resetEditForm();
              }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button onClick={handleUpdateAvailability} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Update Availability
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                This action cannot be undone. This will permanently delete the availability:
                <div className="mt-2 p-3 bg-muted/30 rounded-md">
                  <div className="font-semibold">
                    {selectedAvailability
                      ? formatDayOfWeek(selectedAvailability.day_of_week)
                      : "Unknown Day"}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline">
                      {selectedAvailability?.service?.type?.title ||
                        selectedAvailability?.service?.session_type}
                    </Badge>
                    {selectedAvailability?.is_available ? (
                      <Badge className="bg-green-100 text-green-800">Available</Badge>
                    ) : (
                      <Badge variant="outline">Unavailable</Badge>
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">
                    {selectedAvailability?.time_slots.length || 0} time slots
                  </div>
                  <div className="text-sm mt-2">
                    {selectedAvailability?.time_slots
                      ?.map((slot) => `${slot.start_time}-${slot.end_time}`)
                      .join(", ")}
                  </div>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAvailability}
              disabled={isSubmitting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}