// Auth Context - manages authentication state and token
import { createContext, useContext, useState, useEffect, type ReactNode, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UserResponse, LoginResponse } from '../types/api';
import { authApi } from '../api/client';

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
  const response = await fetch('/v1/auth/me', {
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

// Access token getter (from apiClient closure)
let currentAccessToken: string | null = null;
export function getAccessToken(): string | null {
  return currentAccessToken;
}
export function setAuthToken(token: string | null) {
  currentAccessToken = token;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const queryClient = useQueryClient();

  // Load user from sessionStorage on init, then hydrate from /auth/me
  useEffect(() => {
    const storedUser = sessionStorage.getItem('stormmarket_user');
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        setUser(parsed);
        // Hydrate with fresh data from server
        fetchCurrentUser()
          .then(freshUser => {
            setUser(freshUser);
            sessionStorage.setItem('stormmarket_user', JSON.stringify(freshUser));
          })
          .catch(() => {
            // Token expired or invalid, clear storage
            setUser(null);
            sessionStorage.removeItem('stormmarket_user');
          });
      } catch {
        sessionStorage.removeItem('stormmarket_user');
      }
    }
  }, []);

  // Persist user to sessionStorage
  useEffect(() => {
    if (user) {
      sessionStorage.setItem('stormmarket_user', JSON.stringify(user));
    } else {
      sessionStorage.removeItem('stormmarket_user');
    }
  }, [user]);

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
      await fetch('/v1/auth/logout', {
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
    isLoading: loginMutation.isPending || registerMutation.isPending,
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