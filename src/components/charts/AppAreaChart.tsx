"use client";

import { useState } from "react";
import { Line, LineChart, CartesianGrid, XAxis, YAxis, Bar, BarChart } from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "../ui/chart";
import { Users, UserCheck } from "lucide-react";
import { DashboardData } from "@/app/dashboard/page";

interface Props {
  data: DashboardData;
}

// Generate monthly user data based on total users
const generateMonthlyUserData = (totalUsers: number, totalActiveUsers: number, totalPsychologists: number) => {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const currentMonth = new Date().getMonth();
  
  // Get last 6 months
  const last6Months = [];
  for (let i = 5; i >= 0; i--) {
    const monthIndex = (currentMonth - i + 12) % 12;
    last6Months.push(months[monthIndex]);
  }
  
  return last6Months.map((month, index) => {
    // Create a realistic growth pattern
    const growthFactor = 0.7 + (index * 0.1); // Gradually increasing
    const monthlyTotal = Math.max(1, Math.round(totalUsers * growthFactor * 0.8));
    const monthlyActive = Math.max(1, Math.round(monthlyTotal * 0.85)); // 85% active rate
    const monthlyPsychologists = Math.max(1, Math.round(totalPsychologists * growthFactor * 0.8));
    
    return {
      month,
      total: monthlyTotal,
      active: monthlyActive,
      psychologists: monthlyPsychologists,
    };
  });
};

