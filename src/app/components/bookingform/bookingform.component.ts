import { AfterViewInit, Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormsModule,
  FormBuilder,
  FormGroup,
  Validators,
} from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';

import { PaymentService } from '../../services/payment.service';
import { MoviesService } from '../../services/movies.service';
import { ShowtimesService } from '../../services/showtimes.service';
import { SeatService } from '../../services/seat.service';
import { combineLatest } from 'rxjs';
import { RowService } from '../../services/row.service';
import { RoomsService } from '../../services/rooms.service';
import { Promotion } from '../../models/promotion';
import { PromotionService } from '../../services/promotion.service';
import { AuthService } from '../../services/auth.service';
import { BookingService } from '../../services/booking.service';
import { CanComponentDeactivate } from '../../app.guard';
import { AlertService } from '../../services/alert.service';
import { environment } from '../../../environments/environment';

interface PaymentMethod {
  name: string;
  value: string;
  logo: string;
}
interface Movie {
  title: string;
  posterUrl: string;
  format: string;
}
interface Cinema {
  name: string;
  hall: string;
}
interface Food {
  id: number;
  name: string;
  price: number;
  stock: number;
  image: string;
  quantity: number;
}

@Component({
  selector: 'app-booking-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './bookingform.component.html',
  styleUrls: ['./bookingform.component.css'],
})
export class BookingFormComponent
  implements OnInit, AfterViewInit, OnDestroy, CanComponentDeactivate
{
  bookingForm!: FormGroup;

  paymentMethods: PaymentMethod[] = [
    {
      name: 'MoMo',
      value: 'MOMO',
      logo: 'https://seeklogo.com/images/M/momo-logo-ED8A3A0DF2-seeklogo.com.png',
    },
    {
      name: 'VNPay',
      value: 'VNPAY',
      logo: 'https://vinadesign.vn/uploads/images/2023/05/vnpay-logo-vinadesign-25-12-57-55.jpg',
    },
  ];
  availableVouchers: Promotion[] = [];
  showVouchers = false;
  popupType: 'timeout' | 'navigation' | 'confirmation' | null = null;

  movie: Movie = {
    title: 'QUANTUMANIA',
    posterUrl:
      'https://tse1.mm.bing.net/th/id/OIP.TvJTf3vI3JrSoq0_3GHzvAHaLE?rs=1&pid=ImgDetMain',
    format: '3D Phụ đề',
  };
  cinema: Cinema = { name: 'Film Go Quận 1', hall: 'RAP 2' };
  holdTime = '02:00';
  private timeLeft: number = 120;
  private countdownInterval: any;

  seat = 'B22';
  lstSeat: any[] = [];
  ticketCount = 1;
  ticketType = 'Người Lớn';
  membership = 'Member';
  ticketPrice = 50000;
  totalPrice = 0;
  showTime = '00:01';
  showDate = new Date(2025, 6, 22);
  discount = 0;
  foodItems: any[] = [];
  totalFoodPrice = 0;
  totalSeatPrice = 0;
  ticketId = '';

  isFormDirty = true;
  showConfirmPopup = false;
  popupMessage = '';
  popupAction: (() => void) | null = null;

  private apiUrl = `${environment.apiUrl}/api`

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private http: HttpClient,
    private promotionService: PromotionService,
    private paymentService: PaymentService,
    private movieService: MoviesService,
    private showTimeService: ShowtimesService,
    private seatService: SeatService,
    private rowService: RowService,
    private roomService: RoomsService,
    private authService: AuthService,
    private bookingService: BookingService,
    private alertService: AlertService
  ) {}

  ngOnInit(): void {
    this.bookingForm = this.fb.group({
      voucherCode: [''],
      paymentMethod: ['MOMO', Validators.required],
      language: ['vn', Validators.required],
      bankCode: ['NCB', Validators.required],
      total: [this.totalPrice, [Validators.required, Validators.min(0)]],
      id_promotion: [null, Validators.required],
      id_showtime: [1, Validators.required],
      id_user: [6, Validators.required],
    });

    this.loadBookingFromLocalStorage();
    this.getData();
    // this.loadFoodItems();
    this.startCountdown();
  }

  ngAfterViewInit(): void {
    this.promotionService.getAllPromotions().subscribe({
      next: (res) => {
        this.availableVouchers = res || [];
        console.log('Danh sách voucher:', this.availableVouchers);
      },
      error: (err) => console.error('Lỗi khi lấy voucher', err),
    });
    this.totalPrice = this.ticketPrice * this.ticketCount;
    this.handleDataFromStorage();
  }

  ngOnDestroy(): void {
    clearInterval(this.countdownInterval);
  }

  canDeactivate(): boolean {
    if (this.popupType === 'timeout') {
      return true;
    }

    if (this.isFormDirty) {
      this.confirmNavigationBack(() => this.router.navigate(['/']));
      return false;
    }

    return true;
  }

  goBack(): void {
    this.confirmNavigationBack(() => this.router.navigate(['/']));
  }

  private confirmNavigationBack(callback?: () => void): void {
    this.popupMessage =
      'Bạn có chắc chắn muốn rời khỏi trang này không? Vé của bạn sẽ bị hủy!';
    this.popupType = 'confirmation';
    this.showConfirmPopup = true;
    this.popupAction = () => {
      setTimeout(() => {
        this.removeTicketAndCleanup(() => {
          this.isFormDirty = false;
          if (callback) callback();
          else this.router.navigate(['/']);
        });
      }, 2000);
    };
  }
  handleConfirmPopup(): void {
    if (this.popupAction) {
      this.popupAction(); 
    }
    this.showConfirmPopup = false; 
  }
  
  handleCancelPopup(): void {
    this.showConfirmPopup = false;
  }
  
  private startCountdown(): void {
    this.holdSeat();

    this.countdownInterval = setInterval(() => {
      if (this.timeLeft <= 0) {
        clearInterval(this.countdownInterval);
        this.holdTime = '00:00';
        this.removeTicketAndNotify();
      } else {
        this.timeLeft--;
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;
        this.holdTime = `${this.pad(minutes)}:${this.pad(seconds)}`;
      }
    }, 1000);
  }

  private pad(value: number): string {
    return value < 10 ? '0' + value : value.toString();
  }

  private loadBookingFromLocalStorage(): void {
    const raw = localStorage.getItem('booking');
    if (!raw) return;
    try {
      const b: any = JSON.parse(raw);
      this.bookingForm.patchValue({
        total: b.total,
        id_user: b.id_user,
        id_showtime: b.id_showtime,
        id_promotion: b.id_promotion,
      });
    } catch (e) {
      console.error('Lỗi parse booking từ localStorage', e);
    }
  }

  private removeTicketAndCleanup(callback: () => void): void {
    const token = localStorage.getItem('access_token');
    const headers = token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();

    this.http
      .post(`${this.apiUrl}/auth/remove-ticket`, {}, { headers })
      .subscribe({
        next: (res) => {
          this.lstSeat = [];
          this.seat = 'Chưa chọn ghế';
          localStorage.removeItem('booking_data');
          localStorage.removeItem('booking');

          this.bookingForm.reset({
            voucherCode: '',
            paymentMethod: 'MOMO',
            language: 'vn',
            bankCode: 'NCB',
            total: 0,
            id_promotion: null,
            id_showtime: null,
            id_user: null,
          });

          if (callback) callback();
        },
        error: (err) => {
          console.error('Lỗi cleanup:', err);
          if (callback) callback();
        },
      });
  }

  private saveBookingToLocalStorage(payload: any): void {
    try {
      localStorage.setItem('booking', JSON.stringify(payload));
    } catch (e) {
      console.error('Lỗi lưu booking vào localStorage', e);
    }
  }

  applyVoucher(): void {
    const code = this.bookingForm.get('voucherCode')?.value?.trim();
    if (!code) {
      alert('Vui lòng nhập mã giảm giá.');
      return;
    }

    const token = localStorage.getItem('access_token');
    const headers = token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();

    // promotions
    this.http
      .post<any[]>(
        `${this.apiUrl}/auth/promo`,
        { code: code },
        { headers }
      )
      .subscribe({
        next: (res: any) => {
          // nếu có lỗi
          if (res.error) {
            this.alertService.showError(
              'Lỗi không thể thêm voucher!',
              'Voucher đã hết hạn hoặc không đúng mã!'
            );
          } else {
            // nếu thành công
            let infoSaleOffTicket = res.data;

            this.bookingForm.patchValue({
              id_promotion: infoSaleOffTicket.id_promotion,
            });

            this.discount = infoSaleOffTicket.saleOffPrice || 0;

            this.totalPrice = infoSaleOffTicket.total;

            this.alertService.showSuccess(
              'Thêm mã giảm giá thành công!',
              `Bạn đã giảm được ${infoSaleOffTicket.saleOffPrice}!`
            );
          }
        },
        error: (err) => {
          console.error('Lỗi gọi API voucher:', err);
          this.alertService.showError(
            'Lỗi không thể thêm voucher!',
            'Vui lòng thử lại!'
          );
        },
      });
  }

  getData(): void {
    this.authService.getBill().subscribe((res) => {
      this.totalPrice = res.data?.total || 0;
      this.showDate = res.data?.showtime?.split(' ')[0];
      this.showTime = res.data?.showtime?.split(' ')[1] || '00:00';
      this.seat = res.data?.seats_code.join(', ') || 'Chưa chọn ghế';
      this.discount = res.data?.discount || 0;
      const raw = JSON.parse(localStorage.getItem('booking_data') ?? '{}');
      this.movie = {
        title: res.data?.movie?.name || 'Không rõ',
        posterUrl: res.data?.movie?.image || 'https://via.placeholder.com/150',
        format: res.data?.movie?.format || '',
      };
      this.lstSeat = res.data?._seat || [];
      this.lstSeat.map((seat) => {
        seat.seat_name = seat.seats.map((o: any) => o.name).join(', ');
      });
      this.cinema.name = res.data?.id_room || '';
      this.cinema.hall = '';
      this.ticketId = res.data?.id_ticket || '';
      this.foodItems = res.data?._food.food || [];
      this.foodItems.forEach((food) => {
        this.totalFoodPrice += food.price * food.qty;
      });
      this.totalSeatPrice = res.data?.total_seat;
    });
  }

  updateTotalPrice(): void {
    const foodTotal = this.foodItems.reduce(
      (sum, item) => sum + (item.price || 0),
      0
    );
    this.totalPrice =
      this.ticketPrice * this.ticketCount - this.discount + foodTotal;
    this.bookingForm.patchValue({ total: this.totalPrice });
  }
  toggleVoucherList(): void {
    this.showVouchers = !this.showVouchers;
  }
  selectVoucher(voucher: Promotion): void {
    this.discount = voucher.discount || 0;
    const newTotal = this.ticketPrice * this.ticketCount - this.discount;

    this.totalPrice = newTotal;
    this.bookingForm.patchValue({
      voucherCode: voucher.code,
      id_promotion: voucher.id,
      total: newTotal,
    });
  }

  handleDataFromStorage(): void {
    const raw = JSON.parse(localStorage.getItem('booking_data') ?? '{}');
    const id_showtime = raw['id_showtime'];
    this.totalPrice = raw['total'] || this.ticketPrice * this.ticketCount;
    this.showTimeService._getShowtimeById(Number(id_showtime)).subscribe({
      next: (res) => {
        if (res.error || !res.data) return;
        const showtime = res.data;
        const movie = showtime.id_movie;
        const time = new Date(showtime.datetime);
        this.showTime = time.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });
        this.showDate = time;
        this.movieService.getMovieById(movie).subscribe({
          next: (movieRes) => {
            this.movie = {
              title: movieRes.title,
              posterUrl: movieRes.poster,
              format: '2D',
            };
          },
        });
        this.roomService.getRoomById(showtime.id_room).subscribe({
          next: (roomRes) => {
            if (roomRes && roomRes.data) {
              this.cinema = {
                name: roomRes.data.name,
                hall: 'Phòng chiếu ' + roomRes.data.name,
              };
            }
          },
        });
      },
    });

    const seat_ids: any[] = raw.options?.seats || [];
    this.ticketCount = seat_ids.length;
    const observers = seat_ids.map((seatId) =>
      this.seatService.getSeatById(seatId.id)
    );
    combineLatest(observers).subscribe((seats) => {
      const rowObservers = seats.map((seat) =>
        this.rowService.getRowById(seat.data.id_row)
      );
      combineLatest(rowObservers).subscribe((rows) => {
        const seatDetails = seats.map((res, index) => ({
          seat: res.data,
          row: rows[index].data,
        }));
        const seatInfo = seatDetails
          .map((detail) => `${detail.row.name}${detail.seat.number}`)
          .join(', ');
        this.seat = seatInfo || 'Chưa chọn ghế';
      });
    });
  }

  onSubmit(): void {
    clearInterval(this.countdownInterval);

    const paymentMethod = this.bookingForm.get('paymentMethod')?.value;
    if (!paymentMethod) {
      alert('Vui lòng chọn phương thức thanh toán');
      return;
    }

    this.isFormDirty = false;

    this.paymentService
      .createPaymentVnpayRequest(paymentMethod.toLowerCase())
      .subscribe({
        next: (res) => {
          if (res.error) {
            alert('Thanh toán thất bại: ' + res.message);
          } else {
            window.location.href = res.url;
          }
        },
        error: (err) => {
          alert(err.message || 'Lỗi khi thanh toán. Vui lòng thử lại sau.');
        },
      });
  }

  private holdSeat(): void {
    const token = localStorage.getItem('access_token');
    if (!token) return;

    const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });
    const payload = {
      id_showtime: this.bookingForm.get('id_showtime')?.value,
      seats: this.lstSeat.map((seat) => seat.id),
    };

    this.http
      .post(`${this.apiUrl}/auth/hold-seat`, payload, { headers })
      .subscribe({
        next: (res) => console.log('Đã giữ ghế:', res),
        error: (err) => console.error('Lỗi giữ ghế:', err),
      });
  }

  private removeTicketAndNotify(): void {
    const token = localStorage.getItem('access_token');
    const headers = token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();
  
    this.popupMessage = '⏰ Đã hết thời gian giữ ghế! Vé của bạn đã bị huỷ.';
    this.popupType = 'timeout';
    this.showConfirmPopup = true;
  
    // Sau 3 giây, gọi API huỷ và chuyển trang
    setTimeout(() => {
      this.http
        .post(`${this.apiUrl}/auth/remove-ticket`, {}, { headers })
        .subscribe({
          next: () => {
            this.clearBookingData();
            this.router.navigate(['/']);
          },
          error: (err) => console.error('Lỗi khi huỷ vé do hết giờ:', err),
        });
    }, 3000); 
  }
  
  private clearBookingData(): void {
    this.lstSeat = [];
    this.seat = 'Chưa chọn ghế';
    this.foodItems = [];
    this.discount = 0;
    this.totalFoodPrice = 0;
    this.totalSeatPrice = 0;
    this.ticketCount = 1;

    localStorage.removeItem('booking_data');
    localStorage.removeItem('booking');

    this.bookingForm.reset({
      voucherCode: '',
      paymentMethod: 'MOMO',
      language: 'vn',
      bankCode: 'NCB',
      total: 0,
      id_promotion: null,
      id_showtime: null,
      id_user: null,
    });

    this.isFormDirty = false;
  }
}
