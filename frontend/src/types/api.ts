export interface ApiResponse<T> {
  data: T;
  statusCode: number;
  message: string;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiError {
  statusCode: number;
  message: string | string[];
  timestamp: string;
  path: string;
}

export interface AdminStats {
  users: {
    total: number;
    active: number;
    newLast30Days: number;
  };
  conversations: {
    total: number;
    newLast30Days: number;
  };
  messages: {
    total: number;
  };
  popularModels: Array<{
    model: string;
    count: string;
  }>;
}
