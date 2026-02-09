import type { Carrier } from '../carrier.interface.js';
import type { CarrierConfig, RateQuote, RateRequest } from '../../domain/models.js';
import { RateRequestSchema } from '../../domain/schemas.js';
import { UPSAuthProvider } from '../../auth/ups-auth-provider.js';
import { CarrierError } from '../../errors/carrier-error.js';
import { executeRating } from './operations/rating.js';

export class UPSCarrier implements Carrier {
  readonly name = 'United Parcel Service';
  readonly code = 'UPS' as const;

  private readonly config: CarrierConfig;
  private readonly authProvider: UPSAuthProvider;

  constructor(config: CarrierConfig) {
    this.config = config;
    this.authProvider = new UPSAuthProvider(config);
  }

  async getRates(request: RateRequest): Promise<RateQuote[]> {
    const validationResult = RateRequestSchema.safeParse(request);
    if (!validationResult.success) {
      throw CarrierError.validation(
        validationResult.error.issues.map((i) => ({
          path: i.path,
          message: i.message,
        }))
      );
    }

    return executeRating(request, this.config, this.authProvider);
  }
}

export function createUPSCarrier(config: CarrierConfig): Carrier {
  return new UPSCarrier(config);
}
