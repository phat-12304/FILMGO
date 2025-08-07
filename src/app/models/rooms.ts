export interface Room {
  id: number;
  name: string;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
  rows?: Row[];
}

export interface Row {
  id: number;
  name: string;
  id_room: number;
  greeting?: string;
  created_at?: string;
  updated_at?: string | null;
  deleted_at?: string | null;
  seats?: Seat[];
}

export interface Seat {
  id: number;
  row: string;
  number: number;
  type: string;
  id_row: number;
  created_at?: string;
  updated_at?: string;
}

export interface SeatType {
  id: number;
  seat_name: string;
  created_at?: string | null;
  updated_at?: string | null;
  deleted_at?: string | null;
}

// Định nghĩa kiểu dữ liệu SeatRow cho component
export interface SeatRow extends Row {
  seats: Seat[];
}
