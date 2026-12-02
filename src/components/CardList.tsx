import Image from "next/image";
import { Card, CardContent, CardFooter, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Calendar } from "lucide-react";
import { DashboardData } from "@/app/dashboard/page";

interface Props {
  title: string;
  data: DashboardData;
}

// Function to get month name
const getMonthName = (monthStr: string) => {
  try {
    const [year, month] = monthStr.split("-");
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleString('default', { month: 'long' });
  } catch {
    return monthStr;
  }
};

// Function to get month abbreviation
const getMonthAbbr = (monthStr: string) => {
  try {
    const [year, month] = monthStr.split("-");
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleString('default', { month: 'short' });
  } catch {
    return monthStr;
  }
};

const CardList = ({ title, data }: Props) => {
  // Process monthly appointments - remove duplicates by keeping unique months
  const processAppointmentsData = () => {
    const uniqueMonths = new Map();
    data.monthlyAppointments.forEach(item => {
      if (!uniqueMonths.has(item.month) || uniqueMonths.get(item.month).total === 0) {
        uniqueMonths.set(item.month, item);
      }
    });

    // Convert to array and sort by month (most recent first)
    return Array.from(uniqueMonths.values())
      .sort((a, b) => b.month.localeCompare(a.month))
      .slice(0, 5);
  };

  const appointments = processAppointmentsData();

  if (appointments.length === 0) {
    return (
      <div>
        <h1 className="text-lg font-medium mb-6">{title}</h1>
        <div className="text-muted-foreground text-center p-4">
          <p>No appointment data available</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-lg font-medium">{title}</h1>
        <Badge variant="outline" className="text-xs">
          Last 5 months
        </Badge>
      </div>
      <div className="flex flex-col gap-2">
        {appointments.map((item) => (
          <Card
            key={item.month}
            className="flex-row items-center justify-between gap-4 p-4 hover:bg-muted/50 transition-colors"
          >
            <div className="w-12 h-12 rounded-sm relative overflow-hidden bg-primary/10 flex items-center justify-center">
              <Calendar className="h-6 w-6 text-primary" />
            </div>
            <CardContent className="flex-1 p-0">
              <CardTitle className="text-sm font-medium">
                {getMonthName(item.month)}
              </CardTitle>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="secondary" className="text-xs">
                  {getMonthAbbr(item.month)} {item.month.split("-")[0]}
                </Badge>
                {item.total > 0 && (
                  <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                    Active
                  </Badge>
                )}
              </div>
            </CardContent>

            <CardFooter className="p-0 flex flex-col items-end">
              <span className="font-semibold text-lg">{item.total}</span>
              <span className="text-xs text-muted-foreground">
                {item.total === 1 ? 'appointment' : 'appointments'}
              </span>
            </CardFooter>
          </Card>
        ))}
      </div>
      
      {/* Summary Footer */}
      <div className="mt-4 pt-4 border-t">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Total (5 months)</span>
          <span className="font-medium">
            {appointments.reduce((sum, item) => sum + item.total, 0)} appointments
          </span>
        </div>
      </div>
    </div>
  );
};

export default CardList;