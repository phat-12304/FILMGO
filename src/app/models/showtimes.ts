export interface Movie {
  id: number;
  name?: string;
  title?: string;
  image?: string;
  trailer?: string;
  status?: string;
  duration?: string; // Thời lượng phim dạng "HH:MM:SS"
  description?: string; // Bổ sung description để tránh lỗi Angular
}

export interface Room {
  id: number;
  name: string;
}

export interface Showtime {
  id: number;
  datetime: string;
  is_special: string;
  id_movie: number;
  id_room: number;
  movie?: Movie; // movie có kiểu mới với title
  room?: Room;
  showtime_ticket_types?: ShowtimeTicketType[];
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
  options?: any;
  time_end?: string; // Thời gian kết thúc suất chiếu từ API
}

export interface ShowtimeResponse {
  error: boolean;
  message: string;
  data: Showtime[];
}

export interface ShowtimeDateResponse {
  error: boolean;
  message: string;
  data: {
    [key: string]: Showtime[];
  };
}

export interface ShowtimeTimeResponse {
  error: boolean;
  message: string;
  data: {
    [key: string]: Showtime[];
  };
}

// Interface cho sự kiện FullCalendar
export interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  backgroundColor?: string;
  borderColor?: string;
  textColor?: string;
  extendedProps?: {
    showtime: Showtime;
  };
}

export interface ShowtimeTicketType {
  id?: number;
  price: number;
  id_showtime: number;
  id_ticket_type: string | number;
}
