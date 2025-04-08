import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Menu, Search, Bell, Plus } from "lucide-react";
import { useLocation } from "wouter";

interface HeaderProps {
  title: string;
  onMenuClick: () => void;
  onSearch: (query: string) => void;
  onNewWedding: () => void;
}

export function Header({ title, onMenuClick, onSearch, onNewWedding }: HeaderProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [location] = useLocation();
  
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    onSearch(e.target.value);
  };
  
  // Function to determine title based on current route
  const getPageTitle = () => {
    switch (location) {
      case "/":
        return "Wedding Dashboard";
      case "/calendar":
        return "Calendar";
      case "/messages":
        return "Messages";
      case "/templates":
        return "Templates";
      case "/settings":
        return "Settings";
      default:
        return title;
    }
  };
  
  return (
    <header className="bg-white shadow-sm z-10">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            <button
              onClick={onMenuClick}
              className="px-4 text-gray-500 focus:outline-none focus:text-gray-700 md:hidden"
            >
              <Menu className="h-6 w-6" />
            </button>
            <div className="flex-shrink-0 flex items-center">
              <h2 className="text-lg font-semibold text-gray-900">{getPageTitle()}</h2>
            </div>
          </div>
          
          <div className="flex items-center">
            <div className="flex items-center">
              {/* Search Input */}
              <div className="relative w-64 mr-4">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <Input
                  type="text"
                  value={searchQuery}
                  onChange={handleSearchChange}
                  placeholder="Search weddings..."
                  className="pl-10 h-9"
                />
              </div>
              
              {/* Quick Actions */}
              <Button variant="ghost" size="icon">
                <Bell className="h-6 w-6" />
              </Button>
              
              <Button onClick={onNewWedding} className="ml-4">
                <Plus className="h-5 w-5 mr-1" />
                New Wedding
              </Button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
