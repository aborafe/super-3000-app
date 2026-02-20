export interface ApiErrorItem {
  field: string | null;
  message: string;
}

export interface PaginatedMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface ApiMeta {
  message?: string;
  pagination?: PaginatedMeta;
}

export interface ApiEnvelope<T> {
  status: boolean;
  data: T;
  meta?: ApiMeta;
  errors?: ApiErrorItem[];
}

export interface ApiResult<T> {
  data: T;
  meta?: ApiMeta;
}
