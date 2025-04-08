import { useState, useEffect } from "react";
import { DashboardFilter } from "@/components/dashboard/dashboard-filter";
import { WeddingCard } from "@/components/ui/wedding-card";
import { WeddingDetailsModal } from "@/components/dashboard/wedding-details-modal";
import { useQuery } from "@tanstack/react-query";
import { Wedding, Couple, TimelineEvent } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";
import { endOfMonth, startOfMonth, addMonths, isWithinInterval } from "date-fns";
import { SendAllRemindersButton } from "@/components/notifications/email-notification";
import { queryClient } from "@/lib/queryClient";

export default function Dashboard() {
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterRoute, setFilterRoute] = useState("all");
  const [filterOfficiant, setFilterOfficiant] = useState("all");
  const [filterDate, setFilterDate] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeWedding, setActiveWedding] = useState<number | null>(null);
  const [showWeddingDetails, setShowWeddingDetails] = useState(false);
  const { toast } = useToast();
  
  // Fetch weddings data
  const { data: weddings, isLoading, error } = useQuery<(Wedding & { couple?: Couple, timelineEvents?: TimelineEvent[] })[]>({
    queryKey: ["/api/weddings"],
  });
  
  // Handle errors
  useEffect(() => {
    if (error) {
      toast({
        title: "Error",
        description: "Failed to load weddings. Please try again.",
        variant: "destructive",
      });
    }
  }, [error, toast]);
  
  // Filter weddings based on selected filters
  const filteredWeddings = weddings?.filter((wedding) => {
    // Status filter
    if (filterStatus !== "all") {
      if (filterStatus === "upcoming" && wedding.status !== "new" && wedding.status !== "planning") {
        return false;
      }
      if (filterStatus === "planning" && wedding.status !== "planning") {
        return false;
      }
      if (filterStatus === "completed" && wedding.status !== "completed") {
        return false;
      }
    }
    
    // Route filter
    if (filterRoute !== "all" && wedding.route !== filterRoute) {
      return false;
    }
    
    // Officiant filter
    if (filterOfficiant !== "all" && wedding.officiant !== filterOfficiant) {
      return false;
    }
    
    // Date filter
    if (filterDate !== "all") {
      const weddingDate = new Date(wedding.weddingDate);
      const today = new Date();
      
      if (filterDate === "thisMonth") {
        const thisMonthStart = startOfMonth(today);
        const thisMonthEnd = endOfMonth(today);
        if (!isWithinInterval(weddingDate, { start: thisMonthStart, end: thisMonthEnd })) {
          return false;
        }
      } else if (filterDate === "nextMonth") {
        const nextMonthStart = startOfMonth(addMonths(today, 1));
        const nextMonthEnd = endOfMonth(addMonths(today, 1));
        if (!isWithinInterval(weddingDate, { start: nextMonthStart, end: nextMonthEnd })) {
          return false;
        }
      } else if (filterDate === "thisYear") {
        if (weddingDate.getFullYear() !== today.getFullYear()) {
          return false;
        }
      }
    }
    
    // Search query
    if (searchQuery && searchQuery.trim() !== "") {
      const query = searchQuery.toLowerCase();
      const matchesCouple = wedding.couple && 
        (wedding.couple.partner1Name.toLowerCase().includes(query) || 
         wedding.couple.partner2Name.toLowerCase().includes(query));
      const matchesLocation = wedding.location.toLowerCase().includes(query);
      const matchesOfficiant = wedding.officiant && wedding.officiant.toLowerCase().includes(query);
      
      if (!matchesCouple && !matchesLocation && !matchesOfficiant) {
        return false;
      }
    }
    
    return true;
  }) || [];
  
  // Process weddings to include next action
  const processedWeddings = filteredWeddings.map(wedding => {
    // Find the next pending timeline event
    const nextAction = wedding.timelineEvents?.find(
      event => event.status === "pending" || event.status === "current"
    );
    
    return {
      ...wedding,
      nextAction,
    };
  });
  
  // Get unique officiants for filter
  const officiants = weddings
    ? Array.from(new Set(weddings.map(w => w.officiant).filter(Boolean) as string[]))
    : [];
  
  // Get the active wedding details
  const activeWeddingDetails = weddings?.find(w => w.id === activeWedding);
  
  const handleReminderSuccess = () => {
    // Invalidate the wedding query to refresh the data
    queryClient.invalidateQueries({ queryKey: ["/api/weddings"] });
    toast({
      title: "Success",
      description: "All due reminders have been sent",
    });
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Wedding Dashboard</h1>
        <div className="mt-3 sm:mt-0">
          <SendAllRemindersButton onSuccess={handleReminderSuccess} />
        </div>
      </div>
      
      {/* Dashboard Filters */}
      <DashboardFilter
        filterStatus={filterStatus}
        setFilterStatus={setFilterStatus}
        filterRoute={filterRoute}
        setFilterRoute={setFilterRoute}
        filterOfficiant={filterOfficiant}
        setFilterOfficiant={setFilterOfficiant}
        filterDate={filterDate}
        setFilterDate={setFilterDate}
        officiants={officiants}
      />
      
      {/* Wedding Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div 
              key={i} 
              className="bg-white rounded-lg shadow h-64 animate-pulse"
            ></div>
          ))}
        </div>
      ) : processedWeddings.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {processedWeddings.map((wedding) => (
            <WeddingCard
              key={wedding.id}
              wedding={wedding}
              onClick={() => {
                setActiveWedding(wedding.id);
                setShowWeddingDetails(true);
              }}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 mb-2">No weddings found</h3>
          <p className="text-gray-500">
            Try adjusting your filters or create a new wedding.
          </p>
        </div>
      )}
      
      {/* Wedding Details Modal */}
      {activeWeddingDetails && (
        <WeddingDetailsModal
          wedding={activeWeddingDetails}
          isOpen={showWeddingDetails}
          onClose={() => setShowWeddingDetails(false)}
        />
      )}
    </div>
  );
}
