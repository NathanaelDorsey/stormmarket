// API Client using openapi-fetch
// Provides type-safe API calls based on the backend OpenAPI spec

import createClient from 'openapi-fetch';
import type { paths } from './schema';

// Token storage (shared with AuthContext)
let currentAccessToken: string | null = null;
let sharedRefreshPromise: Promise<string | null> | null = null;

// API base URL from environment (defaults to Vite proxy in dev)
const API_BASE_URL = import.meta.env.VITE_API_URL || '';

export function getAccessToken(): string | null {
  return currentAccessToken;
}

export function setAuthToken(token: string | null) {
  currentAccessToken = token;
}

// Shared refresh function - single source of truth for token refresh
async function doRefresh(): Promise<string | null> {
  if (sharedRefreshPromise) {
    return sharedRefreshPromise;
  }
  sharedRefreshPromise = (async () => {
    const refreshResp = await fetch(`${API_BASE_URL}/v1/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!refreshResp.ok) {
      return null;
    }
    const data = await refreshResp.json();
    return data.token ?? null;
  })().finally(() => {
    sharedRefreshPromise = null;
  });
  return sharedRefreshPromise;
}

// Create the typed client
export const apiClient = createClient<paths>({
  baseUrl: API_BASE_URL,
  credentials: 'include', // Important for httpOnly cookies (refresh token)
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth interceptor for access token
apiClient.use({
  onRequest: ({ request }) => {
    if (currentAccessToken) {
      request.headers.set('Authorization', `Bearer ${currentAccessToken}`);
    }
  },
});

// Automatic token refresh on 401
apiClient.use({
  async onResponse({ response, request }) {
    if (response.status === 401 && !request.url.includes('/auth/')) {
      // Clone the request BEFORE any fetch has consumed the body
      const clonedRequest = request.clone();
      const token = await doRefresh();
      if (token) {
        // Retry with new token
        clonedRequest.headers.set('Authorization', `Bearer ${token}`);
        return fetch(clonedRequest.url, {
          method: clonedRequest.method,
          headers: clonedRequest.headers,
          body: clonedRequest.body,
          credentials: 'include',
        });
      }
      // Refresh failed - let the 401 propagate
      return response;
    }
  },
});

// Response wrapper for consistent error handling
export async function apiCall<T>(
  promise: Promise<{ data?: T; error?: any; response: Response }>
): Promise<T> {
  const { data, error, response } = await promise;

  if (!response.ok) {
    let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
    let validationErrors: Record<string, string> | undefined;

    if (error) {
      if (typeof error === 'object' && error.message) {
        errorMessage = error.message;
      } else if (typeof error === 'string') {
        errorMessage = error;
      }
      if (error.validationErrors) {
        validationErrors = error.validationErrors;
      }
    }

    const apiError = new Error(errorMessage) as Error & {
      status: number;
      validationErrors?: Record<string, string>;
    };
    apiError.status = response.status;
    apiError.validationErrors = validationErrors;
    throw apiError;
  }

  // Allow empty responses (e.g., 204 No Content)
  if (!data && response.status !== 204) {
    throw new Error('No data returned from API');
  }

  return data as T;
}

// Auth API calls
export const authApi = {
  login: (username: string, password: string) =>
    apiCall(apiClient.POST('/v1/auth/login', { body: { username, password } })),

  register: (data: {
    firstName: string;
    lastName: string;
    username: string;
    email: string;
    password: string;
    phone?: string;
    address?: string;
  }) =>
    apiCall(apiClient.POST('/v1/auth/register', { body: data })),
};

// Product API calls
export const productApi = {
  getAll: () => apiCall(apiClient.GET('/v1/products')),

  getById: (id: number) => apiCall(apiClient.GET('/v1/products/{id}', { params: { path: { id } } })),

  search: (params?: {
    name?: string;
    minPrice?: number;
    maxPrice?: number;
    categoryId?: number;
    active?: boolean;
    page?: number;
    size?: number;
    sort?: string;
  }) =>
    apiCall(
      apiClient.GET('/v1/products/search', {
        params: { query: params as any },
      })
    ),
};

// Category API calls
export const categoryApi = {
  getAll: () => apiCall(apiClient.GET('/v1/categories')),

  getById: (id: number) => apiCall(apiClient.GET('/v1/categories/{id}', { params: { path: { id } } })),
};

// Cart API calls
export const cartApi = {
  get: () => apiCall(apiClient.GET('/v1/cart')),

  addItem: (productId: number, quantity: number) =>
    apiCall(apiClient.POST('/v1/cart/items', { body: { productId, quantity } })),

  updateItem: (productId: number, quantity: number) =>
    apiCall(apiClient.PUT('/v1/cart/items/{productId}', { params: { path: { productId } }, body: { quantity } })),

  removeItem: (productId: number) =>
    apiCall(apiClient.DELETE('/v1/cart/items/{productId}', { params: { path: { productId } } })),

  clear: () => apiCall(apiClient.DELETE('/v1/cart')),

  applyCoupon: (code: string) =>
    apiCall(apiClient.POST('/v1/cart/coupon', { params: { query: { code } } })),

  removeCoupon: () => apiCall(apiClient.DELETE('/v1/cart/coupon')),
};

// Order API calls
export const orderApi = {
  place: (guestData?: {
    guestEmail: string;
    guestFirstName: string;
    guestLastName: string;
    guestPhone: string;
    guestAddress: string;
  }) => {
    const body = guestData ?? undefined;
    return apiCall(
      apiClient.POST('/v1/orders', {
        body: body as any,
      })
    );
  },

  getHistory: () => apiCall(apiClient.GET('/v1/orders')),

  getById: (orderId: number) => apiCall(apiClient.GET('/v1/orders/{orderId}', { params: { path: { orderId } } })),
};

// Health check
export const healthApi = {
  check: () => apiCall(apiClient.GET('/v1/actuator/health')),
};