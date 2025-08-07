import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy } from '@angular/core';
import { EchoService } from '../../echo.service';
import { Subscription } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface Seat {
  id: string;
  status: 'available' | 'held' | 'booked';
  holderId?: number;
  heldUntil?: string;
}

@Component({
  selector: 'app-seatmap',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './seat_map.component.html',
  styleUrls: ['./seat_map.component.css']
})
export class SeatmapComponent implements OnInit, OnDestroy {
  seatRows: Seat[][] = [];
  echoSub: any;
  isLoggedIn = false;
  currentUserId: number | null = null;
  heldSeats: Set<string> = new Set();
  otherHeldSeats: Set<string> = new Set();

  private apiUrl = `${environment.apiUrl}/api`

  constructor(
    private echoService: EchoService,
    private http: HttpClient
  ) {}

  ngOnInit() {
    // Tạo giả lập sơ đồ ghế 5x5
    this.seatRows = Array.from({ length: 5 }, (_, rowIdx) =>
      Array.from({ length: 5 }, (_, colIdx) => ({
        id: `${String.fromCharCode(65 + rowIdx)}${colIdx + 1}`,
        status: 'available'
      }))
    );

    // Kiểm tra đăng nhập
    this.checkLoginStatus();

    // Lắng nghe realtime từ backend (Reverb/Pusher)
    this.echoSub = this.echoService
      .listenSeatUpdates()
      .listen('.seat.held', (event: any) => {
        this.handleSeatHeld(event);
      })
      .listen('.seat.released', (event: any) => {
        this.handleSeatReleased(event);
      })
      .listen('.seat.remove', (event: any) => {
        this.handleSeatReleased(event);
      })
      .listen('.ticket.remove', (event: any) => {
        this.handleSeatReleased(event);
      });
  }

  // Kiểm tra trạng thái đăng nhập
  checkLoginStatus(): void {
    const token = localStorage.getItem('token') ||
                  localStorage.getItem('access_token') ||
                  localStorage.getItem('auth_token') ||
                  sessionStorage.getItem('token');

    const userInfo = localStorage.getItem('user_info') ||
                     localStorage.getItem('userInfo') ||
                     sessionStorage.getItem('user_info');

    this.isLoggedIn = !!token;

    if (userInfo) {
      try {
        const user = JSON.parse(userInfo);
        this.currentUserId = user.id || null;
      } catch (e) {
        console.error('Lỗi parse user info:', e);
      }
    }
  }

  // Update trạng thái ghế khi nhận event từ backend
  handleSeatHeld(event: any) {
    const { id, holder_id, current_status, held_until } = event;
    console.log('Event seat.held received:', event);

    // Cập nhật đúng seat trong seatRows
    for (const row of this.seatRows) {
      for (const seat of row) {
        if (seat.id === id.toString()) {
          seat.status = current_status;
          seat.holderId = holder_id;
          seat.heldUntil = held_until;

          // Cập nhật danh sách ghế được giữ
          if (holder_id === this.currentUserId) {
            this.heldSeats.add(seat.id);
          } else {
            this.otherHeldSeats.add(seat.id);
          }

          console.log(`Updated seat ${id} to status: ${current_status}`);
          break;
        }
      }
    }
  }

  // Update trạng thái ghế khi được hủy giữ
  handleSeatReleased(event: any) {
    const { id } = event;
    console.log('Event seat.released received:', event);

    // Cập nhật đúng seat trong seatRows
    for (const row of this.seatRows) {
      for (const seat of row) {
        if (seat.id === id.toString()) {
          seat.status = 'available';
          seat.holderId = undefined;
          seat.heldUntil = undefined;

          // Xóa khỏi danh sách ghế được giữ
          this.heldSeats.delete(seat.id);
          this.otherHeldSeats.delete(seat.id);

          console.log(`Updated seat ${id} to available`);
          break;
        }
      }
    }
  }

  // User chọn ghế (gọi API Laravel để giữ ghế)
  selectSeat(seat: Seat) {
    if (!this.isLoggedIn) {
      alert('Vui lòng đăng nhập để chọn ghế!');
      return;
    }

    if (seat.status !== 'available') {
      alert('Ghế này không khả dụng!');
      return;
    }

    console.log('Chọn ghế:', seat.id);

    // Gọi API giữ ghế
    this.http.post(`${this.apiUrl}/auth/hold-seat`, {
      id_seat: parseInt(seat.id),
      id_showtime: 1, // Giả sử showtime ID = 1
      id_ticket_type: 1 // Giả sử ticket type ID = 1
    }, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token') || localStorage.getItem('access_token') || localStorage.getItem('auth_token')}`
      },
      withCredentials: true
    })
    .subscribe({
      next: (response: any) => {
        console.log('Giữ ghế thành công:', response);
        // Cập nhật UI ngay lập tức
        seat.status = 'held';
        seat.holderId = this.currentUserId || undefined;
        seat.heldUntil = response.expires_at;
        this.heldSeats.add(seat.id);
      },
      error: (error) => {
        console.error('Lỗi giữ ghế:', error);
        alert('Không thể giữ ghế. Vui lòng thử lại!');
      }
    });
  }

  // Hủy giữ ghế
  releaseSeat(seat: Seat) {
    if (!this.isLoggedIn) {
      alert('Vui lòng đăng nhập!');
      return;
    }

    if (seat.status !== 'held' || seat.holderId !== this.currentUserId) {
      alert('Bạn không thể hủy giữ ghế này!');
      return;
    }

    console.log('Hủy giữ ghế:', seat.id);

    // Gọi API hủy giữ ghế
    this.http.delete(`${this.apiUrl}/auth/remove-seat/${seat.id}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token') || localStorage.getItem('access_token') || localStorage.getItem('auth_token')}`
      },
      withCredentials: true
    })
    .subscribe({
      next: (response: any) => {
        console.log('Hủy giữ ghế thành công:', response);
        // Cập nhật UI ngay lập tức
        seat.status = 'available';
        seat.holderId = undefined;
        seat.heldUntil = undefined;
        this.heldSeats.delete(seat.id);
      },
      error: (error) => {
        console.error('Lỗi hủy giữ ghế:', error);
        alert('Không thể hủy giữ ghế. Vui lòng thử lại!');
      }
    });
  }

  // Xử lý click vào ghế
  onSeatClick(seat: Seat) {
    if (seat.status === 'held' && seat.holderId === this.currentUserId) {
      // Nếu ghế đang được giữ bởi user hiện tại, hủy giữ
      this.releaseSeat(seat);
    } else if (seat.status === 'available') {
      // Nếu ghế còn trống, giữ ghế
      this.selectSeat(seat);
    } else {
      // Ghế đã được giữ bởi người khác hoặc đã đặt
      alert('Ghế này không khả dụng!');
    }
  }

  // Lấy CSS class cho ghế
  getSeatClass(seat: Seat): string {
    let baseClass = 'seat-button p-2 rounded text-center font-bold transition-all duration-200 ';

    if (seat.status === 'available') {
      baseClass += 'bg-white text-black hover:bg-gray-200 ';
    } else if (seat.status === 'held') {
      if (seat.holderId === this.currentUserId) {
        baseClass += 'bg-red-500 text-white hover:bg-red-600 ';
      } else {
        baseClass += 'bg-orange-500 text-white cursor-not-allowed ';
      }
    } else if (seat.status === 'booked') {
      baseClass += 'bg-gray-600 text-white cursor-not-allowed ';
    }

    return baseClass;
  }

  ngOnDestroy() {
    // Nếu dùng .listen trả về subscription thì cần .stopListening
    this.echoService.echo.leave('seat-updates');
  }
}
