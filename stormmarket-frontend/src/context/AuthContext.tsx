// Auth Context - manages authentication state and token
import { createContext, useContext, useState, useEffect, type ReactNode, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UserResponse, LoginResponse } from '../types/api';
import { authApi, setAuthToken, getAccessToken } from '../api/client';

interface AuthContextType {
  user: UserResponse | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (data: {
    firstName: string;
    lastName: string;
    username: string;
    email: string;
    password: string;
    phone?: string;
    address?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const USER_QUERY_KEY = ['auth', 'user'] as const;

// Helper to call /auth/me with current auth token
async function fetchCurrentUser(): Promise<UserResponse> {
  const response = await fetch(`${import.meta.env.VITE_API_URL || ''}/v1/auth/me`, {
    credentials: 'include',
    headers: {
      'Authorization': `Bearer ${getAccessToken()}`,
    },
  });
  if (!response.ok) {
    throw new Error('Failed to fetch user');
  }
  return response.json();
}

// Attempt to refresh token and fetch user on startup
async function hydrateAuth(): Promise<UserResponse | null> {
  try {
    // First try to refresh the access token using the refresh cookie
    const refreshResp = await fetch(`${import.meta.env.VITE_API_URL || ''}/v1/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    });
    if (refreshResp.ok) {
      const data = await refreshResp.json();
      if (data.token) {
        // Token refreshed, now fetch user
        const user = await fetchCurrentUser();
        return user;
      }
    }
    // Refresh failed, try to fetch user with existing token (if any)
    const token = getAccessToken();
    if (token) {
      const user = await fetchCurrentUser();
      return user;
    }
  } catch {
    // Ignore errors, will return null
  }
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);
  const queryClient = useQueryClient();

  // Hydrate auth state on mount
  useEffect(() => {
    hydrateAuth()
      .then(hydratedUser => {
        if (hydratedUser) {
          setUser(hydratedUser);
          sessionStorage.setItem('stormmarket_user', JSON.stringify(hydratedUser));
        } else {
          // No valid session, check sessionStorage as fallback
          const storedUser = sessionStorage.getItem('stormmarket_user');
          if (storedUser) {
            try {
              const parsed = JSON.parse(storedUser);
              setUser(parsed);
            } catch {
              sessionStorage.removeItem('stormmarket_user');
            }
          }
        }
        setIsHydrating(false);
      })
      .catch(() => {
        setIsHydrating(false);
      });
  }, []);

  // Persist user to sessionStorage
  useEffect(() => {
    if (!isHydrating) {
      if (user) {
        sessionStorage.setItem('stormmarket_user', JSON.stringify(user));
      } else {
        sessionStorage.removeItem('stormmarket_user');
      }
    }
  }, [user, isHydrating]);

  const loginMutation = useMutation({
    mutationFn: (credentials: { username: string; password: string }) =>
      authApi.login(credentials.username, credentials.password),
    onSuccess: (data: LoginResponse) => {
      setAuthToken(data.token);
      setUser(data.user);
      queryClient.setQueryData(USER_QUERY_KEY, data.user);
    },
    onError: () => {
      setAuthToken(null);
      setUser(null);
      queryClient.setQueryData(USER_QUERY_KEY, null);
    },
  });

  const registerMutation = useMutation({
    mutationFn: (data: {
      firstName: string;
      lastName: string;
      username: string;
      email: string;
      password: string;
      phone?: string;
      address?: string;
    }) => authApi.register(data),
    onSuccess: () => {
      // After registration, user needs to login
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await fetch(`${import.meta.env.VITE_API_URL || ''}/v1/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    },
  });

  const login = useCallback(
    async (username: string, password: string) => {
      await loginMutation.mutateAsync({ username, password });
    },
    [loginMutation]
  );

  const register = useCallback(
    async (data: {
      firstName: string;
      lastName: string;
      username: string;
      email: string;
      password: string;
      phone?: string;
      address?: string;
    }) => {
      await registerMutation.mutateAsync(data);
    },
    [registerMutation]
  );

  const logout = useCallback(async () => {
    await logoutMutation.mutateAsync();
    setAuthToken(null);
    setUser(null);
    queryClient.setQueryData(USER_QUERY_KEY, null);
    queryClient.clear();
  }, [logoutMutation, queryClient]);

  const refreshUser = useCallback(async () => {
    try {
      const freshUser = await fetchCurrentUser();
      setUser(freshUser);
      queryClient.setQueryData(USER_QUERY_KEY, freshUser);
    } catch {
      await logout();
    }
  }, [queryClient, logout]);

  const value: AuthContextType = {
    user,
    isLoading: isHydrating || loginMutation.isPending || registerMutation.isPending,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}