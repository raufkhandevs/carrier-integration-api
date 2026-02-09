# Carrier Integration Service

A production-ready shipping carrier integration service built in TypeScript that wraps the UPS Rating API with an extensible architecture for supporting additional carriers and operations.

## Features

- 🚚 **Rate Shopping** - Get shipping rates from carriers with normalized responses
- 🔐 **OAuth 2.0 Authentication** - Automatic token management with caching and refresh
- 🏗️ **Extensible Architecture** - Add new carriers without modifying existing code
- ✅ **Strong Validation** - Zod schemas for runtime input validation
- 🛡️ **Structured Errors** - Actionable error types with context
- 🧪 **Comprehensive Tests** - Unit and integration tests with HTTP mocking

## Quick Start

### Installation

```bash
npm install
```

### Configuration

Copy the environment example and fill in your credentials:

```bash
cp .env.example .env
```

Required environment variables:

| Variable | Description |
|----------|-------------|
| `UPS_CLIENT_ID` | UPS API client ID |
| `UPS_CLIENT_SECRET` | UPS API client secret |
| `UPS_MERCHANT_ID` | Your 6-digit UPS account number |
| `UPS_BASE_URL` | API base URL (use `https://wwwcie.ups.com` for testing) |
| `UPS_AUTH_URL` | OAuth token endpoint |

### Usage

```typescript
import {
  CarrierService,
  carrierRegistry,
  createUPSCarrier,
  type CarrierConfig,
  type RateRequest,
} from 'carrier-integration-service';

// Configure UPS
const upsConfig: CarrierConfig = {
  baseUrl: process.env.UPS_BASE_URL!,
  authUrl: process.env.UPS_AUTH_URL!,
  clientId: process.env.UPS_CLIENT_ID!,
  clientSecret: process.env.UPS_CLIENT_SECRET!,
  merchantId: process.env.UPS_MERCHANT_ID!,
  timeoutMs: 30000,
};

// Register UPS carrier
carrierRegistry.register('UPS', createUPSCarrier, upsConfig);

// Get rates
const service = new CarrierService();

const request: RateRequest = {
  origin: {
    street1: '123 Main St',
    city: 'New York',
    stateCode: 'NY',
    postalCode: '10001',
    countryCode: 'US',
  },
  destination: {
    street1: '456 Oak Ave',
    city: 'Los Angeles',
    stateCode: 'CA',
    postalCode: '90210',
    countryCode: 'US',
  },
  packages: [
    {
      weight: { value: 5, unit: 'LB' },
      dimensions: { length: 10, width: 8, height: 6, unit: 'IN' },
    },
  ],
};

const { quotes, errors } = await service.getRates(request);

console.log('Rates:', quotes);
```

## Architecture

### Design Decisions

#### 1. Strategy Pattern for Carriers

Each carrier implements a common `Carrier` interface, allowing new carriers to be added without modifying existing code:

```typescript
interface Carrier {
  readonly name: string;
  readonly code: CarrierCode;
  getRates(request: RateRequest): Promise<RateQuote[]>;
}
```

To add FedEx, simply create a `FedExCarrier` class and register it - UPS code remains untouched.

#### 2. Factory Pattern with Registry

The `CarrierRegistry` manages carrier instances with lazy instantiation:

```typescript
carrierRegistry.register('FEDEX', createFedExCarrier, fedexConfig);
const fedex = carrierRegistry.get('FEDEX');
```

#### 3. Domain-Driven Types

Clear separation between:
- **Domain models** (`src/domain/`) - Carrier-agnostic business objects
- **UPS types** (`src/carriers/ups/types.ts`) - UPS-specific API shapes
- **Mappers** (`src/carriers/ups/mappers.ts`) - Bidirectional transformation

Callers never see UPS request/response formats.

#### 4. Auth Provider Abstraction

Token lifecycle is transparent to the caller:

```typescript
interface AuthProvider {
  getToken(): Promise<string>;  // Handles caching + refresh
  invalidateToken(): void;
}
```

#### 5. Structured Errors

All errors are wrapped in `CarrierError` with:
- Error code for programmatic handling
- HTTP status when applicable
- Retryable flag for automatic retry logic
- Carrier identification
- Details for debugging

### Project Structure

```
src/
├── index.ts              # Public API exports
├── domain/               # Carrier-agnostic models & validation
│   ├── models.ts
│   └── schemas.ts
├── auth/                 # Authentication providers
│   ├── auth-provider.ts
│   └── ups-auth-provider.ts
├── carriers/             # Carrier implementations
│   ├── carrier.interface.ts
│   ├── carrier-registry.ts
│   └── ups/
│       ├── ups-carrier.ts
│       ├── types.ts
│       ├── mappers.ts
│       └── operations/
│           └── rating.ts
├── errors/               # Structured error types
│   └── carrier-error.ts
└── services/             # Service layer
    └── carrier-service.ts
```

## Running Tests

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Watch mode
npm run test:watch
```

Tests use **Vitest** with **MSW** (Mock Service Worker) for HTTP stubbing. No live API calls are made.

### Test Coverage

| Test Suite | What It Tests |
|------------|---------------|
| `schemas.test.ts` | Zod validation accepts/rejects correctly |
| `mappers.test.ts` | Domain ↔ UPS type transformations |
| `auth.test.ts` | Token acquisition, caching, refresh, errors |
| `rating.test.ts` | End-to-end rating flow, response parsing |
| `errors.test.ts` | HTTP errors, timeouts, rate limiting |

## What I Would Improve (Given More Time)

1. **Retry Logic** - Exponential backoff for transient failures with configurable retry policies
2. **Rate Limiting** - Client-side rate limit tracking to avoid hitting carrier limits
3. **Response Caching** - Cache rate quotes for identical requests (TTL-based)
4. **Observability** - Structured logging, OpenTelemetry tracing, metrics
5. **Additional Carriers** - FedEx, USPS, DHL implementations
6. **Additional Operations** - Label purchase, tracking, address validation
7. **Webhook Support** - For tracking status push notifications
8. **Request Deduplication** - Prevent duplicate requests for the same shipment

## API Reference

### CarrierService

```typescript
class CarrierService {
  getRates(request: RateRequest, options?: GetRatesOptions): Promise<GetRatesResult>;
  getRatesFromCarrier(request: RateRequest, carrier: CarrierCode): Promise<RateQuote[]>;
}
```

### Domain Types

```typescript
interface RateRequest {
  origin: Address;
  destination: Address;
  packages: Package[];
  serviceLevel?: ServiceLevel;
  shipDate?: Date;
}

interface RateQuote {
  carrier: CarrierCode;
  serviceCode: string;
  serviceName: string;
  serviceLevel: ServiceLevel;
  totalPrice: { amount: number; currency: CurrencyCode };
  estimatedDelivery?: Date;
  guaranteed: boolean;
  transitDays?: number;
}
```

### Error Codes

| Code | Description | Retryable |
|------|-------------|-----------|
| `NETWORK_ERROR` | Connection failed | Yes |
| `TIMEOUT` | Request timed out | Yes |
| `AUTH_FAILED` | Authentication error | No |
| `RATE_LIMITED` | Too many requests | Yes |
| `INVALID_REQUEST` | Bad request (400) | No |
| `CARRIER_UNAVAILABLE` | Server error (5xx) | Yes |
| `VALIDATION_ERROR` | Input validation failed | No |

## License

MIT