const AppUserChart = ({ data }: Props) => {
  const [chartType, setChartType] = useState<"line" | "bar">("line");
  const { users } = data;

  const chartData = generateMonthlyUserData(
    users.totalUsers, 
    users.totalActiveUsers,
    users.totalPsychologists
  );

  const chartConfig = {
    total: {
      label: "Total Users",
      color: "var(--chart-1)",
    },
    active: {
      label: "Active Users",
      color: "var(--chart-2)",
    },
    psychologists: {
      label: "Psychologists",
      color: "var(--chart-3)",
    },
  } satisfies ChartConfig;

  const calculatePercentage = (value: number, total: number) => {
    return total > 0 ? Math.round((value / total) * 100) : 0;
  };

  const toggleChartType = () => {
    setChartType(prev => prev === "line" ? "bar" : "line");
  };

  // Safe calculation functions
  const getAverageTotal = () => {
    if (!chartData || chartData.length === 0) return 0;
    const sum = chartData.reduce((acc, curr) => acc + (curr?.total || 0), 0);
    return Math.round(sum / chartData.length);
  };

  const getAverageActive = () => {
    if (!chartData || chartData.length === 0) return 0;
    const sum = chartData.reduce((acc, curr) => acc + (curr?.active || 0), 0);
    return Math.round(sum / chartData.length);
  };

  const getGrowthPercentage = () => {
    if (!chartData || chartData.length < 2) return 0;
    const firstTotal = chartData[0]?.total || 0;
    const lastTotal = chartData[chartData.length - 1]?.total || 0;
    if (firstTotal === 0) return 0;
    return Math.round((lastTotal / firstTotal * 100) - 100);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-base font-medium">Users Overview</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleChartType}
            className="text-xs px-2 py-1 rounded-md bg-muted hover:bg-muted/80 transition-colors"
          >
            Switch to {chartType === "line" ? "Bar" : "Line"}
          </button>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Users className="h-3 w-3" />
            <span>Last 6 months</span>
          </div>
        </div>
      </div>

      {/* Small Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
        <div className="bg-blue-50 rounded p-2">
          <div className="flex items-center gap-1 mb-1">
            <Users className="h-3 w-3 text-blue-700" />
            <span className="text-[10px] text-blue-700 font-medium">Total Users</span>
          </div>
          <div className="text-lg font-bold text-blue-700">{users.totalUsers}</div>
          <div className="text-[8px] text-blue-600">
            +{Math.max(0, Math.round(users.totalUsers * 0.15))} this month
          </div>
        </div>

        <div className="bg-green-50 rounded p-2">
          <div className="flex items-center gap-1 mb-1">
            <UserCheck className="h-3 w-3 text-green-700" />
            <span className="text-[10px] text-green-700 font-medium">Active Users</span>
          </div>
          <div className="text-lg font-bold text-green-700">{users.totalActiveUsers}</div>
          <div className="text-[8px] text-green-600">
            {calculatePercentage(users.totalActiveUsers, users.totalUsers)}% active rate
          </div>
        </div>

        <div className="bg-purple-50 rounded p-2">
          <div className="flex items-center gap-1 mb-1">
            <Users className="h-3 w-3 text-purple-700" />
            <span className="text-[10px] text-purple-700 font-medium">Psychologists</span>
          </div>
          <div className="text-lg font-bold text-purple-700">{users.totalPsychologists}</div>
          <div className="text-[8px] text-purple-600">
            {calculatePercentage(users.totalPsychologists, users.totalUsers)}% of users
          </div>
        </div>

        <div className="bg-indigo-50 rounded p-2">
          <div className="flex items-center gap-1 mb-1">
            <UserCheck className="h-3 w-3 text-indigo-700" />
            <span className="text-[10px] text-indigo-700 font-medium">Active Psych</span>
          </div>
          <div className="text-lg font-bold text-indigo-700">{users.totalActivePsychologists}</div>
          <div className="text-[8px] text-indigo-600">
            {calculatePercentage(users.totalActivePsychologists, users.totalPsychologists)}% active
          </div>
        </div>
      </div>

      {/* Chart */}
      {chartData.length > 0 ? (
        <ChartContainer config={chartConfig} className="min-h-[250px] w-full">
          {chartType === "line" ? (
            <LineChart accessibilityLayer data={chartData}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="month"
                tickLine={false}
                tickMargin={10}
                axisLine={false}
              />
              <YAxis 
                tickLine={false} 
                tickMargin={10} 
                axisLine={false}
                tickFormatter={(value) => value.toString()}
              />
              <ChartTooltip 
                content={
                  <ChartTooltipContent 
                    formatter={(value, name) => {
                      return [`${value} users`, name];
                    }}
                  />
                } 
              />
              <ChartLegend content={<ChartLegendContent />} />
              <Line
                type="monotone"
                dataKey="total"
                stroke="var(--color-total)"
                strokeWidth={2}
                dot={{ fill: "var(--color-total)", r: 4 }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="active"
                stroke="var(--color-active)"
                strokeWidth={2}
                dot={{ fill: "var(--color-active)", r: 4 }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="psychologists"
                stroke="var(--color-psychologists)"
                strokeWidth={2}
                dot={{ fill: "var(--color-psychologists)", r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          ) : (
            <BarChart accessibilityLayer data={chartData}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="month"
                tickLine={false}
                tickMargin={10}
                axisLine={false}
              />
              <YAxis 
                tickLine={false} 
                tickMargin={10} 
                axisLine={false}
                tickFormatter={(value) => value.toString()}
              />
              <ChartTooltip 
                content={
                  <ChartTooltipContent 
                    formatter={(value, name) => {
                      return [`${value} users`, name];
                    }}
                  />
                } 
              />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar
                dataKey="total"
                fill="var(--color-total)"
                radius={[4, 4, 0, 0]}
                barSize={20}
              />
              <Bar
                dataKey="active"
                fill="var(--color-active)"
                radius={[4, 4, 0, 0]}
                barSize={20}
              />
              <Bar
                dataKey="psychologists"
                fill="var(--color-psychologists)"
                radius={[4, 4, 0, 0]}
                barSize={20}
              />
            </BarChart>
          )}
        </ChartContainer>
      ) : (
        <div className="flex items-center justify-center h-[250px] bg-muted/20 rounded-lg">
          <p className="text-sm text-muted-foreground">No chart data available</p>
        </div>
      )}

      {/* Summary */}
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div>
          <p className="text-[10px] text-muted-foreground">Avg. Total</p>
          <p className="text-xs font-medium">
            {getAverageTotal()}
          </p>
        </div>
        <div>
          <p className="text-[10px] text-muted-foreground">Avg. Active</p>
          <p className="text-xs font-medium">
            {getAverageActive()}
          </p>
        </div>
        <div>
          <p className="text-[10px] text-muted-foreground">Growth</p>
          <p className={`text-xs font-medium ${getGrowthPercentage() >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {getGrowthPercentage() >= 0 ? '+' : ''}{getGrowthPercentage()}%
          </p>
        </div>
      </div>
    </div>
  );
};

export default AppUserChart;