import { http, HttpResponse, delay } from 'msw';
import { authTokenResponse } from './fixtures/auth.js';
import { ratingSuccessResponse, ratingMultipleServicesResponse } from './fixtures/rating.js';

const UPS_BASE_URL = 'https://wwwcie.ups.com';

export const handlers = [
  http.post(`${UPS_BASE_URL}/security/v1/oauth/token`, async () => {
    await delay(50);
    return HttpResponse.json(authTokenResponse);
  }),

  http.post(`${UPS_BASE_URL}/api/rating/v1/Shop`, async () => {
    await delay(100);
    return HttpResponse.json(ratingSuccessResponse);
  }),
];

export const errorHandlers = {
  authFailure: http.post(`${UPS_BASE_URL}/security/v1/oauth/token`, () => {
    return HttpResponse.json(
      {
        response: {
          errors: [{ code: '250003', message: 'Invalid client credentials' }],
        },
      },
      { status: 401 }
    );
  }),

  authTimeout: http.post(`${UPS_BASE_URL}/security/v1/oauth/token`, async () => {
    await delay(60000);
    return HttpResponse.json(authTokenResponse);
  }),

  rating400: http.post(`${UPS_BASE_URL}/api/rating/v1/Shop`, () => {
    return HttpResponse.json(
      {
        response: {
          errors: [{ code: '110001', message: 'Missing required field: shipper address' }],
        },
      },
      { status: 400 }
    );
  }),

  rating429: http.post(`${UPS_BASE_URL}/api/rating/v1/Shop`, () => {
    return HttpResponse.json(
      {
        response: {
          errors: [{ code: '429001', message: 'Rate limit exceeded. Try again later.' }],
        },
      },
      { status: 429, headers: { 'Retry-After': '60' } }
    );
  }),

  rating500: http.post(`${UPS_BASE_URL}/api/rating/v1/Shop`, () => {
    return HttpResponse.json(
      {
        response: {
          errors: [{ code: '500001', message: 'Internal server error' }],
        },
      },
      { status: 500 }
    );
  }),

  ratingTimeout: http.post(`${UPS_BASE_URL}/api/rating/v1/Shop`, async () => {
    await delay(60000);
    return HttpResponse.json(ratingSuccessResponse);
  }),

  ratingMalformed: http.post(`${UPS_BASE_URL}/api/rating/v1/Shop`, () => {
    return new HttpResponse('{ invalid json', {
      headers: { 'Content-Type': 'application/json' },
    });
  }),

  ratingMultipleServices: http.post(`${UPS_BASE_URL}/api/rating/v1/Shop`, () => {
    return HttpResponse.json(ratingMultipleServicesResponse);
  }),
};
