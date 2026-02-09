import { describe, it, expect, beforeEach } from 'vitest';
import { UPSCarrier } from '../../src/carriers/ups/ups-carrier.js';
import type { CarrierConfig, RateRequest } from '../../src/domain/models.js';
import { server } from '../mocks/server.js';
import { errorHandlers } from '../mocks/handlers.js';
import { CarrierError, ErrorCode } from '../../src/errors/carrier-error.js';

const testConfig: CarrierConfig = {
  baseUrl: 'https://wwwcie.ups.com',
  authUrl: 'https://wwwcie.ups.com/security/v1/oauth/token',
  clientId: 'test_client_id',
  clientSecret: 'test_client_secret',
  merchantId: '123456',
  timeoutMs: 500,
};

const validRateRequest: RateRequest = {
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
    },
  ],
};

describe('Error Handling', () => {
  let carrier: UPSCarrier;

  beforeEach(() => {
    carrier = new UPSCarrier(testConfig);
  });

  describe('HTTP 400 - Bad Request', () => {
    it('should throw CarrierError with INVALID_REQUEST code', async () => {
      server.use(errorHandlers.rating400);

      try {
        await carrier.getRates(validRateRequest);
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(CarrierError);
        const carrierError = error as CarrierError;
        
        expect(carrierError.code).toBe(ErrorCode.INVALID_REQUEST);
        expect(carrierError.carrier).toBe('UPS');
        expect(carrierError.httpStatus).toBe(400);
        expect(carrierError.retryable).toBe(false);
      }
    });

    it('should include error details from response', async () => {
      server.use(errorHandlers.rating400);

      try {
        await carrier.getRates(validRateRequest);
        expect.fail('Should have thrown');
      } catch (error) {
        const carrierError = error as CarrierError;
        expect(carrierError.details).toBeDefined();
      }
    });
  });

  describe('HTTP 429 - Rate Limited', () => {
    it('should throw CarrierError with RATE_LIMITED code', async () => {
      server.use(errorHandlers.rating429);

      try {
        await carrier.getRates(validRateRequest);
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(CarrierError);
        const carrierError = error as CarrierError;
        
        expect(carrierError.code).toBe(ErrorCode.RATE_LIMITED);
        expect(carrierError.retryable).toBe(true);
      }
    });
  });

  describe('HTTP 500 - Server Error', () => {
    it('should throw CarrierError with CARRIER_UNAVAILABLE code', async () => {
      server.use(errorHandlers.rating500);

      try {
        await carrier.getRates(validRateRequest);
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(CarrierError);
        const carrierError = error as CarrierError;
        
        expect(carrierError.code).toBe(ErrorCode.CARRIER_UNAVAILABLE);
        expect(carrierError.httpStatus).toBe(500);
        expect(carrierError.retryable).toBe(true);
      }
    });
  });

  describe('Timeouts', () => {
    it('should throw CarrierError with TIMEOUT code', async () => {
      server.use(errorHandlers.ratingTimeout);

      try {
        await carrier.getRates(validRateRequest);
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(CarrierError);
        const carrierError = error as CarrierError;
        
        expect([ErrorCode.TIMEOUT, ErrorCode.NETWORK_ERROR]).toContain(carrierError.code);
        expect(carrierError.retryable).toBe(true);
      }
    });
  });

  describe('CarrierError utilities', () => {
    it('should serialize to JSON correctly', async () => {
      server.use(errorHandlers.rating400);

      try {
        await carrier.getRates(validRateRequest);
      } catch (error) {
        const carrierError = error as CarrierError;
        const json = carrierError.toJSON();

        expect(json.name).toBe('CarrierError');
        expect(json.code).toBe(ErrorCode.INVALID_REQUEST);
        expect(json.carrier).toBe('UPS');
        expect(json.httpStatus).toBe(400);
        expect(json.retryable).toBe(false);
      }
    });

    it('should provide meaningful error message', async () => {
      server.use(errorHandlers.rating400);

      try {
        await carrier.getRates(validRateRequest);
      } catch (error) {
        const carrierError = error as CarrierError;
        expect(carrierError.message).toContain('shipper address');
      }
    });
  });

  describe('fromUnknown utility', () => {
    it('should wrap unknown errors', () => {
      const unknownError = new Error('Something went wrong');
      const carrierError = CarrierError.fromUnknown(unknownError, 'UPS');

      expect(carrierError).toBeInstanceOf(CarrierError);
      expect(carrierError.code).toBe(ErrorCode.UNKNOWN_ERROR);
      expect(carrierError.message).toBe('Something went wrong');
      expect(carrierError.carrier).toBe('UPS');
    });

    it('should return CarrierError as-is', () => {
      const original = new CarrierError({
        code: ErrorCode.TIMEOUT,
        message: 'Timeout',
        carrier: 'UPS',
      });

      const result = CarrierError.fromUnknown(original);
      expect(result).toBe(original);
    });
  });

  describe('static factory methods', () => {
    it('should create timeout error', () => {
      const error = CarrierError.timeout('UPS');

      expect(error.code).toBe(ErrorCode.TIMEOUT);
      expect(error.carrier).toBe('UPS');
      expect(error.retryable).toBe(true);
    });

    it('should create validation error', () => {
      const issues = [
        { path: ['origin', 'postalCode'], message: 'Required' },
        { path: ['packages', 0, 'weight'], message: 'Must be positive' },
      ];

      const error = CarrierError.validation(issues);

      expect(error.code).toBe(ErrorCode.VALIDATION_ERROR);
      expect(error.message).toContain('origin.postalCode');
      expect(error.message).toContain('packages.0.weight');
    });

    it('should create rate limited error', () => {
      const error = CarrierError.rateLimited(60000, 'UPS');

      expect(error.code).toBe(ErrorCode.RATE_LIMITED);
      expect(error.retryable).toBe(true);
      expect(error.details).toEqual({ retryAfterMs: 60000 });
    });
  });
});
