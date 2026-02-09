import { describe, it, expect, beforeEach } from 'vitest';
import { UPSAuthProvider } from '../../src/auth/ups-auth-provider.js';
import type { CarrierConfig } from '../../src/domain/models.js';
import { server } from '../mocks/server.js';
import { errorHandlers } from '../mocks/handlers.js';
import { CarrierError, ErrorCode } from '../../src/errors/carrier-error.js';

const testConfig: CarrierConfig = {
  baseUrl: 'https://wwwcie.ups.com',
  authUrl: 'https://wwwcie.ups.com/security/v1/oauth/token',
  clientId: 'test_client_id',
  clientSecret: 'test_client_secret',
  merchantId: '123456',
  timeoutMs: 5000,
};

describe('UPSAuthProvider', () => {
  let authProvider: UPSAuthProvider;

  beforeEach(() => {
    authProvider = new UPSAuthProvider(testConfig);
  });

  describe('getToken', () => {
    it('should acquire a token on first request', async () => {
      const token = await authProvider.getToken();

      expect(token).toBe('mock_access_token_abc123xyz789');
      expect(authProvider.hasValidToken()).toBe(true);
    });

    it('should reuse cached token for subsequent requests', async () => {
      const token1 = await authProvider.getToken();
      const token2 = await authProvider.getToken();

      expect(token1).toBe(token2);
    });

    it('should handle concurrent token requests', async () => {
      const promises = [
        authProvider.getToken(),
        authProvider.getToken(),
        authProvider.getToken(),
      ];

      const tokens = await Promise.all(promises);

      expect(tokens[0]).toBe(tokens[1]);
      expect(tokens[1]).toBe(tokens[2]);
    });
  });

  describe('invalidateToken', () => {
    it('should clear cached token', async () => {
      await authProvider.getToken();
      expect(authProvider.hasValidToken()).toBe(true);

      authProvider.invalidateToken();
      expect(authProvider.hasValidToken()).toBe(false);
    });

    it('should fetch new token after invalidation', async () => {
      const token1 = await authProvider.getToken();
      authProvider.invalidateToken();
      
      const token2 = await authProvider.getToken();
      
      expect(token2).toBe('mock_access_token_abc123xyz789');
    });
  });

  describe('error handling', () => {
    it('should throw CarrierError on auth failure', async () => {
      server.use(errorHandlers.authFailure);

      await expect(authProvider.getToken()).rejects.toThrow(CarrierError);
      
      try {
        await authProvider.getToken();
      } catch (error) {
        expect(error).toBeInstanceOf(CarrierError);
        const carrierError = error as CarrierError;
        expect(carrierError.code).toBe(ErrorCode.AUTH_INVALID_CREDENTIALS);
        expect(carrierError.carrier).toBe('UPS');
        expect(carrierError.retryable).toBe(false);
      }
    });

    it('should handle timeout errors', async () => {
      const shortTimeoutProvider = new UPSAuthProvider({
        ...testConfig,
        timeoutMs: 50,
      });

      server.use(errorHandlers.authTimeout);

      await expect(shortTimeoutProvider.getToken()).rejects.toThrow(CarrierError);
    });
  });

  describe('hasValidToken', () => {
    it('should return false when no token is cached', () => {
      expect(authProvider.hasValidToken()).toBe(false);
    });

    it('should return true when valid token is cached', async () => {
      await authProvider.getToken();
      expect(authProvider.hasValidToken()).toBe(true);
    });

    it('should return false after token is invalidated', async () => {
      await authProvider.getToken();
      authProvider.invalidateToken();
      expect(authProvider.hasValidToken()).toBe(false);
    });
  });
});
