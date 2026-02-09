import { describe, it, expect } from 'vitest';
import {
  AddressSchema,
  PackageSchema,
  RateRequestSchema,
  WeightSchema,
  DimensionsSchema,
} from '../../src/domain/schemas.js';

describe('AddressSchema', () => {
  it('should validate a complete address', () => {
    const address = {
      street1: '123 Main St',
      street2: 'Suite 100',
      city: 'New York',
      stateCode: 'NY',
      postalCode: '10001',
      countryCode: 'US',
      residential: true,
    };

    const result = AddressSchema.safeParse(address);
    expect(result.success).toBe(true);
  });

  it('should validate a minimal address', () => {
    const address = {
      street1: '123 Main St',
      city: 'New York',
      stateCode: 'NY',
      postalCode: '10001',
      countryCode: 'US',
    };

    const result = AddressSchema.safeParse(address);
    expect(result.success).toBe(true);
  });

  it('should reject address without required fields', () => {
    const address = {
      street1: '123 Main St',
      city: 'New York',
    };

    const result = AddressSchema.safeParse(address);
    expect(result.success).toBe(false);
  });

  it('should reject empty street address', () => {
    const address = {
      street1: '',
      city: 'New York',
      stateCode: 'NY',
      postalCode: '10001',
      countryCode: 'US',
    };

    const result = AddressSchema.safeParse(address);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain('required');
    }
  });

  it('should reject invalid country code length', () => {
    const address = {
      street1: '123 Main St',
      city: 'New York',
      stateCode: 'NY',
      postalCode: '10001',
      countryCode: 'USA',
    };

    const result = AddressSchema.safeParse(address);
    expect(result.success).toBe(false);
  });
});

describe('WeightSchema', () => {
  it('should validate valid weight', () => {
    const weight = { value: 5.5, unit: 'LB' as const };
    const result = WeightSchema.safeParse(weight);
    expect(result.success).toBe(true);
  });

  it('should reject zero weight', () => {
    const weight = { value: 0, unit: 'LB' as const };
    const result = WeightSchema.safeParse(weight);
    expect(result.success).toBe(false);
  });

  it('should reject negative weight', () => {
    const weight = { value: -1, unit: 'LB' as const };
    const result = WeightSchema.safeParse(weight);
    expect(result.success).toBe(false);
  });

  it('should reject weight exceeding maximum', () => {
    const weight = { value: 200, unit: 'LB' as const };
    const result = WeightSchema.safeParse(weight);
    expect(result.success).toBe(false);
  });
});

describe('DimensionsSchema', () => {
  it('should validate valid dimensions', () => {
    const dimensions = {
      length: 10,
      width: 8,
      height: 6,
      unit: 'IN' as const,
    };
    const result = DimensionsSchema.safeParse(dimensions);
    expect(result.success).toBe(true);
  });

  it('should reject negative dimension', () => {
    const dimensions = {
      length: -1,
      width: 8,
      height: 6,
      unit: 'IN' as const,
    };
    const result = DimensionsSchema.safeParse(dimensions);
    expect(result.success).toBe(false);
  });
});

describe('PackageSchema', () => {
  it('should validate a complete package', () => {
    const pkg = {
      weight: { value: 5, unit: 'LB' },
      dimensions: { length: 10, width: 8, height: 6, unit: 'IN' },
      packagingType: 'YOUR_PACKAGING',
      declaredValue: { amount: 100, currency: 'USD' },
    };

    const result = PackageSchema.safeParse(pkg);
    expect(result.success).toBe(true);
  });

  it('should validate package with weight only', () => {
    const pkg = {
      weight: { value: 5, unit: 'LB' },
    };

    const result = PackageSchema.safeParse(pkg);
    expect(result.success).toBe(true);
  });

  it('should default packaging type to YOUR_PACKAGING', () => {
    const pkg = {
      weight: { value: 5, unit: 'LB' },
    };

    const result = PackageSchema.safeParse(pkg);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.packagingType).toBe('YOUR_PACKAGING');
    }
  });
});

describe('RateRequestSchema', () => {
  const validAddress = {
    street1: '123 Main St',
    city: 'New York',
    stateCode: 'NY',
    postalCode: '10001',
    countryCode: 'US',
  };

  const validPackage = {
    weight: { value: 5, unit: 'LB' },
    dimensions: { length: 10, width: 8, height: 6, unit: 'IN' },
  };

  it('should validate a complete rate request', () => {
    const request = {
      origin: validAddress,
      destination: { ...validAddress, postalCode: '90210', stateCode: 'CA' },
      packages: [validPackage],
      serviceLevel: 'GROUND',
    };

    const result = RateRequestSchema.safeParse(request);
    expect(result.success).toBe(true);
  });

  it('should reject request without packages', () => {
    const request = {
      origin: validAddress,
      destination: { ...validAddress, postalCode: '90210' },
      packages: [],
    };

    const result = RateRequestSchema.safeParse(request);
    expect(result.success).toBe(false);
  });

  it('should reject request with too many packages', () => {
    const packages = Array(26).fill(validPackage);
    const request = {
      origin: validAddress,
      destination: validAddress,
      packages,
    };

    const result = RateRequestSchema.safeParse(request);
    expect(result.success).toBe(false);
  });
});
