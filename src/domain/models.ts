/**
 * Carrier-agnostic domain models.
 * All carrier-specific types are mapped to/from these.
 */

export type CarrierCode = 'UPS' | 'FEDEX' | 'USPS' | 'DHL';

export type ServiceLevel =
  | 'GROUND'
  | 'EXPRESS'
  | 'EXPRESS_PLUS'
  | 'OVERNIGHT'
  | 'OVERNIGHT_EARLY'
  | 'TWO_DAY'
  | 'THREE_DAY'
  | 'INTERNATIONAL_ECONOMY'
  | 'INTERNATIONAL_PRIORITY';

export type WeightUnit = 'LB' | 'KG';
export type DimensionUnit = 'IN' | 'CM';
export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD';

export interface Address {
  street1: string;
  street2?: string;
  city: string;
  stateCode: string;
  postalCode: string;
  countryCode: string;
  residential?: boolean;
}

export interface Dimensions {
  length: number;
  width: number;
  height: number;
  unit: DimensionUnit;
}

export interface Weight {
  value: number;
  unit: WeightUnit;
}

export type PackagingType =
  | 'YOUR_PACKAGING'
  | 'CARRIER_SMALL_BOX'
  | 'CARRIER_MEDIUM_BOX'
  | 'CARRIER_LARGE_BOX'
  | 'CARRIER_PAK'
  | 'CARRIER_TUBE'
  | 'CARRIER_ENVELOPE';

export interface Package {
  weight: Weight;
  dimensions?: Dimensions;
  packagingType?: PackagingType;
  declaredValue?: {
    amount: number;
    currency: CurrencyCode;
  };
}

export interface RateRequest {
  origin: Address;
  destination: Address;
  packages: Package[];
  serviceLevel?: ServiceLevel;
  shipDate?: Date;
}

export interface RateQuote {
  carrier: CarrierCode;
  serviceCode: string;
  serviceName: string;
  serviceLevel: ServiceLevel;
  totalPrice: {
    amount: number;
    currency: CurrencyCode;
  };
  charges?: RateCharge[];
  estimatedDelivery?: Date;
  guaranteed: boolean;
  transitDays?: number;
}

export interface RateCharge {
  type: string;
  description: string;
  amount: number;
  currency: CurrencyCode;
}

export interface CarrierConfig {
  baseUrl: string;
  authUrl: string;
  clientId: string;
  clientSecret: string;
  merchantId: string;
  timeoutMs?: number;
}
