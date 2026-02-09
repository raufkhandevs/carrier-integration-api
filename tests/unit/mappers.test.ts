import { describe, it, expect } from 'vitest';
import {
  toUPSAddress,
  toUPSPackage,
  toUPSRateRequest,
  toRateQuote,
} from '../../src/carriers/ups/mappers.js';
import type { Address, Package, RateRequest } from '../../src/domain/models.js';
import type { UPSRatedShipment } from '../../src/carriers/ups/types.js';

describe('toUPSAddress', () => {
  it('should map a complete address', () => {
    const address: Address = {
      street1: '123 Main St',
      street2: 'Suite 100',
      city: 'New York',
      stateCode: 'NY',
      postalCode: '10001',
      countryCode: 'US',
      residential: true,
    };

    const upsAddress = toUPSAddress(address);

    expect(upsAddress.AddressLine).toEqual(['123 Main St', 'Suite 100']);
    expect(upsAddress.City).toBe('New York');
    expect(upsAddress.StateProvinceCode).toBe('NY');
    expect(upsAddress.PostalCode).toBe('10001');
    expect(upsAddress.CountryCode).toBe('US');
    expect(upsAddress.ResidentialAddressIndicator).toBe('Y');
  });

  it('should map a minimal address', () => {
    const address: Address = {
      street1: '123 Main St',
      city: 'New York',
      stateCode: 'NY',
      postalCode: '10001',
      countryCode: 'US',
    };

    const upsAddress = toUPSAddress(address);

    expect(upsAddress.AddressLine).toEqual(['123 Main St']);
    expect(upsAddress.ResidentialAddressIndicator).toBeUndefined();
  });
});

describe('toUPSPackage', () => {
  it('should map a complete package', () => {
    const pkg: Package = {
      weight: { value: 5.5, unit: 'LB' },
      dimensions: { length: 10, width: 8, height: 6, unit: 'IN' },
      packagingType: 'YOUR_PACKAGING',
      declaredValue: { amount: 100, currency: 'USD' },
    };

    const upsPackage = toUPSPackage(pkg);

    expect(upsPackage.PackagingType.Code).toBe('02');
    expect(upsPackage.PackageWeight.Weight).toBe('5.5');
    expect(upsPackage.PackageWeight.UnitOfMeasurement.Code).toBe('LBS');
    expect(upsPackage.Dimensions?.Length).toBe('10.0');
    expect(upsPackage.Dimensions?.Width).toBe('8.0');
    expect(upsPackage.Dimensions?.Height).toBe('6.0');
    expect(upsPackage.PackageServiceOptions?.DeclaredValue?.MonetaryValue).toBe('100.00');
  });

  it('should map package without dimensions', () => {
    const pkg: Package = {
      weight: { value: 5, unit: 'KG' },
    };

    const upsPackage = toUPSPackage(pkg);

    expect(upsPackage.PackageWeight.UnitOfMeasurement.Code).toBe('KGS');
    expect(upsPackage.Dimensions).toBeUndefined();
  });
});

describe('toUPSRateRequest', () => {
  it('should build a complete rate request', () => {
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
      serviceLevel: 'GROUND',
    };

    const upsRequest = toUPSRateRequest(request, '123456');

    expect(upsRequest.RateRequest.Shipment.Shipper.ShipperNumber).toBe('123456');
    expect(upsRequest.RateRequest.Shipment.ShipTo.Address.PostalCode).toBe('90210');
    expect(upsRequest.RateRequest.Shipment.Package).toHaveLength(1);
    expect(upsRequest.RateRequest.Shipment.Service?.Code).toBe('03');
  });
});

describe('toRateQuote', () => {
  it('should map a UPS rated shipment to domain quote', () => {
    const rated: UPSRatedShipment = {
      Service: {
        Code: '03',
        Description: 'UPS Ground',
      },
      BillingWeight: {
        UnitOfMeasurement: { Code: 'LBS' },
        Weight: '5.0',
      },
      TransportationCharges: {
        CurrencyCode: 'USD',
        MonetaryValue: '12.50',
      },
      TotalCharges: {
        CurrencyCode: 'USD',
        MonetaryValue: '12.50',
      },
      GuaranteedDelivery: {
        BusinessDaysInTransit: '5',
      },
    };

    const quote = toRateQuote(rated);

    expect(quote.carrier).toBe('UPS');
    expect(quote.serviceCode).toBe('03');
    expect(quote.serviceName).toBe('UPS Ground');
    expect(quote.serviceLevel).toBe('GROUND');
    expect(quote.totalPrice.amount).toBe(12.5);
    expect(quote.totalPrice.currency).toBe('USD');
    expect(quote.guaranteed).toBe(true);
    expect(quote.transitDays).toBe(5);
  });

  it('should prefer negotiated rates', () => {
    const rated: UPSRatedShipment = {
      Service: { Code: '03' },
      BillingWeight: {
        UnitOfMeasurement: { Code: 'LBS' },
        Weight: '5.0',
      },
      TransportationCharges: {
        CurrencyCode: 'USD',
        MonetaryValue: '15.00',
      },
      TotalCharges: {
        CurrencyCode: 'USD',
        MonetaryValue: '15.00',
      },
      NegotiatedRateCharges: {
        TotalCharge: {
          CurrencyCode: 'USD',
          MonetaryValue: '10.50',
        },
      },
    };

    const quote = toRateQuote(rated);

    expect(quote.totalPrice.amount).toBe(10.5);
  });

  it('should map service codes to service levels', () => {
    const testCases = [
      { code: '01', expected: 'OVERNIGHT' },
      { code: '02', expected: 'TWO_DAY' },
      { code: '03', expected: 'GROUND' },
      { code: '12', expected: 'THREE_DAY' },
    ];

    for (const { code, expected } of testCases) {
      const rated: UPSRatedShipment = {
        Service: { Code: code },
        BillingWeight: {
          UnitOfMeasurement: { Code: 'LBS' },
          Weight: '5.0',
        },
        TransportationCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '10.00',
        },
        TotalCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '10.00',
        },
      };

      const quote = toRateQuote(rated);
      expect(quote.serviceLevel).toBe(expected);
    }
  });
});
