// Interface cho ghế đã chọn
export interface BookingSeat {
  id: number;        // ID của ghế
  _id_type: number; // ID của vé (đổi tên từ id_ticket)
}

export interface BookingFood {
  id: number;
  id_type: number;
  quantity: number;
}

// Interface cho options chứa danh sách ghế và đồ ăn
export interface BookingOptions {
  seats: BookingSeat[];
  food: BookingFood[];
}

// Interface chính cho dữ liệu đặt vé
export interface BookingData {
  total: number;
  id_user: number;
  id_promotion: number | null;
  id_showtime: number;
  options: BookingOptions;
}
