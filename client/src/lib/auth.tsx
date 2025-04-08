import React, { createContext, useState, useContext, useEffect } from "react";
import { User } from "./types";
import { apiRequest } from "./queryClient";
import { useQuery, useQueryClient } from "@tanstack/react-query";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  error: Error | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: false,
  error: null,
  login: async () => {},
  logout: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const queryClient = useQueryClient();

  // Check session to see if the user is already logged in
  const { data: session, isLoading: sessionLoading } = useQuery({
    queryKey: ["/api/auth/session"],
    retry: false,
  });

  // Set user based on session data
  const user = session?.authenticated ? session.user : null;

  // Update loading state when session query is done
  useEffect(() => {
    if (!sessionLoading) {
      setIsLoading(false);
    }
  }, [sessionLoading]);

  // Login function
  const login = async (username: string, password: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await apiRequest("POST", "/api/auth/login", { username, password });
      if (!response.ok) {
        throw new Error("Login failed");
      }

      const data = await response.json();
      
      // Refetch session after login
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/session"] });
      
      return data;
    } catch (error) {
      setError(error instanceof Error ? error : new Error("Login failed"));
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Logout function
  const logout = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await apiRequest("POST", "/api/auth/logout", {});
      if (!response.ok) {
        throw new Error("Logout failed");
      }

      // Clear user data after logout
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/session"] });
      await queryClient.clear();
    } catch (error) {
      setError(error instanceof Error ? error : new Error("Logout failed"));
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, error, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
