export interface Movies {
  id?: number;           // Primary key từ database
  _id?: number;          // Compatibility với MongoDB
  uniqueId?: string;     // Unique identifier
  title: string;         // Tên phim tiếng Anh
  name: string;          // Tên phim tiếng Việt
  image: string;         // URL ảnh chính
  poster: string;        // URL poster
  description: string;   // Mô tả phim
  trailer: string;       // URL trailer
  duration: string;      // Thời lượng (ví dụ: "120 phút", "2h 30m")
  status: string;        // Trạng thái: 'hoạt động' | 'coming' | 'không hoạt động'
  minimum_age: number;   // Độ tuổi tối thiểu (0-18)
  id_director: number;   // ID của đạo diễn
  id_nation?: number;    // ID quốc gia (optional)
  release_date?: string; // Bổ sung ngày phát hành để tránh lỗi Angular
  type?: { id: number; name: string }; // Bổ sung type để tránh lỗi Angular
  nations?: { id: number; nation: string }; // Bổ sung nations để tránh lỗi Angular
  options?: any;         // JSON chứa actors và movie_types
  created_at: string;    // Thời gian tạo (ISO string)
  updated_at?: string;   // Thời gian cập nhật (ISO string)
  deleted_at?: string;   // Thời gian xóa (soft delete)
  actors?: { id: number; name: string }[];
  nation?: { id: number; name: string };
  movie_types?: { id: number; name: string }[];
  slug?: string;         // Slug cho URL routing
}

// Interface cho form data
export interface MovieFormData {
  title: string;
  name: string;
  image: string;
  poster: string;
  description: string;
  trailer: string;
  duration: string;
  minimum_age: number;
  id_director: number | string;
  status: string;
}

// Interface cho response từ API
export interface MovieApiResponse {
  error: boolean;
  message: string;
  data: Movies | Movies[];
}

// Enum cho trạng thái phim
export enum MovieStatus {
  ACTIVE = 'hoạt động',      // Đang chiếu
  COMING = 'coming',      // Sắp chiếu // xoá
  INACTIVE = 'không hoạt động'   // Ngừng chiếu
}

// Type guard để kiểm tra Movies object
export function isValidMovie(obj: any): obj is Movies {
  return obj &&
    typeof obj.title === 'string' &&
    typeof obj.name === 'string' &&
    typeof obj.image === 'string' &&
    typeof obj.poster === 'string' &&
    typeof obj.description === 'string' &&
    typeof obj.trailer === 'string' &&
    typeof obj.duration === 'string' &&
    typeof obj.status === 'string' &&
    typeof obj.minimum_age === 'number' &&
    typeof obj.id_director === 'number' &&
    typeof obj.created_at === 'string';
}

// Utility function để tạo Movies object từ form data
export function createMovieFromForm(formData: MovieFormData): Movies {
  return {
    title: formData.title.trim(),
    name: formData.name.trim(),
    image: formData.image.trim(),
    poster: formData.poster.trim(),
    description: formData.description.trim(),
    trailer: formData.trailer.trim(),
    duration: formData.duration.trim(),
    minimum_age: Number(formData.minimum_age),
    id_director: Number(formData.id_director),
    status: formData.status.trim(),
    created_at: new Date().toISOString()
  };
}

// Default movie object để tránh undefined errors
export const DEFAULT_MOVIE: Partial<Movies> = {
  title: '',
  name: '',
  image: '',
  poster: '',
  description: '',
  trailer: '',
  duration: '',
  minimum_age: 0,
  id_director: 0,
  status: MovieStatus.COMING,
  created_at: new Date().toISOString()
};

// Interface cho pagination response từ Laravel API
export interface PaginationLinks {
  first: string;
  last: string;
  prev: string | null;
  next: string | null;
}

export interface PaginationMeta {
  current_page: number;
  from: number;
  last_page: number;
  links: Array<{
    url: string | null;
    label: string;
    active: boolean;
  }>;
  path: string;
  per_page: number;
  to: number;
  total: number;
}

export interface PaginatedMoviesResponse {
  error: boolean;
  message: string;
  data: {
    data: Movies[];           // Dữ liệu phim
    current_page: number;     // Trang hiện tại
    first_page_url: string;   // URL trang đầu
    from: number;             // Bản ghi đầu tiên
    last_page: number;        // Trang cuối cùng
    last_page_url: string;    // URL trang cuối
    links: PaginationLinks;   // Các liên kết phân trang
    next_page_url: string | null; // URL trang tiếp theo
    path: string;             // Đường dẫn cơ sở
    per_page: number;         // Số bản ghi mỗi trang
    prev_page_url: string | null; // URL trang trước
    to: number;               // Bản ghi cuối cùng
    total: number;            // Tổng số bản ghi
  };
}

// Interface cho pagination parameters
export interface PaginationParams {
  page?: number;
  per_page?: number;
  search?: string;
  sort_by?: string;
  sort_direction?: 'asc' | 'desc';
}
