export interface AuthToken {
  accessToken: string;
  tokenType: string;
  expiresAt: Date;
}

export interface AuthProvider {
  getToken(): Promise<string>;
  invalidateToken(): void;
  hasValidToken(): boolean;
}
