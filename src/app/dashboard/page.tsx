"use client";

import { API_BASE_URL } from "@/lib/config";
import { useState, useEffect } from "react";
import CardList from "@/components/CardList";
import AppAreaChart from "@/components/charts/AppAreaChart";
import AppBarChart from "@/components/charts/appBarChart";
import AppPieChart from "@/components/charts/AppPieChart";
import BounceLoader from "./loading";
import { useAuthGuard } from "@/lib/hooks/useAuthGuard";
import { useAuth } from "@/contexts/authContext";
import { CircleAlert } from "lucide-react";

// Types
export interface DashboardData {
  users: {
    totalPsychologists: number;
    totalActivePsychologists: number;
    totalUsers: number;
    totalActiveUsers: number;
  };
  appointments: {
    totalAppointments: number;
    totalPendingAppointments: number;
    totalCancelledAppointments: number;
    totalRejectedAppointments: number;
    totalCompletedAppointments: number;
  };
  totalRevenue: number;
  monthlyRevenue: Array<{
    month: string;
    revenue: number;
  }>;
  monthlyAppointments: Array<{
    month: string;
    total: number;
  }>;
}

export interface ApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  meta: null;
  data: DashboardData;
}

const BASE_URL =
  API_BASE_URL;

export default function Home() {
  const { loading: authLoading, isAuthenticated } = useAuthGuard();
  const { auth } = useAuth();
  
  // Dashboard data state
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  // Fetch dashboard data once
  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!auth?.accessToken) return;

      try {
        setDataLoading(true);
        setDataError(null);

        const response = await fetch(`${BASE_URL}/admin-auth/dashboard-analytics`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${auth.accessToken}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch data: ${response.status}`);
        }

        const result: ApiResponse = await response.json();

        if (result.success && result.data) {
          setDashboardData(result.data);
        } else {
          throw new Error(result.message || "Failed to fetch data");
        }
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
        setDataError(err instanceof Error ? err.message : "Failed to load dashboard data");
      } finally {
        setDataLoading(false);
      }
    };

    if (isAuthenticated && auth?.accessToken) {
      fetchDashboardData();
    }
  }, [isAuthenticated, auth?.accessToken]);

  // Show loading while checking auth
  if (authLoading) return <BounceLoader />;

  // Redirect if not authenticated (handled by useAuthGuard)
  if (!isAuthenticated) return null;

  // Show loading while fetching data
  if (dataLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <BounceLoader />
      </div>
    );
  }

  // Show error if data fetch failed
  if (dataError || !dashboardData) {
    return (
      <div className="w-full rounded-md border border-red-500/50 px-4 py-3 text-red-600">
        <p className="text-sm">
          <CircleAlert
            className="me-3 -mt-0.5 inline-flex opacity-60"
            size={16}
            aria-hidden="true"
          />
          Error loading dashboard data: {dataError || "Unknown error"}
          <button
            onClick={() => window.location.reload()}
            className="ml-4 text-sm underline hover:no-underline"
          >
            Retry
          </button>
        </p>
      </div>
    );
  }

  // Authenticated dashboard with data
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-4 gap-4">
      <div className="bg-primary-foreground p-4 rounded-lg lg:col-span-2 xl:col-span-1 2xl:col-span-2">
        <AppBarChart data={dashboardData} />
      </div>
      <div className="bg-primary-foreground p-4 rounded-lg 2xl:col-span-2">
        <CardList 
          title="Monthly Appointments" 
          data={dashboardData}
        />
      </div>
      <div className="bg-primary-foreground p-4 rounded-lg 2xl:col-span-2">
        <AppPieChart data={dashboardData} />
      </div>
      <div className="bg-primary-foreground p-4 rounded-lg lg:col-span-2 xl:col-span-1 2xl:col-span-2">
        <AppAreaChart data={dashboardData} />
      </div>
    </div>
  );
}