export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Sabeel Market API',
    version: '0.1.0',
    description:
      'Arabic-first halal marketplace API. Money is integer halalas (1 SAR = 100). Default locale is Arabic.',
  },
  servers: [{ url: 'http://localhost:4000' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
  },
  paths: {
    '/health': {
      get: { summary: 'Health check', responses: { 200: { description: 'OK' } } },
    },
    '/api/v1/auth/otp/request': {
      post: {
        summary: 'Request a login OTP by Saudi mobile number',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { type: 'object', properties: { phone: { type: 'string' } } },
            },
          },
        },
        responses: { 200: { description: 'OTP sent' } },
      },
    },
    '/api/v1/auth/otp/verify': {
      post: {
        summary: 'Verify OTP and receive access + refresh tokens',
        responses: { 200: { description: 'Authenticated' } },
      },
    },
    '/api/v1/auth/refresh': {
      post: { summary: 'Rotate refresh token', responses: { 200: { description: 'New tokens' } } },
    },
    '/api/v1/auth/me': {
      get: {
        summary: 'Current user',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'User' } },
      },
    },
    '/api/v1/categories': {
      get: { summary: 'List categories', responses: { 200: { description: 'Categories' } } },
    },
    '/api/v1/causes': {
      get: { summary: 'List impact causes', responses: { 200: { description: 'Causes' } } },
    },
    '/api/v1/products': {
      get: {
        summary: 'List live products with search, cause, category, and price filters',
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'cause', in: 'query', schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer' } },
          { name: 'limit', in: 'query', schema: { type: 'integer' } },
        ],
        responses: { 200: { description: 'Paginated products' } },
      },
    },
    '/api/v1/products/{idOrSlug}': {
      get: { summary: 'Product detail', responses: { 200: { description: 'Product' } } },
    },
    '/api/v1/storefronts/{slug}': {
      get: { summary: 'Public storefront', responses: { 200: { description: 'Storefront' } } },
    },
    '/api/v1/cart': {
      get: {
        summary: 'Get cart (auth or X-Guest-Token)',
        responses: { 200: { description: 'Cart' } },
      },
    },
    '/api/v1/cart/items': {
      post: { summary: 'Add cart item', responses: { 201: { description: 'Cart' } } },
    },
    '/api/v1/checkout': {
      post: {
        summary: 'Create a multi-seller order and payment session',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Order + payment' } },
      },
    },
    '/api/v1/orders': {
      get: {
        summary: 'Buyer orders',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Orders' } },
      },
    },
    '/api/v1/sellers/apply': {
      post: {
        summary: 'Apply as a family seller or NGO',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Seller application' } },
      },
    },
    '/api/v1/seller/products': {
      get: {
        summary: 'Seller product list',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Products' } },
      },
      post: {
        summary: 'Create a draft product',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Product' } },
      },
    },
    '/api/v1/admin/sellers/{id}/verify': {
      post: {
        summary: 'Approve, reject, or suspend a seller',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Seller' } },
      },
    },
    '/api/v1/admin/products/{id}/moderate': {
      post: {
        summary: 'Approve or reject a product',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Product' } },
      },
    },
    '/api/v1/payments/webhooks/moyasar': {
      post: {
        summary: 'Moyasar webhook (signature verified, idempotent)',
        responses: { 200: { description: 'OK' } },
      },
    },
    '/api/v1/uploads/sign': {
      post: {
        summary: 'Create a signed upload URL',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Upload target' } },
      },
    },
  },
};
