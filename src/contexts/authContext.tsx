"use client";
import { API_BASE_URL, API_ORIGIN } from "@/lib/config";
import { createContext, useState, ReactNode, useContext, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import { userCookie } from "@/lib/userCookie";

// Add Permission interface
export interface Permission {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  [key: string]: any;
}

export interface Role {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  permissions?: Permission[]; // Updated to use Permission interface
  [key: string]: any;
}

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: {
    id: string;
    name: string;
    createdAt: string;
    updatedAt: string;
  };
  avatar?: string;
  is_active?: boolean;
  last_login_at?: string;
  updatedAt?: string;
  [key: string]: any;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  roleData: Role | null;
  loadingRole: boolean;
  roleError: string | null;
}

interface AuthContextProps {
  auth: AuthState;
  setAuth: (auth: Partial<AuthState>) => void;
  loading: boolean;
  logout: () => void;
  fetchRoleData: () => Promise<void>;
  refreshUserRole: () => Promise<void>;
  clearRoleError: () => void;
  hasPermission: (permissionName: string) => boolean;
  getPermissionNames: () => string[];
}

const defaultAuth: AuthState = {
  user: null,
  accessToken: null,
  isAuthenticated: false,
  roleData: null,
  loadingRole: false,
  roleError: null,
};

export const AuthContext = createContext<AuthContextProps>({
  auth: defaultAuth,
  setAuth: () => {},
  loading: true,
  logout: () => {},
  fetchRoleData: async () => {},
  refreshUserRole: async () => {},
  clearRoleError: () => {},
  hasPermission: () => false,
  getPermissionNames: () => [],
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [auth, setAuthState] = useState<AuthState>(defaultAuth);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Set auth state
  const setAuth = (newAuth: Partial<AuthState>) => {
    setAuthState(prev => ({
      ...prev,
      ...newAuth,
      isAuthenticated: !!(newAuth.accessToken || prev.accessToken)
    }));
  };

  // Fetch role data function
  const fetchRoleData = useCallback(async () => {
    const roleId = auth.user?.role?.id;
    const accessToken = auth.accessToken;

    if (!roleId || !accessToken) {
      setAuthState(prev => ({ 
        ...prev, 
        roleData: null,
        roleError: roleId ? "No access token available" : "No role ID found"
      }));
      return;
    }

    setAuthState(prev => ({ ...prev, loadingRole: true, roleError: null }));

    try {
      const response = await fetch(
        `${API_BASE_URL}/roles/${roleId}`,
        {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch role: ${response.status}`);
      }

      const roleData = await response.json();
      
      setAuthState(prev => ({ 
        ...prev, 
        roleData,
        loadingRole: false 
      }));
    } catch (error) {
      console.error("Error fetching role data:", error);
      setAuthState(prev => ({ 
        ...prev, 
        loadingRole: false,
        roleError: error instanceof Error ? error.message : "Failed to fetch role data"
      }));
    }
  }, [auth.user?.role?.id, auth.accessToken]);

  // Refresh user role (re-fetch both user and role)
  const refreshUserRole = useCallback(async () => {
    const accessToken = auth.accessToken;

    if (!accessToken) {
      console.error("No access token available for refresh");
      return;
    }

    try {
      // First, refresh user data
      const userResponse = await fetch(
        `${API_BASE_URL}/admin-auth/me`,
        {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!userResponse.ok) {
        throw new Error(`Failed to refresh user: ${userResponse.status}`);
      }

      const userData = await userResponse.json();
      
      // Update user in state and cookies
      setAuthState(prev => ({ 
        ...prev, 
        user: userData 
      }));
      Cookies.set("user", userCookie(userData), { path: "/" });

      // Then fetch role data with the updated role ID
      if (userData.role?.id) {
        await fetchRoleData();
      }
    } catch (error) {
      console.error("Error refreshing user role:", error);
    }
  }, [auth.accessToken, fetchRoleData]);

  // Clear role error
  const clearRoleError = () => {
    setAuthState(prev => ({ ...prev, roleError: null }));
  };

  // Helper to get permission names as array
  const getPermissionNames = useCallback((): string[] => {
    const permissionObjects = auth.roleData?.data?.permissions as Permission[] | undefined;
    return permissionObjects?.map((permission: Permission) => permission.name) || [];
  }, [auth.roleData]);

  // Helper to check specific permission
  const hasPermission = useCallback((permissionName: string): boolean => {
    const permissionNames = getPermissionNames();
    return permissionNames.includes(permissionName);
  }, [getPermissionNames]);

  // Fetch role data when user changes
  useEffect(() => {
    if (auth.user?.role?.id && auth.accessToken && !auth.roleData) {
      fetchRoleData();
    }
  }, [auth.user?.role?.id, auth.accessToken, auth.roleData, fetchRoleData]);

  // Check existing auth on mount
  useEffect(() => {
    const checkExistingAuth = async () => {
      const accessToken = Cookies.get("accessToken");
      const userData = Cookies.get("user");

      if (accessToken && userData) {
        try {
          const user = JSON.parse(userData);
          
          setAuthState(prev => ({
            ...prev,
            user,
            accessToken,
            isAuthenticated: true,
          }));

          // Fetch role data after setting auth
          if (user.role?.id) {
            setTimeout(() => {
              fetchRoleData();
            }, 100);
          }
        } catch (error) {
          console.error("Error parsing user data:", error);
          // Clear invalid cookies
          Cookies.remove("accessToken");
          Cookies.remove("refreshToken");
          Cookies.remove("user");
        }
      }
      setLoading(false);
    };

    checkExistingAuth();
  }, [fetchRoleData]);

  // Logout function
  const logout = async () => {
    try {
      const accessToken = Cookies.get("accessToken");
      
      if (accessToken) {
        await fetch(
          `${API_BASE_URL}/admin-auth/logout`,
          {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
          }
        );
      }
    } catch (error) {
      console.error("Logout API call failed:", error);
    } finally {
      // Clear everything
      Cookies.remove("accessToken", { path: "/" });
      Cookies.remove("refreshToken", { path: "/" });
      Cookies.remove("user", { path: "/" });
      
      // Reset state
      setAuthState(defaultAuth);
      
      // Redirect to login
      router.replace("/login");
    }
  };

  return (
    <AuthContext.Provider value={{ 
      auth, 
      setAuth, 
      loading, 
      logout, 
      fetchRoleData, 
      refreshUserRole,
      clearRoleError,
      hasPermission,
      getPermissionNames
    }}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook for easy usage
export const useAuth = () => useContext(AuthContext);