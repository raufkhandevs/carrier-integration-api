import { z } from 'zod';

export const CarrierCodeSchema = z.enum(['UPS', 'FEDEX', 'USPS', 'DHL']);

export const ServiceLevelSchema = z.enum([
  'GROUND',
  'EXPRESS',
  'EXPRESS_PLUS',
  'OVERNIGHT',
  'OVERNIGHT_EARLY',
  'TWO_DAY',
  'THREE_DAY',
  'INTERNATIONAL_ECONOMY',
  'INTERNATIONAL_PRIORITY',
]);

export const WeightUnitSchema = z.enum(['LB', 'KG']);
export const DimensionUnitSchema = z.enum(['IN', 'CM']);
export const CurrencyCodeSchema = z.enum(['USD', 'EUR', 'GBP', 'CAD']);

export const PackagingTypeSchema = z.enum([
  'YOUR_PACKAGING',
  'CARRIER_SMALL_BOX',
  'CARRIER_MEDIUM_BOX',
  'CARRIER_LARGE_BOX',
  'CARRIER_PAK',
  'CARRIER_TUBE',
  'CARRIER_ENVELOPE',
]);

export const AddressSchema = z.object({
  street1: z.string().min(1, 'Street address is required').max(100),
  street2: z.string().max(100).optional(),
  city: z.string().min(1, 'City is required').max(50),
  stateCode: z.string().min(2).max(3),
  postalCode: z.string().min(3).max(15),
  countryCode: z.string().length(2, 'Country code must be 2 characters'),
  residential: z.boolean().optional(),
});

export const WeightSchema = z.object({
  value: z.number().positive('Weight must be positive').max(150),
  unit: WeightUnitSchema,
});

export const DimensionsSchema = z.object({
  length: z.number().positive().max(108),
  width: z.number().positive().max(108),
  height: z.number().positive().max(108),
  unit: DimensionUnitSchema,
});

export const DeclaredValueSchema = z.object({
  amount: z.number().nonnegative(),
  currency: CurrencyCodeSchema,
});

export const PackageSchema = z.object({
  weight: WeightSchema,
  dimensions: DimensionsSchema.optional(),
  packagingType: PackagingTypeSchema.optional().default('YOUR_PACKAGING'),
  declaredValue: DeclaredValueSchema.optional(),
});

export const RateRequestSchema = z.object({
  origin: AddressSchema,
  destination: AddressSchema,
  packages: z.array(PackageSchema).min(1, 'At least one package is required').max(25),
  serviceLevel: ServiceLevelSchema.optional(),
  shipDate: z.date().optional(),
});

export const RateChargeSchema = z.object({
  type: z.string(),
  description: z.string(),
  amount: z.number(),
  currency: CurrencyCodeSchema,
});

export const RateQuoteSchema = z.object({
  carrier: CarrierCodeSchema,
  serviceCode: z.string(),
  serviceName: z.string(),
  serviceLevel: ServiceLevelSchema,
  totalPrice: z.object({
    amount: z.number().nonnegative(),
    currency: CurrencyCodeSchema,
  }),
  charges: z.array(RateChargeSchema).optional(),
  estimatedDelivery: z.date().optional(),
  guaranteed: z.boolean(),
  transitDays: z.number().int().positive().optional(),
});

export const CarrierConfigSchema = z.object({
  baseUrl: z.string().url(),
  authUrl: z.string().url(),
  clientId: z.string().min(1),
  clientSecret: z.string().min(1),
  merchantId: z.string().min(1),
  timeoutMs: z.number().int().positive().optional().default(30000),
});

export type AddressInput = z.input<typeof AddressSchema>;
export type PackageInput = z.input<typeof PackageSchema>;
export type RateRequestInput = z.input<typeof RateRequestSchema>;
export type CarrierConfigInput = z.input<typeof CarrierConfigSchema>;
