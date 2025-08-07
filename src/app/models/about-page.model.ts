export interface Page {
  id?: number;
  name: string;
  content: string;
  created_at?: string;
  updated_at?: string;
}

export interface PageResponse {
  success: boolean;
  data?: Page;
  message?: string;
}

export interface PageListResponse {
  success: boolean;
  data?: Page[];
  message?: string;
}

export interface ImageUploadResponse {
  uploaded: number;
  fileName?: string;
  url?: string;
  error?: {
    message: string;
  };
}

export interface PageUpdateRequest {
  name: string;
  content: string;
}

export interface PageCreateRequest {
  name: string;
  content: string;
}