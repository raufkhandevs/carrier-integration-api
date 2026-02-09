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
  timeoutMs: 5000,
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
      dimensions: { length: 10, width: 8, height: 6, unit: 'IN' },
    },
  ],
};

describe('UPSCarrier - Rating', () => {
  let carrier: UPSCarrier;

  beforeEach(() => {
    carrier = new UPSCarrier(testConfig);
  });

  describe('getRates', () => {
    it('should return rate quotes for a valid request', async () => {
      const quotes = await carrier.getRates(validRateRequest);

      expect(quotes).toBeInstanceOf(Array);
      expect(quotes.length).toBeGreaterThan(0);

      const quote = quotes[0]!;
      expect(quote.carrier).toBe('UPS');
      expect(quote.serviceCode).toBe('03');
      expect(quote.serviceName).toBe('UPS Ground');
      expect(quote.serviceLevel).toBe('GROUND');
      expect(quote.totalPrice.amount).toBe(12.5);
      expect(quote.totalPrice.currency).toBe('USD');
    });

    it('should return multiple quotes sorted by price', async () => {
      server.use(errorHandlers.ratingMultipleServices);

      const quotes = await carrier.getRates(validRateRequest);

      expect(quotes.length).toBe(3);
      
      expect(quotes[0]!.totalPrice.amount).toBeLessThanOrEqual(quotes[1]!.totalPrice.amount);
      expect(quotes[1]!.totalPrice.amount).toBeLessThanOrEqual(quotes[2]!.totalPrice.amount);

      expect(quotes[0]!.serviceCode).toBe('03');
      expect(quotes[1]!.serviceCode).toBe('02');
      expect(quotes[2]!.serviceCode).toBe('01');
    });

    it('should include transit days and guaranteed flag', async () => {
      const quotes = await carrier.getRates(validRateRequest);
      const quote = quotes[0]!;

      expect(quote.transitDays).toBe(5);
      expect(quote.guaranteed).toBe(true);
    });

    it('should include charges breakdown', async () => {
      const quotes = await carrier.getRates(validRateRequest);
      const quote = quotes[0]!;

      expect(quote.charges).toBeDefined();
      expect(quote.charges!.length).toBeGreaterThan(0);
      expect(quote.charges![0]!.type).toBe('Transportation');
    });
  });

  describe('validation', () => {
    it('should reject invalid request - empty packages', async () => {
      const invalidRequest = {
        ...validRateRequest,
        packages: [],
      };

      await expect(carrier.getRates(invalidRequest)).rejects.toThrow(CarrierError);

      try {
        await carrier.getRates(invalidRequest);
      } catch (error) {
        expect(error).toBeInstanceOf(CarrierError);
        const carrierError = error as CarrierError;
        expect(carrierError.code).toBe(ErrorCode.VALIDATION_ERROR);
      }
    });

    it('should reject invalid request - invalid address', async () => {
      const invalidRequest = {
        ...validRateRequest,
        origin: {
          ...validRateRequest.origin,
          countryCode: 'INVALID',
        },
      };

      await expect(carrier.getRates(invalidRequest)).rejects.toThrow(CarrierError);
    });

    it('should reject invalid request - invalid weight', async () => {
      const invalidRequest = {
        ...validRateRequest,
        packages: [
          {
            weight: { value: -1, unit: 'LB' as const },
          },
        ],
      };

      await expect(carrier.getRates(invalidRequest)).rejects.toThrow(CarrierError);
    });
  });

  describe('with service level filter', () => {
    it('should accept service level in request', async () => {
      const requestWithService: RateRequest = {
        ...validRateRequest,
        serviceLevel: 'GROUND',
      };

      const quotes = await carrier.getRates(requestWithService);
      expect(quotes.length).toBeGreaterThan(0);
    });
  });
});
