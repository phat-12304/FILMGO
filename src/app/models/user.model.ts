// src/app/models/user.model.ts
export interface User {
  id: number;
  name: string;
  email: string;
  password: string;
  phone: string;
  image: string;
  birthday: string;
  point: number;
  role: string;
  verify_email_at: string;
  reset_otp: string | null;
  reset_otp_expires: string | null;
  otp_verified: number;
  created_at: string;
  updated_at: string | null;
  deleted_at: string | null;
}

export interface ApiResponse<T> {
  error: boolean;
  message: string;
  data: T;
}

export interface PaginatedResponse<T> {
  current_page: number;
  data: T[];
  first_page_url: string;
  from: number;
  last_page: number;
  last_page_url: string;
  links: any[];
  next_page_url: string | null;
  path: string;
  per_page: number;
  prev_page_url: string | null;
  to: number;
  total: number;
}
