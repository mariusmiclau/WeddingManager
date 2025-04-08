import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { 
  LayoutDashboard, 
  Calendar, 
  Mail, 
  FileText, 
  Settings, 
  LogOut 
} from "lucide-react";

interface SidebarProps {
  isMobile: boolean;
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isMobile, isOpen, onClose }: SidebarProps) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  
  const isActive = (path: string) => {
    return location === path;
  };
  
  const navigateTo = (path: string) => {
    if (isMobile) {
      onClose();
    }
    window.location.href = path;
  };
  
  const handleLogout = async () => {
    await logout();
    window.location.href = "/login";
  };
  
  const sidebarClasses = cn(
    "fixed inset-y-0 left-0 z-30 w-64 transform bg-white shadow-lg transition duration-300 md:relative md:translate-x-0",
    isMobile && !isOpen && "-translate-x-full",
    isMobile && isOpen && "translate-x-0"
  );
  
  return (
    <aside className={sidebarClasses}>
      <div className="flex flex-col h-full">
        {/* Logo */}
        <div className="flex items-center justify-center h-16 px-6 border-b border-gray-200">
          <h1 className="text-xl font-serif font-bold text-primary-600">Wedding Manager</h1>
        </div>
        
        {/* Navigation */}
        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          <Button
            variant={isActive("/") ? "secondary" : "ghost"}
            className="w-full justify-start"
            onClick={() => navigateTo("/")}
          >
            <LayoutDashboard className="h-5 w-5 mr-3" />
            Dashboard
          </Button>
          
          <Button
            variant={isActive("/calendar") ? "secondary" : "ghost"}
            className="w-full justify-start"
            onClick={() => navigateTo("/calendar")}
          >
            <Calendar className="h-5 w-5 mr-3" />
            Calendar
          </Button>
          
          <Button
            variant={isActive("/messages") ? "secondary" : "ghost"}
            className="w-full justify-start"
            onClick={() => navigateTo("/messages")}
          >
            <Mail className="h-5 w-5 mr-3" />
            Messages
          </Button>
          
          <Button
            variant={isActive("/templates") ? "secondary" : "ghost"}
            className="w-full justify-start"
            onClick={() => navigateTo("/templates")}
          >
            <FileText className="h-5 w-5 mr-3" />
            Templates
          </Button>
          
          <Button
            variant={isActive("/settings") ? "secondary" : "ghost"}
            className="w-full justify-start"
            onClick={() => navigateTo("/settings")}
          >
            <Settings className="h-5 w-5 mr-3" />
            Settings
          </Button>
        </nav>
        
        {/* User Info */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-gray-200">
          <div className="flex items-center">
            <div className="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center text-white">
              {user?.fullName?.charAt(0) || 'U'}
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-700">{user?.fullName || 'User'}</p>
              <p className="text-xs text-gray-500">{user?.email || ''}</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={handleLogout}>
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </aside>
  );
}
