export const authTokenResponse = {
  access_token: 'mock_access_token_abc123xyz789',
  token_type: 'Bearer',
  expires_in: 3600,
  issued_at: new Date().toISOString(),
  status: 'approved',
};

export const authTokenShortExpiryResponse = {
  access_token: 'mock_short_lived_token',
  token_type: 'Bearer',
  expires_in: 2,
  issued_at: new Date().toISOString(),
  status: 'approved',
};
