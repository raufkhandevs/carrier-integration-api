import type {
  Address,
  CurrencyCode,
  DimensionUnit,
  Package,
  PackagingType,
  RateCharge,
  RateQuote,
  RateRequest,
  ServiceLevel,
  WeightUnit,
} from '../../domain/models.js';
import type {
  UPSAddress,
  UPSCharge,
  UPSPackage,
  UPSRatedShipment,
  UPSRateRequest,
  UPSService,
} from './types.js';
import { UPS_SERVICE_CODES } from './types.js';

// Domain → UPS Mappers

export function toUPSAddress(address: Address): UPSAddress {
  const upsAddress: UPSAddress = {
    City: address.city,
    PostalCode: address.postalCode,
    CountryCode: address.countryCode,
  };

  const addressLines: string[] = [];
  if (address.street1) addressLines.push(address.street1);
  if (address.street2) addressLines.push(address.street2);
  if (addressLines.length > 0) {
    upsAddress.AddressLine = addressLines;
  }

  if (address.stateCode) {
    upsAddress.StateProvinceCode = address.stateCode;
  }

  if (address.residential) {
    upsAddress.ResidentialAddressIndicator = 'Y';
  }

  return upsAddress;
}

function toUPSWeightUnit(unit: WeightUnit): string {
  return unit === 'LB' ? 'LBS' : 'KGS';
}

function toUPSDimensionUnit(unit: DimensionUnit): string {
  return unit;
}

function toUPSPackagingCode(type?: PackagingType): string {
  const mapping: Record<PackagingType, string> = {
    'YOUR_PACKAGING': '02',
    'CARRIER_SMALL_BOX': '2a',
    'CARRIER_MEDIUM_BOX': '2b',
    'CARRIER_LARGE_BOX': '2c',
    'CARRIER_PAK': '04',
    'CARRIER_TUBE': '03',
    'CARRIER_ENVELOPE': '01',
  };
  return mapping[type ?? 'YOUR_PACKAGING'];
}

export function toUPSPackage(pkg: Package): UPSPackage {
  const upsPackage: UPSPackage = {
    PackagingType: {
      Code: toUPSPackagingCode(pkg.packagingType),
    },
    PackageWeight: {
      UnitOfMeasurement: {
        Code: toUPSWeightUnit(pkg.weight.unit),
      },
      Weight: pkg.weight.value.toFixed(1),
    },
  };

  if (pkg.dimensions) {
    upsPackage.Dimensions = {
      UnitOfMeasurement: {
        Code: toUPSDimensionUnit(pkg.dimensions.unit),
      },
      Length: pkg.dimensions.length.toFixed(1),
      Width: pkg.dimensions.width.toFixed(1),
      Height: pkg.dimensions.height.toFixed(1),
    };
  }

  if (pkg.declaredValue) {
    upsPackage.PackageServiceOptions = {
      DeclaredValue: {
        CurrencyCode: pkg.declaredValue.currency,
        MonetaryValue: pkg.declaredValue.amount.toFixed(2),
      },
    };
  }

  return upsPackage;
}

function toUPSServiceCode(level: ServiceLevel): string {
  const mapping: Record<ServiceLevel, string> = {
    'GROUND': '03',
    'EXPRESS': '02',
    'EXPRESS_PLUS': '59',
    'TWO_DAY': '02',
    'THREE_DAY': '12',
    'OVERNIGHT': '01',
    'OVERNIGHT_EARLY': '14',
    'INTERNATIONAL_ECONOMY': '08',
    'INTERNATIONAL_PRIORITY': '07',
  };
  return mapping[level];
}

