import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BookingData, BookingOptions, BookingSeat, BookingFood } from '../models/booking';
import { TicketType } from '../models/ticket-type';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class BookingService {
  private readonly STORAGE_KEY = 'booking_data';
  private readonly BOOKED_SEATS_KEY = 'booked_seats';
  private apiUrl = `${environment.apiUrl}/api`;

  constructor(private http: HttpClient) {}

  // ===== LOCAL STORAGE =====
  saveBookingData(
    selectedSeats: BookingSeat[],
    selectedFoods: BookingFood[],
    showtimeId: number,
    total: number,
    ticketTypes: TicketType[]
  ): void {
    const bookingOptions: BookingOptions = {
      seats: selectedSeats,
      food: selectedFoods
    };

    const bookingData: BookingData = {
      total: total,
      id_user: 1,
      id_promotion: null,
      id_showtime: showtimeId,
      options: bookingOptions
    };

    if (typeof window !== 'undefined') {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(bookingData));
    }
  }

  getBookingData(): any {
    if (typeof window === 'undefined') {
      return null;
    }
    const data = localStorage.getItem(this.STORAGE_KEY);
    return data ? JSON.parse(data) : null;
  }

  clearBookingData(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(this.STORAGE_KEY);
    }
  }

  // ===== SEAT HOLDING APIs =====
  holdSeat(seatId: number, showtimeId: number, ticketTypeId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/hold-seat`, {
      id_seat: seatId,
      id_showtime: showtimeId,
      id_ticket_type: ticketTypeId
    }, { withCredentials: true });
  }

  releaseSeat(seatId: number, showtimeId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/remove-ticket`, {
      seat_id: seatId,
      showtime_id: showtimeId
    });
  }

  removeSeatById(seatId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/auth/remove-seat/${seatId}`, { withCredentials: true });
  }



  // Đặt ghế khi thanh toán thành công
  bookSeats(seatIds: number[], showtimeId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/book-seats`, {
      seat_ids: seatIds,
      showtime_id: showtimeId
    }, { withCredentials: true });
  }

  // ===== LƯU FOOD ĐÃ CHỌN =====
  saveFoodSelection(selectedFoods: any[]): Observable<any> {
    return this.http.post(`${environment.apiUrl}/api/auth/ticket-food`, {
      food: JSON.stringify(selectedFoods.map(f => ({ id: f.id, quantity: f.quantity })))
    }, { headers: { 'Content-Type': 'application/json' } });
  }

  releaseAllTickets(): Observable<any> {
    // Lấy thông tin từ localStorage nếu có
    const bookingData = this.getBookingData();
    const showtimeId = bookingData?.id_showtime;
    // Lấy danh sách ghế đang giữ từ localStorage
    let heldSeats: number[] = [];
    try {
      if (typeof window !== 'undefined') {
        const heldSeatsStr = localStorage.getItem('held_seats');
        if (heldSeatsStr) {
          heldSeats = JSON.parse(heldSeatsStr);
        }
      }
    } catch (e) {
      heldSeats = [];
    }

    // Nếu có danh sách ghế đang giữ và showtimeId, giải phóng từng ghế
    if (heldSeats.length > 0 && showtimeId) {
      // Gọi API cho từng ghế, trả về observable kết hợp
      return new Observable(observer => {
        let completed = 0;
        let hasError = false;
        heldSeats.forEach((seatId) => {
          this.http.post(`${this.apiUrl}/auth/remove-ticket`, {
            seat_id: seatId,
            showtime_id: showtimeId
          }, { withCredentials: true }).subscribe({
            next: (res) => {
              completed++;
              if (completed === heldSeats.length && !hasError) {
                observer.next({ success: true });
                observer.complete();
              }
            },
            error: (err) => {
              hasError = true;
              observer.error(err);
            }
          });
        });
        if (heldSeats.length === 0) {
          observer.next({ success: true });
          observer.complete();
        }
      });
    } else {
      // Nếu không có danh sách ghế, fallback về logic cũ
      if (showtimeId) {
        return this.http.post(`${this.apiUrl}/auth/remove-ticket`, {
          showtime_id: showtimeId
        }, { withCredentials: true });
      } else {
        return this.http.post(`${this.apiUrl}/auth/remove-ticket`, {}, { withCredentials: true });
      }
    }
  }
}
