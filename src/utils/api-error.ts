import { AxiosError, isAxiosError } from 'axios';

import { ApiEnvelope } from '@/src/api/types';

export interface NormalizedFieldError {
  field: string | null;
  message: string;
}

export interface NormalizedApiError {
  statusCode: number;
  message: string;
  fieldErrors: NormalizedFieldError[];
  isNetwork: boolean;
  isUnauthorized: boolean;
  isConflict: boolean;
  isValidation: boolean;
}

function fallbackMessageFromStatus(statusCode: number): string {
  if (statusCode === 401) {
    return 'Session expired. Please login again.';
  }
  if (statusCode === 403) {
    return 'You do not have permission to perform this action.';
  }
  if (statusCode === 404) {
    return 'Requested resource was not found.';
  }
  if (statusCode === 409) {
    return 'Insufficient stock for one or more items.';
  }
  if (statusCode === 422) {
    return 'Validation failed.';
  }
  if (statusCode >= 500) {
    return 'Server error. Please try again in a moment.';
  }

  return 'Request failed.';
}

export function normalizeApiError(error: unknown, fallback = 'Request failed.'): NormalizedApiError {
  if (!isAxiosError(error)) {
    return {
      statusCode: 0,
      message: fallback,
      fieldErrors: [],
      isNetwork: false,
      isUnauthorized: false,
      isConflict: false,
      isValidation: false,
    };
  }

  const axiosError = error as AxiosError<ApiEnvelope<unknown>>;
  const statusCode = axiosError.response?.status ?? 0;
  const payload = axiosError.response?.data;
  const fieldErrors = payload?.errors ?? [];
  const firstFieldError = fieldErrors[0]?.message;
  const apiMessage = payload?.meta?.message;
  const message =
    firstFieldError ||
    apiMessage ||
    (statusCode ? fallbackMessageFromStatus(statusCode) : axiosError.message || fallback);

  return {
    statusCode,
    message,
    fieldErrors,
    isNetwork: !axiosError.response,
    isUnauthorized: statusCode === 401,
    isConflict: statusCode === 409,
    isValidation: statusCode === 422,
  };
}
