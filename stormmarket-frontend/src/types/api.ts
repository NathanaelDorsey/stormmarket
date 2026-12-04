// API Types - based on Spring Boot backend DTOs
// These match the backend request/response classes

// ===== Auth =====
export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password: string;
  phone?: string;
  address?: string;
}

export interface UserResponse {
  id: number;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  phone?: string;
  address?: string;
  role: 'USER' | 'ADMIN';
}

export interface LoginResponse {
  token: string;
  refreshToken?: string; // Only present in login response, not in refresh (sent via cookie)
  user: UserResponse;
}

// ===== Products =====
export interface ProductResponse {
  id: number;
  name: string;
  description: string;
  price: number;
  stockQuantity: number;
  imageUrl?: string;
  active: boolean;
  categories: CategoryResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductRequest {
  name: string;
  description: string;
  price: number;
  stockQuantity: number;
  imageUrl?: string;
  categoryIds: number[];
}

export interface ProductSearchRequest {
  name?: string;
  minPrice?: number;
  maxPrice?: number;
  categoryId?: number;
  active?: boolean;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export interface PageResponse<T> {
  content: T[];
  pageable: {
    pageNumber: number;
    pageSize: number;
    sort: {
      sorted: boolean;
      unsorted: boolean;
      empty: boolean;
    };
    offset: number;
    paged: boolean;
    unpaged: boolean;
  };
  totalPages: number;
  totalElements: number;
  last: boolean;
  size: number;
  number: number;
  sort: {
    sorted: boolean;
    unsorted: boolean;
    empty: boolean;
  };
  first: boolean;
  numberOfElements: number;
  empty: boolean;
}

// ===== Categories =====
export interface CategoryResponse {
  id: number;
  name: string;
  description?: string;
}

export interface CategoryRequest {
  name: string;
  description?: string;
}

// ===== Cart =====
export interface CartItemResponse {
  productId: number;
  productName: string;
  productPrice: number;
  productImageUrl?: string;
  quantity: number;
  subtotal: number;
}

export interface CartResponse {
  id: number;
  userId: number;
  items: CartItemResponse[];
  couponCode?: string;
  discountAmount: number;
  subtotal: number;
  total: number;
}

export interface AddToCartRequest {
  productId: number;
  quantity: number;
}

export interface UpdateCartItemRequest {
  quantity: number;
}

// ===== Orders =====
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED';

export interface OrderItemResponse {
  productId: number;
  productName: string;
  productPrice: number;
  quantity: number;
  subtotal: number;
}

export interface OrderResponse {
  id: number;
  userId?: number;
  guestEmail?: string;
  items: OrderItemResponse[];
  status: OrderStatus;
  shippingAddress: string;
  shippingPhone: string;
  subtotal: number;
  discountAmount: number;
  total: number;
  couponCode?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlaceOrderRequest {
  // For authenticated users - empty body uses their cart
  // For guest checkout:
  guestEmail?: string;
  guestFirstName?: string;
  guestLastName?: string;
  guestPhone?: string;
  guestAddress?: string;
}

export interface GuestCheckoutRequest {
  guestEmail: string;
  guestFirstName: string;
  guestLastName: string;
  guestPhone: string;
  guestAddress: string;
}

// ===== Error =====
export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  validationErrors?: Record<string, string>;
}

// ===== Auth Token Storage =====
export interface AuthTokens {
  accessToken: string;
  // refreshToken is stored in httpOnly cookie, not in memory
}