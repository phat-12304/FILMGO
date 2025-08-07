export interface Promotion {
  id?: number;
  name: string;
  value: number;
  unit: string;
  content: string;
  content_blog: string;
  image?: string;
  code: string;
  id_movie?: number | null;
  expiry_date?: string | null;
  start_date?: string; // Bổ sung start_date để tránh lỗi Angular
  end_date?: string;   // Bổ sung end_date để tránh lỗi Angular
  type?: string;       // Bổ sung type để tránh lỗi Angular ('percent' | 'amount')
  min_order: number;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
  discount?: number;
}
