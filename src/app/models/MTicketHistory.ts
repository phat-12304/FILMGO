export interface MTicketHistory {
  id: number;
  type: string;
  datetime: string;
  total: number;
  point: number;
  status?: string; // Thêm trường status
}

export interface PaginationData {
  current_page: number;
  data: MTicketHistory[];
  first_page_url: string;
  from: number;
  last_page: number;
  last_page_url: string;
  links: PaginationLink[];
  next_page_url: string | null;
  path: string;
  per_page: number;
  prev_page_url: string | null;
  to: number;
  total: number;
}

export interface PaginationLink {
  url: string | null;
  label: string;
  active: boolean;
}

export interface MTicketHistoryResponse {
  error: boolean;
  message: string;
  data: PaginationData;
}
