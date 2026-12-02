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
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2,
  Search,
  Calendar,
  Clock,
  User,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  FileText,
  Video,
  Headphones,
  DollarSign,
  Edit,
  CheckCircle,
  XCircle,
  Clock4,
  AlertCircle,
  Filter,
} from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";

const BASE_URL =
  API_BASE_URL;

// Interfaces
interface Patient {
  id: string;
  email: string;
  user_type: string;
  status: string;
  is_online: boolean;
  last_login_at: string;
  profile?: {
    name: string;
    number?: string;
    avatar?: string;
  };
}

interface Psychologist {
  id: string;
  email: string;
  user_type: string;
  status: string;
  is_online: boolean;
  profile: {
    name: string;
    number?: string;
    avatar?: string;
  };
}

interface Service {
  id: string;
  session_type: string;
  session_approach: string;
  price: number;
  psychologist: Psychologist;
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

interface Appointment {
  id: string;
  name: string;
  age: string;
  gender: string;
  email: string;
  phone: string;
  address: string;
  profession: string;
  issues: string[];
  corporate_coverage: boolean;
  coverage_file: string | null;
  session_type: string;
  session_approach: string;
  appointment_date: string;
  appointment_start_time: string;
  appointment_end_time: string;
  appointment_price: string;
  status: "pending" | "confirmed" | "completed" | "cancelled" | "no_show";
  createdAt: string;
  updatedAt: string;
  patient: Patient;
  service: Service;
  counselling_type: CounsellingType;
}

interface AppointmentsApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: Appointment[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface UpdateAppointmentData {
  status?: string;
}

// Status options
const STATUS_OPTIONS = [
  {
    value: "pending",
    label: "Pending",
    color: "bg-yellow-100 text-yellow-800",
    icon: Clock4,
  },
  {
    value: "confirmed",
    label: "Confirmed",
    color: "bg-blue-100 text-blue-800",
    icon: CheckCircle,
  },
  {
    value: "completed",
    label: "Completed",
    color: "bg-green-100 text-green-800",
    icon: CheckCircle,
  },
  {
    value: "cancelled",
    label: "Cancelled",
    color: "bg-red-100 text-red-800",
    icon: XCircle,
  },
  {
    value: "no_show",
    label: "No Show",
    color: "bg-gray-100 text-gray-800",
    icon: AlertCircle,
  },
];

// Status color mapping
const getStatusColor = (status: string) => {
  const option = STATUS_OPTIONS.find((opt) => opt.value === status);
  return option ? option.color : "bg-gray-100 text-gray-800";
};

// Status icon
const getStatusIcon = (status: string) => {
  const option = STATUS_OPTIONS.find((opt) => opt.value === status);
  return option ? option.icon : AlertCircle;
};

// Format currency
const formatCurrency = (amount: string | number) => {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "BDT",
    minimumFractionDigits: 0,
  }).format(num || 0);
};

// Format date
const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

