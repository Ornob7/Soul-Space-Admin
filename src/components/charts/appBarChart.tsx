"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "../ui/chart";
import { Card, CardContent } from "../ui/card";
import { DashboardData } from "@/app/dashboard/page";

interface Props {
  data: DashboardData;
}

const AppBarChart = ({ data }: Props) => {
  // Process monthly revenue data - remove duplicates by keeping unique months
  const processRevenueData = () => {
    const uniqueMonths = new Map();
    data.monthlyRevenue.forEach(item => {
      if (!uniqueMonths.has(item.month) || uniqueMonths.get(item.month).revenue === 0) {
        uniqueMonths.set(item.month, item);
      }
    });

    return Array.from(uniqueMonths.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .map(item => ({
        month: formatMonthDisplay(item.month),
        revenue: item.revenue
      }));
  };

  const formatMonthDisplay = (monthStr: string) => {
    try {
      const [year, month] = monthStr.split("-");
      const date = new Date(parseInt(year), parseInt(month) - 1);
      return date.toLocaleString('default', { month: 'short' });
    } catch {
      return monthStr;
    }
  };

  const formatCurrency = (value: number) => {
    return `$${value.toLocaleString()}`;
  };

  const calculateAverageRevenue = () => {
    const chartData = processRevenueData();
    if (chartData.length === 0) return 0;
    const total = chartData.reduce((acc, curr) => acc + curr.revenue, 0);
    return total / chartData.length;
  };

  const getHighestRevenue = () => {
    const chartData = processRevenueData();
    if (chartData.length === 0) return 0;
    return Math.max(...chartData.map(d => d.revenue));
  };

  const chartData = processRevenueData();
  const chartConfig = {
    revenue: {
      label: "Revenue ($)",
      color: "var(--chart-1)",
    },
  } satisfies ChartConfig;

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <div>
            <h1 className="text-lg font-medium">Revenue Overview</h1>
            <p className="text-sm text-muted-foreground">
              Monthly revenue breakdown
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold">{formatCurrency(data.totalRevenue)}</p>
            <p className="text-sm text-muted-foreground">Total Revenue</p>
          </div>
        </div>

        {chartData.length > 0 ? (
          <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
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
                tickFormatter={(value) => `$${value}`}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value) => formatCurrency(value as number)}
                  />
                }
              />
              <Bar
                dataKey="revenue"
                fill="var(--color-revenue)"
                radius={[4, 4, 0, 0]}
                name="Revenue"
              />
            </BarChart>
          </ChartContainer>
        ) : (
          <div className="flex items-center justify-center h-[300px] bg-muted/20 rounded-lg">
            <p className="text-sm text-muted-foreground">No revenue data available</p>
          </div>
        )}

        {/* Summary Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div className="space-y-1 p-3 bg-muted/50 rounded-lg">
            <p className="text-sm text-muted-foreground">Monthly Average</p>
            <p className="text-xl font-semibold">{formatCurrency(calculateAverageRevenue())}</p>
          </div>
          <div className="space-y-1 p-3 bg-muted/50 rounded-lg">
            <p className="text-sm text-muted-foreground">Highest Month</p>
            <p className="text-xl font-semibold">{formatCurrency(getHighestRevenue())}</p>
          </div>
          <div className="space-y-1 p-3 bg-muted/50 rounded-lg">
            <p className="text-sm text-muted-foreground">Total Appointments</p>
            <p className="text-xl font-semibold">{data.appointments.totalAppointments}</p>
          </div>
          <div className="space-y-1 p-3 bg-muted/50 rounded-lg">
            <p className="text-sm text-muted-foreground">Completed</p>
            <p className="text-xl font-semibold">{data.appointments.totalCompletedAppointments}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AppBarChart;