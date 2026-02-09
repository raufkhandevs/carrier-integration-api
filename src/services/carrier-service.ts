import type { CarrierCode, RateQuote, RateRequest } from '../domain/models.js';
import { RateRequestSchema } from '../domain/schemas.js';
import { carrierRegistry } from '../carriers/carrier-registry.js';
import { CarrierError } from '../errors/carrier-error.js';

export interface GetRatesOptions {
  carriers?: CarrierCode[];
  throwOnCarrierError?: boolean;
}

export interface GetRatesResult {
  quotes: RateQuote[];
  errors: Array<{ carrier: CarrierCode; error: CarrierError }>;
}

export class CarrierService {
  async getRates(request: RateRequest, options: GetRatesOptions = {}): Promise<GetRatesResult> {
    const validationResult = RateRequestSchema.safeParse(request);
    if (!validationResult.success) {
      throw CarrierError.validation(
        validationResult.error.issues.map((i) => ({
          path: i.path,
          message: i.message,
        }))
      );
    }

    const carriersToQuery = options.carriers ?? carrierRegistry.getRegisteredCarriers();

    if (carriersToQuery.length === 0) {
      throw new CarrierError({
        code: 'CARRIER_UNAVAILABLE' as any,
        message: 'No carriers registered',
        retryable: false,
      });
    }

    const results = await Promise.allSettled(
      carriersToQuery.map(async (code) => {
        const carrier = carrierRegistry.get(code);
        const quotes = await carrier.getRates(request);
        return { code, quotes };
      })
    );

    const allQuotes: RateQuote[] = [];
    const errors: Array<{ carrier: CarrierCode; error: CarrierError }> = [];

    for (const result of results) {
      if (result.status === 'fulfilled') {
        allQuotes.push(...result.value.quotes);
      } else {
        const error = CarrierError.fromUnknown(result.reason);
        errors.push({
          carrier: error.carrier ?? ('UNKNOWN' as CarrierCode),
          error,
        });

        if (options.throwOnCarrierError) {
          throw error;
        }
      }
    }

    allQuotes.sort((a, b) => a.totalPrice.amount - b.totalPrice.amount);
    return { quotes: allQuotes, errors };
  }

  async getRatesFromCarrier(request: RateRequest, carrier: CarrierCode): Promise<RateQuote[]> {
    const result = await this.getRates(request, {
      carriers: [carrier],
      throwOnCarrierError: true,
    });
    return result.quotes;
  }
}

export const carrierService = new CarrierService();
