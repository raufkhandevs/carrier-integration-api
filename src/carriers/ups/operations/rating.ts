import axios, { AxiosError } from 'axios';
import type { AuthProvider } from '../../../auth/auth-provider.js';
import type { CarrierConfig, RateQuote, RateRequest } from '../../../domain/models.js';
import { CarrierError, ErrorCode } from '../../../errors/carrier-error.js';
import { toRateQuote, toUPSRateRequest } from '../mappers.js';
import type { UPSRateResponse, UPSErrorResponse } from '../types.js';

export async function executeRating(
  request: RateRequest,
  config: CarrierConfig,
  authProvider: AuthProvider
): Promise<RateQuote[]> {
  try {
    const token = await authProvider.getToken();
    const upsRequest = toUPSRateRequest(request, config.merchantId);

    const response = await axios.post<UPSRateResponse>(
      `${config.baseUrl}/api/rating/v1/Shop`,
      upsRequest,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'transId': `txn-${Date.now()}`,
          'transactionSrc': 'carrier-integration-service',
        },
        timeout: config.timeoutMs ?? 30000,
      }
    );

    return parseRatingResponse(response.data);
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      authProvider.invalidateToken();
    }
    throw handleRatingError(error);
  }
}

function parseRatingResponse(response: UPSRateResponse): RateQuote[] {
  const ratedShipments = response.RateResponse?.RatedShipment;

  if (!ratedShipments || !Array.isArray(ratedShipments)) {
    throw new CarrierError({
      code: ErrorCode.UNEXPECTED_RESPONSE,
      message: 'No rated shipments in response',
      carrier: 'UPS',
      retryable: false,
      details: response,
    });
  }

  const quotes = ratedShipments.map(toRateQuote);
  quotes.sort((a, b) => a.totalPrice.amount - b.totalPrice.amount);
  return quotes;
}

function handleRatingError(error: unknown): CarrierError {
  if (error instanceof CarrierError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<UPSErrorResponse>;

    if (axiosError.code === 'ECONNABORTED' || axiosError.code === 'ETIMEDOUT') {
      return CarrierError.timeout('UPS');
    }

    if (!axiosError.response) {
      return new CarrierError({
        code: ErrorCode.NETWORK_ERROR,
        message: axiosError.message || 'Network error',
        carrier: 'UPS',
        retryable: true,
        cause: axiosError,
      });
    }

    const status = axiosError.response.status;
    const data = axiosError.response.data;

    let message = `HTTP ${status} error from UPS`;
    if (data?.response?.errors && data.response.errors.length > 0) {
      message = data.response.errors.map((e) => e.message).join('; ');
    }

    return new CarrierError({
      code: mapHttpStatusToErrorCode(status),
      message,
      carrier: 'UPS',
      httpStatus: status,
      retryable: status >= 500 || status === 429,
      details: data,
    });
  }

  return CarrierError.fromUnknown(error, 'UPS');
}

function mapHttpStatusToErrorCode(status: number): ErrorCode {
  switch (status) {
    case 400: return ErrorCode.INVALID_REQUEST;
    case 401: return ErrorCode.AUTH_FAILED;
    case 403: return ErrorCode.AUTH_INVALID_CREDENTIALS;
    case 404: return ErrorCode.SERVICE_NOT_AVAILABLE;
    case 429: return ErrorCode.RATE_LIMITED;
    case 500:
    case 502:
    case 503:
    case 504: return ErrorCode.CARRIER_UNAVAILABLE;
    default: return ErrorCode.CARRIER_ERROR;
  }
}
