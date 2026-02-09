/**
 * Carrier Integration Service
 *
 * A production-ready shipping carrier integration service
 * that wraps the UPS Rating API with extensible architecture
 * for supporting additional carriers and operations.
 *
 * @packageDocumentation
 */

// Domain exports
export * from './domain/index.js';

// Error exports
export * from './errors/index.js';

// Auth exports
export * from './auth/index.js';

// Carrier exports
export * from './carriers/index.js';

// Service exports
export * from './services/index.js';

// Re-export commonly used types at top level for convenience
export type {
  Address,
  Package,
  RateRequest,
  RateQuote,
  CarrierCode,
  ServiceLevel,
  CarrierConfig,
} from './domain/models.js';

export { CarrierError, ErrorCode } from './errors/carrier-error.js';
export { CarrierService, carrierService } from './services/carrier-service.js';
export { carrierRegistry } from './carriers/carrier-registry.js';
export { createUPSCarrier } from './carriers/ups/ups-carrier.js';
