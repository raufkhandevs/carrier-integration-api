import type { CarrierCode } from '../domain/models.js';

export enum ErrorCode {
  NETWORK_ERROR = 'NETWORK_ERROR',
  TIMEOUT = 'TIMEOUT',
  CONNECTION_REFUSED = 'CONNECTION_REFUSED',
  AUTH_FAILED = 'AUTH_FAILED',
  AUTH_TOKEN_EXPIRED = 'AUTH_TOKEN_EXPIRED',
  AUTH_INVALID_CREDENTIALS = 'AUTH_INVALID_CREDENTIALS',
  INVALID_REQUEST = 'INVALID_REQUEST',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  MISSING_REQUIRED_FIELD = 'MISSING_REQUIRED_FIELD',
  RATE_LIMITED = 'RATE_LIMITED',
  CARRIER_ERROR = 'CARRIER_ERROR',
  CARRIER_UNAVAILABLE = 'CARRIER_UNAVAILABLE',
  SERVICE_NOT_AVAILABLE = 'SERVICE_NOT_AVAILABLE',
  PARSE_ERROR = 'PARSE_ERROR',
  UNEXPECTED_RESPONSE = 'UNEXPECTED_RESPONSE',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

export interface CarrierErrorOptions {
  code: ErrorCode;
  message: string;
  carrier?: CarrierCode;
  httpStatus?: number;
  retryable?: boolean;
  details?: unknown;
  cause?: Error;
}

export class CarrierError extends Error {
  readonly code: ErrorCode;
  readonly carrier?: CarrierCode;
  readonly httpStatus?: number;
  readonly retryable: boolean;
  readonly details?: unknown;

  constructor(options: CarrierErrorOptions) {
    super(options.message);
    this.name = 'CarrierError';
    this.code = options.code;
    this.carrier = options.carrier;
    this.httpStatus = options.httpStatus;
    this.retryable = options.retryable ?? false;
    this.details = options.details;

    if (options.cause) {
      this.cause = options.cause;
    }

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, CarrierError);
    }
  }

  static fromUnknown(error: unknown, carrier?: CarrierCode): CarrierError {
    if (error instanceof CarrierError) {
      return error;
    }

    if (error instanceof Error) {
      return new CarrierError({
        code: ErrorCode.UNKNOWN_ERROR,
        message: error.message,
        carrier,
        cause: error,
      });
    }

    return new CarrierError({
      code: ErrorCode.UNKNOWN_ERROR,
      message: String(error),
      carrier,
    });
  }

  static validation(issues: Array<{ path: (string | number)[]; message: string }>): CarrierError {
    const details = issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    return new CarrierError({
      code: ErrorCode.VALIDATION_ERROR,
      message: `Validation failed: ${details}`,
      retryable: false,
      details: issues,
    });
  }

  static timeout(carrier?: CarrierCode): CarrierError {
    return new CarrierError({
      code: ErrorCode.TIMEOUT,
      message: 'Request timed out',
      carrier,
      retryable: true,
    });
  }

  static authFailed(message: string, carrier?: CarrierCode): CarrierError {
    return new CarrierError({
      code: ErrorCode.AUTH_FAILED,
      message,
      carrier,
      retryable: false,
    });
  }

  static rateLimited(retryAfterMs?: number, carrier?: CarrierCode): CarrierError {
    return new CarrierError({
      code: ErrorCode.RATE_LIMITED,
      message: 'Rate limit exceeded',
      carrier,
      retryable: true,
      details: retryAfterMs ? { retryAfterMs } : undefined,
    });
  }

  static fromHttpStatus(status: number, body: unknown, carrier?: CarrierCode): CarrierError {
    let code: ErrorCode;
    let retryable = false;

    switch (status) {
      case 400: code = ErrorCode.INVALID_REQUEST; break;
      case 401: code = ErrorCode.AUTH_FAILED; break;
      case 403: code = ErrorCode.AUTH_INVALID_CREDENTIALS; break;
      case 404: code = ErrorCode.SERVICE_NOT_AVAILABLE; break;
      case 429: code = ErrorCode.RATE_LIMITED; retryable = true; break;
      case 500:
      case 502:
      case 503:
      case 504: code = ErrorCode.CARRIER_UNAVAILABLE; retryable = true; break;
      default: code = ErrorCode.CARRIER_ERROR;
    }

    return new CarrierError({
      code,
      message: `HTTP ${status} error from carrier`,
      carrier,
      httpStatus: status,
      retryable,
      details: body,
    });
  }

  toJSON(): Record<string, unknown> {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      carrier: this.carrier,
      httpStatus: this.httpStatus,
      retryable: this.retryable,
      details: this.details,
    };
  }
}
