import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface DashboardFilterProps {
  filterStatus: string;
  setFilterStatus: (status: string) => void;
  filterRoute: string;
  setFilterRoute: (route: string) => void;
  filterOfficiant: string;
  setFilterOfficiant: (officiant: string) => void;
  filterDate: string;
  setFilterDate: (date: string) => void;
  officiants: string[];
}

export function DashboardFilter({
  filterStatus,
  setFilterStatus,
  filterRoute,
  setFilterRoute,
  filterOfficiant,
  setFilterOfficiant,
  filterDate,
  setFilterDate,
  officiants,
}: DashboardFilterProps) {
  return (
    <Card className="mb-6">
      <CardContent className="p-4">
        <div className="flex flex-wrap items-center justify-between">
          <div className="flex space-x-2 mb-2 sm:mb-0">
            <Button
              variant={filterStatus === "all" ? "default" : "ghost"}
              size="sm"
              onClick={() => setFilterStatus("all")}
            >
              All
            </Button>
            <Button
              variant={filterStatus === "upcoming" ? "default" : "ghost"}
              size="sm"
              onClick={() => setFilterStatus("upcoming")}
            >
              Upcoming
            </Button>
            <Button
              variant={filterStatus === "planning" ? "default" : "ghost"}
              size="sm"
              onClick={() => setFilterStatus("planning")}
            >
              Planning
            </Button>
            <Button
              variant={filterStatus === "completed" ? "default" : "ghost"}
              size="sm"
              onClick={() => setFilterStatus("completed")}
            >
              Completed
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            <Select value={filterRoute} onValueChange={setFilterRoute}>
              <SelectTrigger className="w-[160px] h-9 text-sm">
                <SelectValue placeholder="All Routes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Routes</SelectItem>
                <SelectItem value="residency">Residency</SelectItem>
                <SelectItem value="banns">Banns</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterOfficiant} onValueChange={setFilterOfficiant}>
              <SelectTrigger className="w-[180px] h-9 text-sm">
                <SelectValue placeholder="All Officiants" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Officiants</SelectItem>
                {officiants.map((officiant) => (
                  <SelectItem key={officiant} value={officiant}>
                    {officiant}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filterDate} onValueChange={setFilterDate}>
              <SelectTrigger className="w-[160px] h-9 text-sm">
                <SelectValue placeholder="Date: All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Date: All</SelectItem>
                <SelectItem value="thisMonth">This Month</SelectItem>
                <SelectItem value="nextMonth">Next Month</SelectItem>
                <SelectItem value="thisYear">This Year</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
