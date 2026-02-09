import axios, { AxiosError } from 'axios';
import type { AuthProvider, AuthToken } from './auth-provider.js';
import type { CarrierConfig } from '../domain/models.js';
import { CarrierError, ErrorCode } from '../errors/carrier-error.js';

interface UPSTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  issued_at?: string;
  status?: string;
}

// Refresh 60s before expiry to avoid race conditions
const TOKEN_REFRESH_BUFFER_MS = 60 * 1000;

export class UPSAuthProvider implements AuthProvider {
  private readonly config: CarrierConfig;
  private cachedToken: AuthToken | null = null;
  private tokenPromise: Promise<AuthToken> | null = null;

  constructor(config: CarrierConfig) {
    this.config = config;
  }

  async getToken(): Promise<string> {
    if (this.hasValidToken()) {
      return this.cachedToken!.accessToken;
    }

    // Deduplicate concurrent token requests
    if (this.tokenPromise) {
      const token = await this.tokenPromise;
      return token.accessToken;
    }

    try {
      this.tokenPromise = this.fetchToken();
      const token = await this.tokenPromise;
      this.cachedToken = token;
      return token.accessToken;
    } finally {
      this.tokenPromise = null;
    }
  }

  invalidateToken(): void {
    this.cachedToken = null;
    this.tokenPromise = null;
  }

  hasValidToken(): boolean {
    if (!this.cachedToken) {
      return false;
    }
    const bufferTime = new Date(Date.now() + TOKEN_REFRESH_BUFFER_MS);
    return this.cachedToken.expiresAt > bufferTime;
  }

  private async fetchToken(): Promise<AuthToken> {
    try {
      const credentials = Buffer.from(
        `${this.config.clientId}:${this.config.clientSecret}`
      ).toString('base64');

      const response = await axios.post<UPSTokenResponse>(
        this.config.authUrl,
        'grant_type=client_credentials',
        {
          headers: {
            'Authorization': `Basic ${credentials}`,
            'Content-Type': 'application/x-www-form-urlencoded',
            'Accept': 'application/json',
            'x-merchant-id': this.config.merchantId,
          },
          timeout: this.config.timeoutMs ?? 30000,
        }
      );

      const data = response.data;
      const expiresIn = data.expires_in ?? 3600;
      const expiresAt = new Date(Date.now() + expiresIn * 1000);

      return {
        accessToken: data.access_token,
        tokenType: data.token_type,
        expiresAt,
      };
    } catch (error) {
      throw this.handleAuthError(error);
    }
  }

  private handleAuthError(error: unknown): CarrierError {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;

      if (axiosError.code === 'ECONNABORTED' || axiosError.code === 'ETIMEDOUT') {
        return CarrierError.timeout('UPS');
      }

      if (axiosError.response) {
        const status = axiosError.response.status;
        const data = axiosError.response.data;

        if (status === 401 || status === 403) {
          return new CarrierError({
            code: ErrorCode.AUTH_INVALID_CREDENTIALS,
            message: 'Invalid UPS credentials',
            carrier: 'UPS',
            httpStatus: status,
            retryable: false,
            details: data,
          });
        }

        return CarrierError.fromHttpStatus(status, data, 'UPS');
      }

      return new CarrierError({
        code: ErrorCode.NETWORK_ERROR,
        message: axiosError.message,
        carrier: 'UPS',
        retryable: true,
        cause: axiosError,
      });
    }

    return CarrierError.fromUnknown(error, 'UPS');
  }
}
