export interface Gift {
  id: number;
  id_promotion: number;
  id_milestone: number;
  created_at?: string;
  updated_at?: string;
  promotion: {
    id: number;
    name: string;
    value: number;
    unit: string;
    content: string;
    content_blog: string;
    image: string;
    code: string;
    id_movie: number | null;
    expiry_date: string;
    min_order: number;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
  };
  milestone: {
    id: number;
    name: string;
    number: number;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
  };
}

export interface GiftApiResponse {
  error: boolean;
  message: string;
  data: Gift[];
}

export interface GiftPaginatedApiResponse {
  error: boolean;
  message: string;
  data: {
    data: Gift[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    links: any[];
  };
}

export interface CreateGiftRequest {
  id_promotion: number;
  id_milestone: number;
}

export interface UpdateGiftRequest {
  id_promotion?: number;
  id_milestone?: number;
}

export function isValidGift(obj: any): obj is Gift {
  return obj &&
    typeof obj.id === 'number' &&
    typeof obj.id_promotion === 'number' &&
    typeof obj.id_milestone === 'number' &&
    obj.promotion &&
    obj.milestone;
}