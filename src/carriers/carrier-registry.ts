import type { CarrierCode, CarrierConfig } from '../domain/models.js';
import type { Carrier } from './carrier.interface.js';
import { CarrierError, ErrorCode } from '../errors/carrier-error.js';

export type CarrierFactory = (config: CarrierConfig) => Carrier;

/**
 * Manages carrier factories and instances.
 */
export class CarrierRegistry {
  private readonly factories: Map<CarrierCode, CarrierFactory> = new Map();
  private readonly instances: Map<CarrierCode, Carrier> = new Map();
  private readonly configs: Map<CarrierCode, CarrierConfig> = new Map();

  register(code: CarrierCode, factory: CarrierFactory, config: CarrierConfig): void {
    this.factories.set(code, factory);
    this.configs.set(code, config);
    this.instances.delete(code);
  }

  get(code: CarrierCode): Carrier {
    const existing = this.instances.get(code);
    if (existing) {
      return existing;
    }

    const factory = this.factories.get(code);
    const config = this.configs.get(code);

    if (!factory || !config) {
      throw new CarrierError({
        code: ErrorCode.CARRIER_UNAVAILABLE,
        message: `Carrier '${code}' is not registered`,
        carrier: code,
        retryable: false,
      });
    }

    const instance = factory(config);
    this.instances.set(code, instance);
    return instance;
  }

  getRegisteredCarriers(): CarrierCode[] {
    return Array.from(this.factories.keys());
  }

  isRegistered(code: CarrierCode): boolean {
    return this.factories.has(code);
  }

  clearInstances(): void {
    this.instances.clear();
  }

  unregister(code: CarrierCode): void {
    this.factories.delete(code);
    this.configs.delete(code);
    this.instances.delete(code);
  }
}

export const carrierRegistry = new CarrierRegistry();
