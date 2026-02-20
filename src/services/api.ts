export interface ServiceResult<T> {
  data: T;
  isMock: boolean;
}

export { ApiEnvelope, ApiErrorItem, ApiMeta, PaginatedMeta } from '@/src/api/types';
export { apiClient as api } from '@/src/api/client';
