import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Wedding, Couple, TimelineEvent } from "@/lib/types";
import { formatDistance } from "date-fns";
import { MapPin, User, CheckCircle, Zap } from "lucide-react";

interface WeddingCardProps {
  wedding: Wedding & { couple?: Couple; nextAction?: TimelineEvent };
  onClick: () => void;
}

export function WeddingCard({ wedding, onClick }: WeddingCardProps) {
  // Calculate days left until wedding
  const weddingDate = new Date(wedding.weddingDate);
  const today = new Date();
  const daysLeft = Math.ceil((weddingDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  
  // Calculate progress
  let progress = 0;
  if (wedding.status === "completed") {
    progress = 100;
  } else if (wedding.status === "confirmed") {
    progress = 80;
  } else if (wedding.status === "planning") {
    progress = 45;
  } else if (wedding.status === "new") {
    progress = 10;
  }
  
  // Format next action date
  const nextActionDate = wedding.nextAction?.eventDate 
    ? new Date(wedding.nextAction.eventDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })
    : "";
  
  // Status badge color
  const statusColor = {
    new: "bg-blue-100 text-blue-800",
    planning: "bg-yellow-100 text-yellow-800",
    confirmed: "bg-green-100 text-green-800",
    completed: "bg-gray-100 text-gray-800",
    cancelled: "bg-red-100 text-red-800",
  };
  
  // Determine the action icon color
  const getActionIconColor = () => {
    switch (wedding.status) {
      case "confirmed":
        return "bg-primary-100 text-primary-600";
      case "planning":
        return "bg-accent-100 text-accent-600";
      case "new":
        return "bg-secondary-100 text-secondary-600";
      default:
        return "bg-gray-100 text-gray-500";
    }
  };
  
  return (
    <Card 
      className="overflow-hidden hover:shadow-md transition-shadow cursor-pointer" 
      onClick={onClick}
    >
      <div className="px-5 pt-4 pb-2 border-b border-gray-200">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-lg font-medium text-gray-900">
              {wedding.couple ? `${wedding.couple.partner1Name.split(' ')[0]} & ${wedding.couple.partner2Name.split(' ')[0]}` : "Couple"}
            </h3>
            <p className="text-sm text-gray-600">
              {new Date(wedding.weddingDate).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
          <Badge variant="outline" className={statusColor[wedding.status]}>
            {wedding.status.charAt(0).toUpperCase() + wedding.status.slice(1)}
          </Badge>
        </div>
      </div>
      
      <CardContent className="px-5 py-3">
        <div className="flex items-center text-sm text-gray-600 mb-2">
          <MapPin className="h-5 w-5 mr-2 text-gray-400" />
          {wedding.location}
        </div>
        
        <div className="flex items-center text-sm text-gray-600 mb-2">
          <User className="h-5 w-5 mr-2 text-gray-400" />
          {wedding.officiant || "Not assigned"}
        </div>
        
        <div className="flex items-center text-sm text-gray-600">
          <CheckCircle className="h-5 w-5 mr-2 text-gray-400" />
          {wedding.route.charAt(0).toUpperCase() + wedding.route.slice(1)} Route
        </div>
      </CardContent>
      
      <CardFooter className="px-5 py-3 bg-gray-50 border-t border-gray-200">
        <div className="w-full">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className={`w-6 h-6 rounded-full ${getActionIconColor()} flex items-center justify-center mr-2`}>
                <Zap className="h-4 w-4" />
              </div>
              <span className="text-sm font-medium text-gray-700">
                Next: {wedding.nextAction?.title || "No upcoming actions"} {nextActionDate ? `(${nextActionDate})` : ""}
              </span>
            </div>
            <span className="text-xs text-gray-500">{daysLeft > 0 ? `${daysLeft} days left` : "Past"}</span>
          </div>
          <Progress value={progress} className="h-1.5 mt-2" />
        </div>
      </CardFooter>
    </Card>
  );
}