// Format time
const formatTime = (timeString: string) => {
  return new Date(`2000-01-01T${timeString}`).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

// Calculate duration
const calculateDuration = (start: string, end: string) => {
  const startTime = new Date(`2000-01-01T${start}`);
  const endTime = new Date(`2000-01-01T${end}`);
  const diff = endTime.getTime() - startTime.getTime();
  const minutes = Math.floor(diff / 60000);
  return `${minutes} min`;
};

export default function AppointmentsPage() {
  const { auth, getPermissionNames } = useAuth();

  const permissionNames = getPermissionNames();
  const { loading: authLoading } = useAuthGuard();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  });

  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] =
    useState<Appointment | null>(null);
  const [formData, setFormData] = useState<UpdateAppointmentData>({
    status: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("");

  // Fetch appointments
  const fetchAppointments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const accessToken = auth.accessToken;

      if (!accessToken) {
        setError("No authentication token found");
        return;
      }

      let url = `${BASE_URL}/appointments?page=${pagination.page}&limit=${pagination.limit}`;

      if (statusFilter !== "all") {
        url += `&status=${statusFilter}`;
      }

      if (dateFilter) {
        url += `&date=${dateFilter}`;
      }

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch appointments: ${response.status}`);
      }

      const result: AppointmentsApiResponse = await response.json();

      if (result.success) {
        setAppointments(result.data);
        setPagination(result.meta);
      } else {
        throw new Error(result.message || "Failed to fetch appointments");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [
    auth.accessToken,
    pagination.page,
    pagination.limit,
    statusFilter,
    dateFilter,
  ]);

  useEffect(() => {
    if (!authLoading) {
      fetchAppointments();
    }
  }, [authLoading, fetchAppointments]);

  // Open details modal
  const openDetailsModal = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setShowDetailsModal(true);
  };

  // Open edit modal
  const openEditModal = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setFormData({
      status: appointment.status,
    });
    setShowEditModal(true);
  };

  // Handle update appointment
  const handleUpdateAppointment = async () => {
    if (!selectedAppointment || !formData.status) return;

    try {
      setIsSubmitting(true);
      setError("");

      const requestData = {
        status: formData.status,
      };

      const response = await fetch(
        `${BASE_URL}/appointments/${selectedAppointment.id}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${auth.accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestData),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update appointment");
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Appointment status updated successfully!");
        setShowEditModal(false);

        // Update local state
        setAppointments((prev) =>
          prev.map((appt) =>
            appt.id === selectedAppointment.id
              ? {
                  ...appt,
                  status: formData.status as any,
                  updatedAt: new Date().toISOString(),
                }
              : appt
          )
        );

        setSelectedAppointment((prev) =>
          prev
            ? {
                ...prev,
                status: formData.status as any,
                updatedAt: new Date().toISOString(),
              }
            : null
        );
      } else {
        throw new Error(result.message || "Failed to update appointment");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update appointment"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filter appointments by search term
  const filteredAppointments = appointments.filter(
    (appointment) =>
      appointment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      appointment.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      appointment.phone.includes(searchTerm) ||
      appointment.patient?.email
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
  );

  // Pagination handlers
  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= pagination.totalPages) {
      setPagination((prev) => ({ ...prev, page }));
    }
  };

  // Get session icon
  const getSessionIcon = (sessionType: string) => {
    switch (sessionType.toLowerCase()) {
      case "online":
        return <Video className="h-4 w-4" />;
      case "offline":
        return <Headphones className="h-4 w-4" />;
      default:
        return <Video className="h-4 w-4" />;
    }
  };

  // Get session approach label
  const getSessionApproachLabel = (approach: string) => {
    switch (approach.toLowerCase()) {
      case "video":
        return "Video Call";
      case "audio":
        return "Audio Call";
      case "chat":
        return "Chat";
      default:
        return approach;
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
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Appointments</CardTitle>
              <CardDescription>
                Manage all patient appointments. Showing{" "}
                {filteredAppointments.length} of {pagination.total}{" "}
                appointments.
              </CardDescription>
            </div>
          </div>

          {/* Search and Filters */}
          <div className="mt-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name, email, or phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    {STATUS_OPTIONS.map((status) => (
                      <SelectItem key={status.value} value={status.value}>
                        <div className="flex items-center gap-2">
                          <status.icon className="h-4 w-4" />
                          {status.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="pl-10"
                />
                {dateFilter && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-1 top-1/2 transform -translate-y-1/2"
                    onClick={() => setDateFilter("")}
                  >
                    Clear
                  </Button>
                )}
              </div>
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

          {/* Appointments Grid */}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : filteredAppointments.length === 0 ? (
            <div className="text-center py-12">
              <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                <Calendar className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">
                No appointments found
              </h3>
              <p className="text-muted-foreground">
                {searchTerm || statusFilter !== "all" || dateFilter
                  ? "No appointments match your filters. Try different criteria."
                  : "No appointments scheduled yet."}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredAppointments.map((appointment) => {
                  const StatusIcon = getStatusIcon(appointment.status);
                  const sessionIcon = getSessionIcon(appointment.session_type);

                  return (
                    <Card
                      key={appointment.id}
                      className="cursor-pointer hover:shadow-lg transition-shadow"
                      onClick={() => openDetailsModal(appointment)}
                    >
                      <CardContent className="p-6">
                        <div className="space-y-4">
                          {/* Header */}
                          <div className="flex items-start justify-between">
                            <div>
                              <h3 className="font-semibold text-lg truncate">
                                {appointment.name}
                              </h3>
                              <p className="text-sm text-muted-foreground">
                                {appointment.age} yrs • {appointment.gender}
                              </p>
                            </div>
                            <Badge
                              className={`${getStatusColor(
                                appointment.status
                              )} flex items-center gap-1`}
                            >
                              <StatusIcon className="h-3 w-3" />
                              {STATUS_OPTIONS.find(
                                (s) => s.value === appointment.status
                              )?.label || appointment.status}
                            </Badge>
                          </div>

                          {/* Date & Time */}
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-sm">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              <span className="font-medium">
                                {formatDate(appointment.appointment_date)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-sm">
                              <Clock className="h-4 w-4 text-muted-foreground" />
                              <span>
                                {formatTime(appointment.appointment_start_time)}{" "}
                                - {formatTime(appointment.appointment_end_time)}
                              </span>
                              <span className="text-muted-foreground">
                                (
                                {calculateDuration(
                                  appointment.appointment_start_time,
                                  appointment.appointment_end_time
                                )}
                                )
                              </span>
                            </div>
                          </div>

                          {/* Session Info */}
                          <div className="flex items-center gap-2 text-sm">
                            {sessionIcon}
                            <span>
                              {getSessionApproachLabel(
                                appointment.session_approach
                              )}
                            </span>
                          </div>

                          {/* Counselling Type */}
                          <div className="text-sm">
                            <span className="font-medium">Service: </span>
                            <span className="text-muted-foreground">
                              {appointment.counselling_type.title}
                            </span>
                          </div>

                          {/* Price */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1 text-sm font-medium">
                              <DollarSign className="h-4 w-4 text-green-600" />
                              {formatCurrency(appointment.appointment_price)}
                            </div>
                            {permissionNames.includes("update_appointment") && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEditModal(appointment);
                                }}
                              >
                                <Edit className="h-4 w-4 mr-1" />
                                Edit
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="mt-8">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      Page {pagination.page} of {pagination.totalPages} •{" "}
                      {pagination.total} total appointments
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange(pagination.page - 1)}
                        disabled={pagination.page === 1}
                      >
                        Previous
                      </Button>
                      <div className="flex items-center space-x-1">
                        {Array.from(
                          { length: Math.min(5, pagination.totalPages) },
                          (_, i) => {
                            let pageNum;
                            if (pagination.totalPages <= 5) {
                              pageNum = i + 1;
                            } else if (pagination.page <= 3) {
                              pageNum = i + 1;
                            } else if (
                              pagination.page >=
                              pagination.totalPages - 2
                            ) {
                              pageNum = pagination.totalPages - 4 + i;
                            } else {
                              pageNum = pagination.page - 2 + i;
                            }

                            return (
                              <Button
                                key={pageNum}
                                variant={
                                  pagination.page === pageNum
                                    ? "default"
                                    : "outline"
                                }
                                size="sm"
                                onClick={() => handlePageChange(pageNum)}
                              >
                                {pageNum}
                              </Button>
                            );
                          }
                        )}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange(pagination.page + 1)}
                        disabled={pagination.page === pagination.totalPages}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Appointment Details Modal */}
      <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedAppointment && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center justify-between">
                  <span>Appointment Details</span>
                  <Badge
                    className={`${getStatusColor(selectedAppointment.status)}`}
                  >
                    {STATUS_OPTIONS.find(
                      (s) => s.value === selectedAppointment.status
                    )?.label || selectedAppointment.status}
                  </Badge>
                </DialogTitle>
                <DialogDescription>
                  Appointment ID: {selectedAppointment.id}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6 py-4">
                {/* Patient Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Patient Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <Label>Name</Label>
                      </div>
                      <div className="text-sm">{selectedAppointment.name}</div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <Label>Email</Label>
                      </div>
                      <div className="text-sm">{selectedAppointment.email}</div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <Label>Phone</Label>
                      </div>
                      <div className="text-sm">{selectedAppointment.phone}</div>
                    </div>

                    <div className="space-y-2">
                      <Label>Age & Gender</Label>
                      <div className="text-sm">
                        {selectedAppointment.age} years •{" "}
                        {selectedAppointment.gender}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Briefcase className="h-4 w-4 text-muted-foreground" />
                        <Label>Profession</Label>
                      </div>
                      <div className="text-sm">
                        {selectedAppointment.profession}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <Label>Address</Label>
                      </div>
                      <div className="text-sm">
                        {selectedAppointment.address}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Appointment Details */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Appointment Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Date & Time</Label>
                      <div className="text-sm">
                        {formatDate(selectedAppointment.appointment_date)} •{" "}
                        {formatTime(selectedAppointment.appointment_start_time)}{" "}
                        - {formatTime(selectedAppointment.appointment_end_time)}
                        <span className="text-muted-foreground ml-2">
                          (
                          {calculateDuration(
                            selectedAppointment.appointment_start_time,
                            selectedAppointment.appointment_end_time
                          )}
                          )
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Session Type</Label>
                      <div className="flex items-center gap-2 text-sm">
                        {getSessionIcon(selectedAppointment.session_type)}
                        <span className="capitalize">
                          {selectedAppointment.session_type}
                        </span>
                        <span className="text-muted-foreground">•</span>
                        <span>
                          {getSessionApproachLabel(
                            selectedAppointment.session_approach
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Counselling Type</Label>
                      <div className="text-sm">
                        {selectedAppointment.counselling_type.title}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Duration:{" "}
                        {selectedAppointment.counselling_type.duration} min
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Price</Label>
                      <div className="flex items-center gap-1 text-sm font-medium">
                        <DollarSign className="h-4 w-4 text-green-600" />
                        {formatCurrency(selectedAppointment.appointment_price)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Issues */}
                {selectedAppointment.issues.length > 0 && (
                  <div className="space-y-2">
                    <Label>Reported Issues</Label>
                    <div className="flex flex-wrap gap-2">
                      {selectedAppointment.issues.map((issue, index) => (
                        <Badge key={index} variant="outline">
                          {issue}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Corporate Coverage */}
                <div className="space-y-2">
                  <Label>Corporate Coverage</Label>
                  <div className="text-sm">
                    {selectedAppointment.corporate_coverage ? (
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <span>Yes</span>
                        {selectedAppointment.coverage_file && (
                          <a
                            href={selectedAppointment.coverage_file}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline flex items-center gap-1"
                          >
                            <FileText className="h-3 w-3" />
                            View Coverage File
                          </a>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <XCircle className="h-4 w-4 text-red-600" />
                        <span>No</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Psychologist Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Psychologist</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Name</Label>
                      <div className="text-sm">
                        {selectedAppointment.service.psychologist.profile.name}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Email</Label>
                      <div className="text-sm">
                        {selectedAppointment.service.psychologist.email}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Status</Label>
                      <div className="flex items-center gap-2">
                        {selectedAppointment.service.psychologist.is_online ? (
                          <>
                            <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                            <span className="text-sm">Online</span>
                          </>
                        ) : (
                          <>
                            <div className="h-2 w-2 rounded-full bg-gray-400" />
                            <span className="text-sm">Offline</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Dates */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                  <div className="space-y-2">
                    <Label>Created</Label>
                    <div className="text-sm">
                      {formatDate(selectedAppointment.createdAt)}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Last Updated</Label>
                    <div className="text-sm">
                      {formatDate(selectedAppointment.updatedAt)}
                    </div>
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setShowDetailsModal(false)}
                >
                  Close
                </Button>
                <Button
                  onClick={() => {
                    setShowDetailsModal(false);
                    openEditModal(selectedAppointment);
                  }}
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Status
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Appointment Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Update Appointment Status</DialogTitle>
            <DialogDescription>
              Update status for:{" "}
              <span className="font-medium">{selectedAppointment?.name}</span>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="status">Status *</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData({ status: value })}
                >
                  <SelectTrigger id="status">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((status) => {
                      const Icon = status.icon;
                      return (
                        <SelectItem key={status.value} value={status.value}>
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4" />
                            {status.label}
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              {/* Appointment Info */}
              <Card className="bg-muted/50">
                <CardContent className="pt-6">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Patient:
                      </span>
                      <span className="font-medium">
                        {selectedAppointment?.name}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Date:
                      </span>
                      <span>
                        {selectedAppointment &&
                          formatDate(selectedAppointment.appointment_date)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Time:
                      </span>
                      <span>
                        {selectedAppointment &&
                          formatTime(
                            selectedAppointment.appointment_start_time
                          )}{" "}
                        -{" "}
                        {selectedAppointment &&
                          formatTime(selectedAppointment.appointment_end_time)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Current Status:
                      </span>
                      <Badge
                        className={
                          selectedAppointment
                            ? getStatusColor(selectedAppointment.status)
                            : ""
                        }
                      >
                        {selectedAppointment &&
                          STATUS_OPTIONS.find(
                            (s) => s.value === selectedAppointment.status
                          )?.label}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowEditModal(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleUpdateAppointment}
              disabled={isSubmitting || !formData.status}
            >
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Update Status
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
