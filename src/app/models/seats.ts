// Interface cho ghế
export interface Seat {
  id: number;
  number: number;
  is_booked: string;
  id_row: number;
  id_type: number;
  type: string;
  row: string;
  status?: 'available' | 'held' | 'booked';
  holderId?: number | null;
  heldUntil?: string | null;
  selectedBy?: string;
  ticketId?: number;    // ID của vé được chọn
  ticketType?: number;  // Loại vé được chọn
  isLoading?: boolean;  // Hiển thị loading khi ghế đang xử lý
}

// Interface cho hàng ghế
export interface SeatRow {
  id: number;
  name: string;
  id_room: number;
  greeting: string;
  seats: Seat[];
}

// Interface cho response API lấy danh sách ghế
export interface SeatResponse {
  error: boolean;
  message: string;
  data: SeatRow[];
}