export function toUPSRateRequest(request: RateRequest, merchantId: string): UPSRateRequest {
  const upsRequest: UPSRateRequest = {
    RateRequest: {
      Request: {
        RequestOption: 'Shop',
        SubVersion: '2205',
        TransactionReference: {
          CustomerContext: `rate-${Date.now()}`,
        },
      },
      Shipment: {
        Shipper: {
          ShipperNumber: merchantId,
          Address: toUPSAddress(request.origin),
        },
        ShipTo: {
          Address: toUPSAddress(request.destination),
        },
        ShipFrom: {
          Address: toUPSAddress(request.origin),
        },
        Package: request.packages.map(toUPSPackage),
        ShipmentRatingOptions: {
          NegotiatedRatesIndicator: 'Y',
        },
      },
    },
  };

  if (request.serviceLevel) {
    const service: UPSService = {
      Code: toUPSServiceCode(request.serviceLevel),
    };
    upsRequest.RateRequest.Shipment.Service = service;
  }

  if (request.shipDate) {
    const dateStr = formatUPSDate(request.shipDate);
    upsRequest.RateRequest.Shipment.DeliveryTimeInformation = {
      PackageBillType: '03',
      Pickup: {
        Date: dateStr,
      },
    };
  }

  return upsRequest;
}

function formatUPSDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
}

// UPS → Domain Mappers

function toServiceLevel(code: string): ServiceLevel {
  const mapping: Record<string, ServiceLevel> = {
    '01': 'OVERNIGHT',
    '02': 'TWO_DAY',
    '03': 'GROUND',
    '07': 'INTERNATIONAL_PRIORITY',
    '08': 'INTERNATIONAL_ECONOMY',
    '11': 'GROUND',
    '12': 'THREE_DAY',
    '13': 'OVERNIGHT',
    '14': 'OVERNIGHT_EARLY',
    '54': 'INTERNATIONAL_PRIORITY',
    '59': 'EXPRESS_PLUS',
    '65': 'EXPRESS',
  };
  return mapping[code] ?? 'GROUND';
}

function toCurrencyCode(code: string): CurrencyCode {
  const valid: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'CAD'];
  if (valid.includes(code as CurrencyCode)) {
    return code as CurrencyCode;
  }
  return 'USD';
}

function parseCharge(charge: UPSCharge, type: string): RateCharge {
  return {
    type,
    description: type,
    amount: parseFloat(charge.MonetaryValue),
    currency: toCurrencyCode(charge.CurrencyCode),
  };
}

function parseUPSDate(dateStr: string): Date | undefined {
  if (!dateStr || dateStr.length !== 8) return undefined;
  
  const year = parseInt(dateStr.substring(0, 4), 10);
  const month = parseInt(dateStr.substring(4, 6), 10) - 1;
  const day = parseInt(dateStr.substring(6, 8), 10);
  
  return new Date(year, month, day);
}

export function toRateQuote(rated: UPSRatedShipment): RateQuote {
  const serviceCode = rated.Service.Code;
  const serviceName = UPS_SERVICE_CODES[serviceCode] ?? `UPS Service ${serviceCode}`;
  
  // Prefer negotiated rates if available
  const totalCharge = rated.NegotiatedRateCharges?.TotalCharge ?? rated.TotalCharges;
  
  const charges: RateCharge[] = [
    parseCharge(rated.TransportationCharges, 'Transportation'),
  ];
  
  if (rated.ServiceOptionsCharges) {
    charges.push(parseCharge(rated.ServiceOptionsCharges, 'Service Options'));
  }

  let estimatedDelivery: Date | undefined;
  let transitDays: number | undefined;
  let guaranteed = false;

  if (rated.GuaranteedDelivery) {
    guaranteed = true;
    if (rated.GuaranteedDelivery.BusinessDaysInTransit) {
      transitDays = parseInt(rated.GuaranteedDelivery.BusinessDaysInTransit, 10);
    }
  }

  if (rated.TimeInTransit?.ServiceSummary?.EstimatedArrival) {
    const arrival = rated.TimeInTransit.ServiceSummary.EstimatedArrival;
    if (arrival.Arrival?.Date) {
      estimatedDelivery = parseUPSDate(arrival.Arrival.Date);
    }
    if (arrival.BusinessDaysInTransit) {
      transitDays = parseInt(arrival.BusinessDaysInTransit, 10);
    }
  }

  return {
    carrier: 'UPS',
    serviceCode,
    serviceName,
    serviceLevel: toServiceLevel(serviceCode),
    totalPrice: {
      amount: parseFloat(totalCharge.MonetaryValue),
      currency: toCurrencyCode(totalCharge.CurrencyCode),
    },
    charges,
    estimatedDelivery,
    guaranteed,
    transitDays,
  };
}
