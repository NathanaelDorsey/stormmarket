// OpenAPI Schema Types
// This file will be auto-generated from the backend OpenAPI spec
// Run: npx openapi-typescript http://localhost:8080/v3/api-docs -o src/api/schema.ts
// For now, manually defined to match our API

export interface paths {
  '/v1/auth/login': {
    post: {
      requestBody: {
        content: {
          'application/json': {
            username: string;
            password: string;
          };
        };
      };
      responses: {
        200: {
          content: {
            'application/json': {
              token: string;
              user: {
                id: number;
                firstName: string;
                lastName: string;
                username: string;
                email: string;
                phone?: string;
                address?: string;
                role: 'USER' | 'ADMIN';
              };
            };
          };
        };
        401: {
          content: {
            'application/json': {
              timestamp: string;
              status: number;
              error: string;
              message: string;
              path: string;
              validationErrors?: Record<string, string>;
            };
          };
        };
      };
    };
  };
  '/v1/auth/register': {
    post: {
      requestBody: {
        content: {
          'application/json': {
            firstName: string;
            lastName: string;
            username: string;
            email: string;
            password: string;
            phone?: string;
            address?: string;
          };
        };
      };
      responses: {
        200: {
          content: {
            'application/json': {
              id: number;
              firstName: string;
              lastName: string;
              username: string;
              email: string;
              phone?: string;
              address?: string;
              role: 'USER' | 'ADMIN';
            };
          };
        };
        400: {
          content: {
            'application/json': {
              timestamp: string;
              status: number;
              error: string;
              message: string;
              path: string;
              validationErrors?: Record<string, string>;
            };
          };
        };
        409: {
          content: {
            'application/json': {
              timestamp: string;
              status: number;
              error: string;
              message: string;
              path: string;
            };
          };
        };
      };
    };
  };
  '/v1/products': {
    get: {
      responses: {
        200: {
          content: {
            'application/json': Array<{
              id: number;
              name: string;
              description: string;
              price: number;
              stockQuantity: number;
              imageUrl?: string;
              active: boolean;
              categories: Array<{
                id: number;
                name: string;
                description?: string;
              }>;
              createdAt: string;
              updatedAt: string;
            }>;
          };
        };
      };
    };
    post: {
      requestBody: {
        content: {
          'application/json': {
            name: string;
            description: string;
            price: number;
            stockQuantity: number;
            imageUrl?: string;
            categoryIds: number[];
          };
        };
      };
      responses: {
        200: {
          content: {
            'application/json': {
              id: number;
              name: string;
              description: string;
              price: number;
              stockQuantity: number;
              imageUrl?: string;
              active: boolean;
              categories: Array<{
                id: number;
                name: string;
                description?: string;
              }>;
              createdAt: string;
              updatedAt: string;
            };
          };
        };
        401: any;
        403: any;
      };
    };
  };
  '/v1/products/{id}': {
    get: {
      parameters: {
        path: {
          id: number;
        };
      };
      responses: {
        200: {
          content: {
            'application/json': {
              id: number;
              name: string;
              description: string;
              price: number;
              stockQuantity: number;
              imageUrl?: string;
              active: boolean;
              categories: Array<{
                id: number;
                name: string;
                description?: string;
              }>;
              createdAt: string;
              updatedAt: string;
            };
          };
        };
        404: any;
      };
    };
    put: {
      parameters: {
        path: {
          id: number;
        };
      };
      requestBody: {
        content: {
          'application/json': {
            name: string;
            description: string;
            price: number;
            stockQuantity: number;
            imageUrl?: string;
            categoryIds: number[];
          };
        };
      };
      responses: {
        200: {
          content: {
            'application/json': {
              id: number;
              name: string;
              description: string;
              price: number;
              stockQuantity: number;
              imageUrl?: string;
              active: boolean;
              categories: Array<{
                id: number;
                name: string;
                description?: string;
              }>;
              createdAt: string;
              updatedAt: string;
            };
          };
        };
        401: any;
        403: any;
        404: any;
      };
    };
    delete: {
      parameters: {
        path: {
          id: number;
        };
      };
      responses: {
        204: any;
        401: any;
        403: any;
        404: any;
      };
    };
  };
  '/v1/products/search': {
    get: {
      parameters: {
        query: {
          name?: string;
          minPrice?: number;
          maxPrice?: number;
          categoryId?: number;
          active?: boolean;
          page?: number;
          size?: number;
          sort?: string;
        };
      };
      responses: {
        200: {
          content: {
            'application/json': {
              content: Array<{
                id: number;
                name: string;
                description: string;
                price: number;
                stockQuantity: number;
                imageUrl?: string;
                active: boolean;
                categories: Array<{
                  id: number;
                  name: string;
                  description?: string;
                }>;
                createdAt: string;
                updatedAt: string;
              }>;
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
            };
          };
        };
      };
    };
  };
  '/v1/categories': {
    get: {
      responses: {
        200: {
          content: {
            'application/json': Array<{
              id: number;
              name: string;
              description?: string;
            }>;
          };
        };
      };
    };
    post: {
      requestBody: {
        content: {
          'application/json': {
            name: string;
            description?: string;
          };
        };
      };
      responses: {
        200: {
          content: {
            'application/json': {
              id: number;
              name: string;
              description?: string;
            };
          };
        };
        401: any;
        403: any;
      };
    };
  };
  '/v1/categories/{id}': {
    get: {
      parameters: {
        path: {
          id: number;
        };
      };
      responses: {
        200: {
          content: {
            'application/json': {
              id: number;
              name: string;
              description?: string;
            };
          };
        };
        404: any;
      };
    };
    put: {
      parameters: {
        path: {
          id: number;
        };
      };
      requestBody: {
        content: {
          'application/json': {
            name: string;
            description?: string;
          };
        };
      };
      responses: {
        200: {
          content: {
            'application/json': {
              id: number;
              name: string;
              description?: string;
            };
          };
        };
        401: any;
        403: any;
        404: any;
      };
    };
    delete: {
      parameters: {
        path: {
          id: number;
        };
      };
      responses: {
        204: any;
        401: any;
        403: any;
        404: any;
      };
    };
  };
  '/v1/cart': {
    get: {
      responses: {
        200: {
          content: {
            'application/json': {
              id: number;
              userId: number;
              items: Array<{
                productId: number;
                productName: string;
                productPrice: number;
                productImageUrl?: string;
                quantity: number;
                subtotal: number;
              }>;
              couponCode?: string;
              discountAmount: number;
              subtotal: number;
              total: number;
            };
          };
        };
        401: any;
        404: any;
      };
    };
    delete: {
      responses: {
        204: any;
        401: any;
        404: any;
      };
    };
  };
  '/v1/cart/items': {
    post: {
      requestBody: {
        content: {
          'application/json': {
            productId: number;
            quantity: number;
          };
        };
      };
      responses: {
        200: {
          content: {
            'application/json': {
              id: number;
              userId: number;
              items: Array<{
                productId: number;
                productName: string;
                productPrice: number;
                productImageUrl?: string;
                quantity: number;
                subtotal: number;
              }>;
              couponCode?: string;
              discountAmount: number;
              subtotal: number;
              total: number;
            };
          };
        };
        400: any;
        401: any;
        404: any;
        409: any;
      };
    };
  };
  '/v1/cart/items/{productId}': {
    put: {
      parameters: {
        path: {
          productId: number;
        };
      };
      requestBody: {
        content: {
          'application/json': {
            quantity: number;
          };
        };
      };
      responses: {
        200: {
          content: {
            'application/json': {
              id: number;
              userId: number;
              items: Array<{
                productId: number;
                productName: string;
                productPrice: number;
                productImageUrl?: string;
                quantity: number;
                subtotal: number;
              }>;
              couponCode?: string;
              discountAmount: number;
              subtotal: number;
              total: number;
            };
          };
        };
        400: any;
        401: any;
        404: any;
        409: any;
      };
    };
    delete: {
      parameters: {
        path: {
          productId: number;
        };
      };
      responses: {
        200: {
          content: {
            'application/json': {
              id: number;
              userId: number;
              items: Array<{
                productId: number;
                productName: string;
                productPrice: number;
                productImageUrl?: string;
                quantity: number;
                subtotal: number;
              }>;
              couponCode?: string;
              discountAmount: number;
              subtotal: number;
              total: number;
            };
          };
        };
        401: any;
        404: any;
      };
    };
  };
  '/v1/cart/coupon': {
    post: {
      parameters: {
        query: {
          code: string;
        };
      };
      responses: {
        200: {
          content: {
            'application/json': {
              id: number;
              userId: number;
              items: Array<{
                productId: number;
                productName: string;
                productPrice: number;
                productImageUrl?: string;
                quantity: number;
                subtotal: number;
              }>;
              couponCode?: string;
              discountAmount: number;
              subtotal: number;
              total: number;
            };
          };
        };
        400: any;
        401: any;
        404: any;
      };
    };
    delete: {
      responses: {
        200: {
          content: {
            'application/json': {
              id: number;
              userId: number;
              items: Array<{
                productId: number;
                productName: string;
                productPrice: number;
                productImageUrl?: string;
                quantity: number;
                subtotal: number;
              }>;
              couponCode?: string;
              discountAmount: number;
              subtotal: number;
              total: number;
            };
          };
        };
        401: any;
        404: any;
      };
    };
  };
  '/v1/orders': {
    post: {
      requestBody: {
        content: {
          'application/json': {
            guestEmail?: string;
            guestFirstName?: string;
            guestLastName?: string;
            guestPhone?: string;
            guestAddress?: string;
          };
        };
      };
      responses: {
        201: {
          content: {
            'application/json': {
              id: number;
              userId?: number;
              guestEmail?: string;
              items: Array<{
                productId: number;
                productName: string;
                productPrice: number;
                quantity: number;
                subtotal: number;
              }>;
              status: 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED';
              shippingAddress: string;
              shippingPhone: string;
              subtotal: number;
              discountAmount: number;
              total: number;
              couponCode?: string;
              createdAt: string;
              updatedAt: string;
            };
          };
        };
        400: any;
        401: any;
        404: any;
        409: any;
      };
    };
    get: {
      responses: {
        200: {
          content: {
            'application/json': Array<{
              id: number;
              userId?: number;
              guestEmail?: string;
              items: Array<{
                productId: number;
                productName: string;
                productPrice: number;
                quantity: number;
                subtotal: number;
              }>;
              status: 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED';
              shippingAddress: string;
              shippingPhone: string;
              subtotal: number;
              discountAmount: number;
              total: number;
              couponCode?: string;
              createdAt: string;
              updatedAt: string;
            }>;
          };
        };
        401: any;
      };
    };
  };
  '/v1/orders/{orderId}': {
    get: {
      parameters: {
        path: {
          orderId: number;
        };
      };
      responses: {
        200: {
          content: {
            'application/json': {
              id: number;
              userId?: number;
              guestEmail?: string;
              items: Array<{
                productId: number;
                productName: string;
                productPrice: number;
                quantity: number;
                subtotal: number;
              }>;
              status: 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED';
              shippingAddress: string;
              shippingPhone: string;
              subtotal: number;
              discountAmount: number;
              total: number;
              couponCode?: string;
              createdAt: string;
              updatedAt: string;
            };
          };
        };
        401: any;
        404: any;
      };
    };
  };
  '/v1/actuator/health': {
    get: {
      responses: {
        200: {
          content: {
            'application/json': {
              status: string;
              components?: Record<string, any>;
            };
          };
        };
      };
    };
  };
}