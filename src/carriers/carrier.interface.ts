import type {
  Address,
  CarrierCode,
  RateQuote,
  RateRequest,
} from '../domain/models.js';

// Future operation types - kept for extensibility demonstration
export interface LabelRequest {
  origin: Address;
  destination: Address;
  packages: unknown[];
  serviceCode: string;
}

export interface Label {
  trackingNumber: string;
  labelData: string; // Base64 encoded
  labelFormat: 'PDF' | 'PNG' | 'ZPL';
}

export interface TrackingInfo {
  trackingNumber: string;
  status: string;
  events: TrackingEvent[];
}

export interface TrackingEvent {
  timestamp: Date;
  location: string;
  description: string;
}

export interface AddressValidation {
  isValid: boolean;
  suggestedAddress?: Address;
  messages: string[];
}

export interface Carrier {
  readonly name: string;
  readonly code: CarrierCode;
  getRates(request: RateRequest): Promise<RateQuote[]>;
  purchaseLabel?(request: LabelRequest): Promise<Label>;
  track?(trackingNumber: string): Promise<TrackingInfo>;
  validateAddress?(address: Address): Promise<AddressValidation>;
}

// Type guards for optional carrier operations
export function supportsLabels(
  carrier: Carrier
): carrier is Carrier & { purchaseLabel: NonNullable<Carrier['purchaseLabel']> } {
  return typeof carrier.purchaseLabel === 'function';
}

export function supportsTracking(
  carrier: Carrier
): carrier is Carrier & { track: NonNullable<Carrier['track']> } {
  return typeof carrier.track === 'function';
}

export function supportsAddressValidation(
  carrier: Carrier
): carrier is Carrier & { validateAddress: NonNullable<Carrier['validateAddress']> } {
  return typeof carrier.validateAddress === 'function';
}
