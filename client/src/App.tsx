import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Calendar from "@/pages/calendar";
import Messages from "@/pages/messages";
import Templates from "@/pages/templates";
import Settings from "@/pages/settings";
import CoupleOnboarding from "@/pages/couple-onboarding";
import Login from "@/pages/login";
import Layout from "@/components/layout/layout";
import { AuthProvider, useAuth } from "@/lib/auth";

// Protected route component
function ProtectedRoute({ component: Component, ...rest }: { component: React.ComponentType<any>, [key: string]: any }) {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return <div className="flex h-screen w-full items-center justify-center">Loading...</div>;
  }
  
  if (!user) {
    window.location.href = "/login";
    return null;
  }
  
  return <Component {...rest} />;
}

function AdminRoute({ component: Component, ...rest }: { component: React.ComponentType<any>, [key: string]: any }) {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return <div className="flex h-screen w-full items-center justify-center">Loading...</div>;
  }
  
  if (!user || user.role !== 'admin') {
    return <NotFound />;
  }
  
  return <Component {...rest} />;
}

function Router() {
  const { user } = useAuth();
  
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/onboarding" component={CoupleOnboarding} />
      
      <Route path="/">
        {user ? (
          <Layout>
            <Switch>
              <Route path="/" component={Dashboard} />
              <Route path="/calendar" component={Calendar} />
              <Route path="/messages" component={Messages} />
              <Route path="/templates" component={Templates} />
              <Route path="/settings" component={Settings} />
              {/* Fallback to 404 */}
              <Route component={NotFound} />
            </Switch>
          </Layout>
        ) : (
          <Login />
        )}
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router />
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
