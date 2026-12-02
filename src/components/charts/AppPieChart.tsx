"use client";

import { Pie, PieChart, Label, Cell } from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "../ui/chart";
import { Calendar, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Card } from "../ui/card";
import { DashboardData } from "@/app/dashboard/page";

interface Props {
  data: DashboardData;
}

const AppPieChart = ({ data }: Props) => {
  const { appointments } = data;

  // Color mapping for different statuses
  const statusColors = {
    completed: "#22c55e", // Green
    pending: "#eab308",    // Yellow
    cancelled: "#ef4444",  // Red
    rejected: "#6b7280",   // Gray
  };

  const chartConfig = {
    completed: {
      label: "Completed",
      color: statusColors.completed,
    },
    pending: {
      label: "Pending",
      color: statusColors.pending,
    },
    cancelled: {
      label: "Cancelled",
      color: statusColors.cancelled,
    },
    rejected: {
      label: "Rejected",
      color: statusColors.rejected,
    },
  } satisfies ChartConfig;

  const chartData = [
    {
      status: "completed",
      count: appointments.totalCompletedAppointments,
      color: statusColors.completed,
      label: "Completed",
    },
    {
      status: "pending",
      count: appointments.totalPendingAppointments,
      color: statusColors.pending,
      label: "Pending",
    },
    {
      status: "cancelled",
      count: appointments.totalCancelledAppointments,
      color: statusColors.cancelled,
      label: "Cancelled",
    },
    {
      status: "rejected",
      count: appointments.totalRejectedAppointments,
      color: statusColors.rejected,
      label: "Rejected",
    },
  ].filter(item => item.count > 0);

  const calculateTrend = () => {
    try {
      const uniqueMonths = new Map();
      data.monthlyAppointments.forEach(item => {
        if (!uniqueMonths.has(item.month)) {
          uniqueMonths.set(item.month, item);
        }
      });

      const sortedData = Array.from(uniqueMonths.values())
        .sort((a, b) => a.month.localeCompare(b.month));

      if (sortedData.length >= 2) {
        const lastMonth = sortedData[sortedData.length - 1].total;
        const previousMonth = sortedData[sortedData.length - 2].total;
        
        if (previousMonth > 0) {
          const percentageChange = ((lastMonth - previousMonth) / previousMonth) * 100;
          return {
            percentage: Math.abs(Math.round(percentageChange * 10) / 10),
            direction: percentageChange > 0 ? "up" : percentageChange < 0 ? "down" : "stable",
          };
        }
      }
      return { percentage: 0, direction: "stable" as const };
    } catch {
      return { percentage: 0, direction: "stable" as const };
    }
  };

  const trendData = calculateTrend();

  const getTrendIcon = () => {
    switch (trendData.direction) {
      case "up":
        return <TrendingUp className="h-3 w-3 text-green-500" />;
      case "down":
        return <TrendingDown className="h-3 w-3 text-red-500" />;
      default:
        return <Minus className="h-3 w-3 text-gray-500" />;
    }
  };

  const getTrendText = () => {
    if (trendData.direction === "stable") {
      return "No change from last month";
    }
    return `${trendData.direction === "up" ? "Up" : "Down"} ${trendData.percentage}% from last month`;
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-base font-medium">Appointments Overview</h1>
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Calendar className="h-3 w-3" />
          <span>Current</span>
        </div>
      </div>

      <ChartContainer config={chartConfig} className="mx-auto aspect-square max-h-[200px]">
        <PieChart>
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent hideLabel formatter={(value) => `${value} appointments`} />}
          />
          <Pie
            data={chartData}
            dataKey="count"
            nameKey="status"
            innerRadius={60}
            outerRadius={80}
            strokeWidth={2}
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
            <Label
              content={({ viewBox }) => {
                if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                  return (
                    <text
                      x={viewBox.cx}
                      y={viewBox.cy}
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      <tspan
                        x={viewBox.cx}
                        y={viewBox.cy}
                        className="fill-foreground text-xl font-bold"
                      >
                        {appointments.totalAppointments}
                      </tspan>
                      <tspan
                        x={viewBox.cx}
                        y={(viewBox.cy || 0) + 16}
                        className="fill-muted-foreground text-[10px]"
                      >
                        Total
                      </tspan>
                    </text>
                  );
                }
              }}
            />
          </Pie>
        </PieChart>
      </ChartContainer>

      {/* Smaller Status Cards */}
      <div className="mt-4 grid grid-cols-4 gap-1.5">
        <div className="bg-green-50 rounded p-1.5 text-center">
          <div className="text-[10px] text-green-700 font-medium">Completed</div>
          <div className="text-sm font-bold text-green-700">{appointments.totalCompletedAppointments}</div>
          <div className="text-[8px] text-green-600">
            {Math.round((appointments.totalCompletedAppointments / appointments.totalAppointments) * 100)}%
          </div>
        </div>
        <div className="bg-yellow-50 rounded p-1.5 text-center">
          <div className="text-[10px] text-yellow-700 font-medium">Pending</div>
          <div className="text-sm font-bold text-yellow-700">{appointments.totalPendingAppointments}</div>
          <div className="text-[8px] text-yellow-600">
            {Math.round((appointments.totalPendingAppointments / appointments.totalAppointments) * 100)}%
          </div>
        </div>
        <div className="bg-red-50 rounded p-1.5 text-center">
          <div className="text-[10px] text-red-700 font-medium">Cancelled</div>
          <div className="text-sm font-bold text-red-700">{appointments.totalCancelledAppointments}</div>
          <div className="text-[8px] text-red-600">
            {Math.round((appointments.totalCancelledAppointments / appointments.totalAppointments) * 100)}%
          </div>
        </div>
        <div className="bg-gray-50 rounded p-1.5 text-center">
          <div className="text-[10px] text-gray-700 font-medium">Rejected</div>
          <div className="text-sm font-bold text-gray-700">{appointments.totalRejectedAppointments}</div>
          <div className="text-[8px] text-gray-600">
            {Math.round((appointments.totalRejectedAppointments / appointments.totalAppointments) * 100)}%
          </div>
        </div>
      </div>

      {/* Compact Legend */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        {chartData.map((item) => (
          <div key={item.status} className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
            <span className="text-[10px] text-muted-foreground capitalize">{item.status}</span>
          </div>
        ))}
      </div>

      {/* Trend Indicator */}
      <div className="mt-3 flex items-center justify-center gap-1 text-[10px]">
        {getTrendIcon()}
        <span className="text-muted-foreground">{getTrendText()}</span>
      </div>
    </div>
  );
};

export default AppPieChart;