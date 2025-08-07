import {Component,OnInit,AfterViewInit,ElementRef,ViewChild,Renderer2,OnDestroy, AfterViewChecked, HostListener} from '@angular/core';
import {ActivatedRoute,Router,RouterModule,NavigationEnd,} from '@angular/router';
import { MoviesService } from '../../services/movies.service';
import { Movies } from '../../models/movies';
import { CommonModule } from '@angular/common';
import { ActorsService } from '../../services/actors.service';
import { Actor } from '../../models/actors';
import { DirectorsService } from '../../services/directors.service';
import { Director } from '../../models/directors';
import { forkJoin } from 'rxjs';
import { ShowtimesService } from '../../services/showtimes.service';
import { Seat, SeatRow } from '../../models/seats';
import { Food } from '../../models/foods';
import { BookingService } from '../../services/booking.service';
import { filter } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { SeoService } from '../../services/seo.service';

declare var Fancybox: any;
declare var $: any;

@Component({
  selector: 'app-booktickets',
  templateUrl: './booktickets.component.html',
  styleUrls: ['./booktickets.component.css'],
  standalone: true,
  imports: [CommonModule, RouterModule],
})
export class BookticketsComponent implements OnInit, AfterViewInit, AfterViewChecked, OnDestroy {
  // ===== THÔNG TIN PHIM =====
  movie: Movies | null = null;
  loading = true;
  error: string | null = null;

  // ===== THÔNG TIN DIỄN VIÊN & ĐẠO DIỄN =====
  actors: Actor[] = [];
  directors: Director[] = [];

  // ===== THÔNG TIN LỊCH CHIẾU =====
  showtimes: any[] = [];
  selectedDate: string | null = null;
  showtimeTimes: any[] = [];
  loadingTimes = false;

  // ===== THÔNG TIN VÉ =====
  ticketTypes: any[] = [];
  selectedShowtime: any = null;
  loadingTicketTypes = false;

  // ===== THÔNG TIN GHẾ =====
  seatRows: SeatRow[] = [];
  loadingSeats = false;
  selectedSeats: Seat[] = [];

  // ===== THÔNG TIN ĐỒ ĂN & THỨC UỐNG =====
  combos: Food[] = [];
  drinks: Food[] = [];
  loadingFoods = false;
  foodError: string | null = null;

  // ===== THÔNG TIN GIỮ VÉ REALTIME =====
  heldSeats: Set<number> = new Set(); // Ghế đang giữ bởi user hiện tại
  holdTimer: any = null;
  isHoldingSeats = false;
  holdTimeLeft: number = 120;
  holdTimerInterval: any = null;
  isProcessingPayment = false;
  bypassLogin = true;
  seatLoading: Set<number> = new Set(); // Thêm biến loading cho từng ghế
  private hasScrolledToBooking = false;
  private scheduleSliderInitialized = false;
  private lastShowtimesLength = 0;
  isMobile: boolean = window.innerWidth <= 768;
  resizeListener: any;
  isSummarySticky: boolean = false;
  private stickyDebounceTimer: any = null;
  private lastScrollY: number = 0;
  @ViewChild('summaryBar') summaryBar!: ElementRef;

  constructor(
    private route: ActivatedRoute,
    private moviesService: MoviesService,
    private actorsService: ActorsService,
    private directorsService: DirectorsService,
    private showtimesService: ShowtimesService,
    private bookingService: BookingService,
    private router: Router,
    private renderer: Renderer2,
    private seoService: SeoService
  ) {
    // Lắng nghe sự kiện chuyển trang để giải phóng ghế khi vào lại trang đặt vé
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        if (
          event.urlAfterRedirects &&
          event.urlAfterRedirects.includes('/booktickets')
        ) {
          this.bookingService.releaseAllTickets().subscribe({
            next: () => {},
            error: () => {},
          });
        }
      });
  }

  // ===== HANDLE RELEASE SEAT ON RELOAD =====
  handleBeforeUnload = (event: BeforeUnloadEvent) => {
    if (this.heldSeats.size > 0 && this.selectedShowtime) {
      const seatIds = Array.from(this.heldSeats);
      seatIds.forEach((seatId) => {
        const url = `${environment.apiUrl}/api/auth/remove-ticket`;
        const data = JSON.stringify({
          seat_id: seatId,
          showtime_id: this.selectedShowtime.id,
        });
        // Gửi với content-type json
        navigator.sendBeacon(
          url,
          new Blob([data], { type: 'application/json' })
        );
      });
    }
  };

  ngOnInit() {
    // Xóa vé chưa thanh toán khi vào lại trang booktickets
    this.bookingService.releaseAllTickets().subscribe({
      next: () => {},
      error: () => {},
    });
    localStorage.removeItem('booking_data');
    localStorage.removeItem('held_seats');
    localStorage.removeItem('foodQuantities');

    this.route.params.subscribe((params) => {
      const slug = params['slug'];
      if (slug) {
        // Set dynamic SEO for movie booking page
        this.seoService.setMovieSeo(slug);
        this.loading = true;
        // Lấy thông tin phim trực tiếp từ slug
        forkJoin({
          movie: this.moviesService.getMovieBySlug(slug),
          actors: this.actorsService.getAllActors(),
          directors: this.directorsService.getAllDirectors(),
        }).subscribe({
          next: (data) => {
            this.movie = data.movie;
            this.actors = data.actors;
            this.directors = data.directors;
            this.loading = false;
            setTimeout(() => {
              const bg = document.getElementById('movie-background');
              if (bg) {
                bg.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }, 0);
            if (this.movie?.id) {
              this.loadShowtimes();
            }
          },
          error: (error) => {
            this.error = 'Không thể tải thông tin phim';
            this.loading = false;
            console.error('Error loading data:', error);
          },
        });
      }
    });
    this.route.queryParams.subscribe(params => {
      const date = params['date'];
      const showtimeId = params['showtime_id'];
      const movieSlug = params['movie_slug'];
      const movieId = params['movie_id'];

      // Nếu có movie_slug từ query params (từ showschedule), sử dụng nó
      if (movieSlug && !this.movie) {
        this.seoService.setMovieSeo(movieSlug);
        this.loading = true;
        forkJoin({
          movie: this.moviesService.getMovieBySlug(movieSlug),
          actors: this.actorsService.getAllActors(),
          directors: this.directorsService.getAllDirectors(),
        }).subscribe({
          next: (data) => {
            this.movie = data.movie;
            this.actors = data.actors;
            this.directors = data.directors;
            this.loading = false;
            if (this.movie?.id) {
              this.loadShowtimes();
            }
          },
          error: (error) => {
            this.error = 'Không thể tải thông tin phim';
            this.loading = false;
            console.error('Error loading data:', error);
          },
        });
      }

      // Đợi dữ liệu movie và showtimes load xong
      const tryInit = () => {
        if (this.movie && this.showtimes && this.showtimes.length > 0) {
          if (date) {
            this.selectedDate = date;
            this.onDateSelect(date);

            // Đợi showtimeTimes load xong rồi chọn suất chiếu
            const trySelectShowtime = () => {
              if (showtimeId && this.showtimeTimes && this.showtimeTimes.length > 0) {
                const st = this.showtimeTimes.find(s => s.id == showtimeId);
                if (st) {
                  this.onShowtimeSelect(st);
                  if (!this.hasScrolledToBooking) {
                    setTimeout(() => {
                      const element = document.getElementById('booking-options');
                      if (element) {
                        element.scrollIntoView({ behavior: 'smooth' });
                        this.hasScrolledToBooking = true;
                      }
                    }, 200);
                  }
                }
              } else {
                setTimeout(trySelectShowtime, 100);
              }
            };
            setTimeout(trySelectShowtime, 200);
          }
        } else {
          setTimeout(tryInit, 100);
        }
      };
      tryInit();
    });
    // Scroll đến phần chọn vé/ghế nếu có fragment
    this.route.fragment.subscribe(fragment => {
      if (fragment) {
        setTimeout(() => {
          const element = document.getElementById(fragment);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth' });
          }
        }, 500);
      }
    });
    this.initializeFancyBox();
    this.loadFoodsAndDrinks();
    this.resetPaymentState();
    window.addEventListener('beforeunload', this.handleBeforeUnload);
    this.resizeListener = () => {
      this.isMobile = window.innerWidth <= 768;
    };
    window.addEventListener('resize', this.resizeListener);
  }

  ngAfterViewInit() {
    if (this.selectedShowtime) {
      this.isSummarySticky = true;
    }
    setTimeout(() => {
      this.initScheduleSlider();
    }, 200);
    window.addEventListener('resize', this.handleResponsiveSlider.bind(this));
  }

  @HostListener('window:scroll', [])
  onWindowScroll() {
    if (this.isMobile) {
      this.isSummarySticky = false;
      return;
    }

    if (!this.summaryBar) return;

    // Throttle scroll events để tránh quá nhiều tính toán
    const currentScrollY = window.scrollY;
    if (Math.abs(currentScrollY - this.lastScrollY) < 5) {
      return; // Bỏ qua nếu scroll quá ít
    }
    this.lastScrollY = currentScrollY;

    // Debounce scroll events để tránh giật
    if (this.stickyDebounceTimer) {
      clearTimeout(this.stickyDebounceTimer);
    }

    this.stickyDebounceTimer = setTimeout(() => {
      this.updateStickyState();
    }, 16); // ~60fps debounce
  }

  private updateStickyState() {
    if (!this.summaryBar || !this.selectedShowtime) return;

    const summaryEl = this.summaryBar.nativeElement as HTMLElement;
    const summaryHeight = summaryEl.offsetHeight || 0;
    const footerHeight = 120;
    const buffer = 30; // Tăng buffer để tránh nhấp nháy

    // Tính toán vị trí chính xác hơn
    const scrollY = window.scrollY;
    const windowHeight = window.innerHeight;
    const documentHeight = document.documentElement.scrollHeight;

    // Vị trí mà summary bar nên chuyển về static
    const threshold = documentHeight - windowHeight - footerHeight - summaryHeight - buffer;

    // Chỉ thay đổi state khi thực sự cần thiết và có sự khác biệt đáng kể
    const shouldBeSticky = scrollY < threshold;

    if (this.isSummarySticky !== shouldBeSticky) {
      // Thêm một chút delay để tránh flickering
      requestAnimationFrame(() => {
        this.isSummarySticky = shouldBeSticky;

        // Quản lý padding của body
        if (shouldBeSticky) {
          document.body.classList.add('summary-sticky');
        } else {
          document.body.classList.remove('summary-sticky');
        }
      });
    }
  }

  ngAfterViewChecked() {
    // Chỉ re-init khi số lượng showtimes thay đổi và ở mobile
    if (window.innerWidth < 1024 && this.showtimes.length !== this.lastShowtimesLength) {
      setTimeout(() => {
        this.initScheduleSlider();
      }, 0);
      this.lastShowtimesLength = this.showtimes.length;
    }
  }

  private initScheduleSlider() {
    const $slider = $('.schedule-slider');
    console.log('Slick: $slider.length', $slider.length, 'window.innerWidth', window.innerWidth);
    if (window.innerWidth < 1024) {
      // Force unslick trước khi init lại
      if ($slider.length && $slider.hasClass('slick-initialized')) {
        $slider.slick('unslick');
      }

      if ($slider.length) {
        $slider.slick({
          slidesToShow: 3,
          slidesToScroll: 1,
          arrows: false,
          dots: false,
          infinite: false,
          speed: 400,
          swipeToSlide: true,
          responsive: [
            { breakpoint: 768, settings: { slidesToShow: 3 } },
            { breakpoint: 480, settings: { slidesToShow: 2 } }
          ],
        });
        this.scheduleSliderInitialized = true;
        console.log('Slick initialized!');
      }
    }
  }

  private handleResponsiveSlider() {
    const $slider = $('.schedule-slider');
    console.log('handleResponsiveSlider: window.innerWidth', window.innerWidth);

    if (window.innerWidth < 1024) {
      this.initScheduleSlider();
    } else {
      if ($slider.length && $slider.hasClass('slick-initialized')) {
        $slider.slick('unslick');
        this.scheduleSliderInitialized = false;
        console.log('Slick unslicked on desktop');
      }
    }
  }

  // Đảm bảo re-init slider khi showtimes thay đổi
  ngOnChanges() {
    this.handleResponsiveSlider();
  }

  ngOnDestroy() {
    window.removeEventListener('resize', this.resizeListener);
    if (this.stickyDebounceTimer) {
      clearTimeout(this.stickyDebounceTimer);
    }
    // Cleanup body class
    document.body.classList.remove('summary-sticky');
    const $slider = $('.schedule-slider');
    if ($slider.length && $slider.hasClass('slick-initialized')) {
      $slider.slick('unslick');
    }
    this.stopHoldTimer();
    this.resetPaymentState();
    this.releaseAllHeldSeatsOnDestroy();
    window.removeEventListener('beforeunload', this.handleBeforeUnload);
  }

  // ===== LOAD DỮ LIỆU =====
  private loadData() {
    this.route.params.subscribe((params) => {
      const id = +params['id'];
      if (id) {
        this.loading = true;
        forkJoin({
          movie: this.moviesService.getMovieById(id),
          actors: this.actorsService.getAllActors(),
          directors: this.directorsService.getAllDirectors(),
        }).subscribe({
          next: (data) => {
            this.movie = data.movie;
            this.actors = data.actors;
            this.directors = data.directors;
            this.loading = false;

            setTimeout(() => {
              const bg = document.getElementById('movie-background');
              if (bg) {
                bg.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }, 0);

            if (this.movie?.id) {
              this.loadShowtimes();
            }
          },
          error: (error) => {
            this.error = 'Không thể tải thông tin phim';
            this.loading = false;
            console.error('Error loading data:', error);
          },
        });
      }
    });
  }

  private loadShowtimes() {
    if (!this.movie?.id) {
      console.error('❌ Movie ID không tồn tại');
      return;
    }

    this.showtimesService.getShowtimesByMovieId(this.movie.id).subscribe({
      next: (res) => {
        this.showtimes = res.data || [];
        console.log('[DEBUG] Showtimes loaded:', this.showtimes);
        if (this.showtimes.length > 0 && !this.selectedDate) {
          console.log('[DEBUG] Auto-selecting first date:', this.showtimes[0].date.date);
          this.onDateSelect(this.showtimes[0].date.date);
        }
      },
      error: (err) => {
        this.showtimes = [];
        console.error('Error loading showtimes:', err);
      },
    });
  }

  retryLoad() {
    this.error = null;
    this.loadData();
  }

  // ===== THÔNG TIN PHIM =====
  getDirectorName(directorId: number): string {
    if (!directorId || !this.directors.length) return '';
    const director = this.directors.find((d) => d.id === directorId);
    return director ? director.name : '';
  }

  getActorNamesFromMovie(): string {
    if (!this.movie || !this.movie.actors || !this.movie.actors.length)
      return '';
    return this.movie.actors.map((actor) => actor.name).join(', ');
  }

  // ===== FANCYBOX =====
  private initializeFancyBox(): void {
    if (typeof Fancybox === 'undefined') {
      console.warn('FancyBox not loaded');
      return;
    }

    try {
      Fancybox.destroy();
    } catch (e) {}

    try {
      Fancybox.bind('[data-fancybox]', {
        Video: { autoplay: true, ratio: 16 / 9 },
        width: '90%',
        height: '80%',
        maxWidth: 1200,
        maxHeight: 675,
        showClass: 'fancybox-fadeIn',
        hideClass: 'fancybox-fadeOut',
        Thumbs: false,
        Toolbar: { display: ['zoom', 'slideshow', 'fullscreen', 'close'] },
        dragToClose: false,
        keyboard: { Escape: 'close', Delete: 'close', Backspace: 'close' },
      });
      console.log('✅ FancyBox initialized successfully');
    } catch (e) {
      console.error('❌ Error initializing FancyBox:', e);
    }
  }

  getEmbedUrl(url: string): string {
    if (!url || url.trim() === '') return '';

    if (url.includes('youtube.com/watch?v=')) {
      const videoId = url.split('v=')[1]?.split('&')[0];
      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}?autoplay=1&modestbranding=1&rel=0&showinfo=0`;
      }
    } else if (url.includes('youtu.be/')) {
      const videoId = url.split('youtu.be/')[1]?.split('?')[0];
      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}?autoplay=1&modestbranding=1&rel=0&showinfo=0`;
      }
    } else if (url.includes('youtube.com/embed/')) {
      const hasParams = url.includes('?');
      const separator = hasParams ? '&' : '?';
      return url + separator + 'autoplay=1&modestbranding=1&rel=0&showinfo=0';
    }

    if (url.includes('vimeo.com')) {
      const videoId = url.split('vimeo.com/')[1]?.split('?')[0];
      if (videoId) {
        return `https://player.vimeo.com/video/${videoId}?autoplay=1`;
      }
    }

    return url;
  }

  hasTrailer(movie: Movies | null): boolean {
    if (!movie) return false;
    const trailer = movie.trailer;
    return !!(
      trailer &&
      trailer.trim() !== '' &&
      trailer !== 'null' &&
      trailer !== 'undefined'
    );
  }

  onTrailerClick(event: Event): void {
    event.preventDefault();

    if (!this.movie || !this.hasTrailer(this.movie)) {
      alert('Trailer không khả dụng cho phim này');
      return;
    }

    const trailerUrl = this.movie.trailer;
    const embedUrl = this.getEmbedUrl(trailerUrl);

    console.log('🎬 Opening trailer:', {
      movie: this.movie.name,
      originalUrl: trailerUrl,
      embedUrl: embedUrl,
    });

    if (typeof Fancybox !== 'undefined') {
      try {
        Fancybox.show([
          {
            src: embedUrl,
            type: 'iframe',
            caption: `Trailer: ${this.movie.name}`,
          },
        ]);
      } catch (error) {
        console.error('Error opening FancyBox:', error);
        window.open(trailerUrl, '_blank');
      }
    } else {
      console.warn('FancyBox not available, opening in new tab');
      window.open(trailerUrl, '_blank');
    }
  }

  // ===== LỊCH CHIẾU =====
  onDateSelect(date: string): void {
    console.log('[DEBUG] Selecting date:', date);
    this.selectedDate = date;
    this.loadingTimes = true;
    this.showtimeTimes = [];

    // Reset các thông tin vé, ghế, bắp nước khi đổi ngày
    this.selectedShowtime = null;
    this.ticketTypes = [];
    this.seatRows = [];
    this.selectedSeats = [];

    if (!this.movie?.id) {
      console.error('❌ Movie ID không tồn tại');
      this.loadingTimes = false;
      return;
    }

    // Lấy tất cả suất chiếu của phim này và lọc theo ngày
    this.showtimesService.getAllShowtimes().subscribe({
      next: (response) => {
        // Lọc ra các suất chiếu của phim này và ngày được chọn
        const allShowtimes = response || [];
        this.showtimeTimes = allShowtimes.filter((showtime: any) => {
          const showtimeDate = new Date(showtime.datetime).toISOString().split('T')[0];
          return showtimeDate === date && showtime.id_movie === this.movie?.id;
        });
        this.loadingTimes = false;
      },
      error: (error) => {
        console.error('Error loading showtimes:', error);
        this.loadingTimes = false;
      },
    });
  }

  formatTime(datetime: string): string {
    const date = new Date(datetime);
    return date.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  getSelectedDateInfo(): { day_in_week: string; day_month: string } | null {
    if (!this.selectedDate || !this.showtimes.length) return null;
    const selectedShowtime = this.showtimes.find(
      (s) => s.date.date === this.selectedDate
    );
    return selectedShowtime ? selectedShowtime.date : null;
  }

  // Method để lấy tên phòng chiếu một cách chính xác
  getRoomName(): string {
    if (!this.selectedShowtime) return '---';

    // Kiểm tra các trường hợp khác nhau
    if (typeof this.selectedShowtime.room === 'string') {
      return this.selectedShowtime.room;
    }

    if (this.selectedShowtime.room && typeof this.selectedShowtime.room === 'object') {
      // Nếu room là object, lấy tên từ object
      return this.selectedShowtime.room.name || this.selectedShowtime.room.room_name || '---';
    }

    if (this.selectedShowtime.room_name) {
      return this.selectedShowtime.room_name;
    }

    if (this.selectedShowtime.id_room) {
      return `Phòng ${this.selectedShowtime.id_room}`;
    }

    return '---';
  }

  // ===== CHỌN SUẤT CHIẾU =====
  onShowtimeSelect(showtime: any): void {
    // Đảm bảo so sánh chính xác bằng cách chuyển đổi về number
    const currentId = this.selectedShowtime?.id;
    const newId = showtime.id;

    if (currentId == newId) return; // Sử dụng == thay vì === để tránh vấn đề type

    console.log('[DEBUG] Chọn suất chiếu:', showtime);
    console.log('[DEBUG] ID cũ:', currentId, 'ID mới:', newId);

    this.selectedShowtime = showtime;
    this.loadingTicketTypes = true;
    this.loadingSeats = true;
    this.ticketTypes = [];
    this.seatRows = [];
    this.selectedSeats = [];

    // Hủy giữ vé cũ
    this.releaseAllHeldSeats(false);

    const roomId = showtime.id_room;
    const showtimeId = showtime.id;

    // Load ticket types
    this.showtimesService.getTicketTypesByShowtimeId(showtimeId).subscribe({
      next: (response) => {
        console.log('[DEBUG] API loại vé trả về:', response);
        this.ticketTypes = response.data.map((ticket) => ({
          ...ticket,
          quantity: 0,
          canIncrease: true,
        }));
        console.log('[DEBUG] ticketTypes sau khi map:', this.ticketTypes);
        this.loadingTicketTypes = false;
      },
      error: (error) => {
        console.error('Error loading ticket types:', error);
        this.loadingTicketTypes = false;
        this.ticketTypes = [];
      },
    });

    // Load seats
    this.showtimesService.getSeatsByRoomId(roomId, showtimeId).subscribe({
      next: (response) => {
        this.seatRows = (response.data || []).map((row) => ({
          ...row,
          seats: (row.seats || []).map((seat) => {
            // Nếu ghế đang giữ mà không phải do user hiện tại giữ thì vẫn hiển thị là "Còn trống"
            const booked = (seat.is_booked || '').toLowerCase();
            if (
              (booked === 'đang giữ' ||
                booked === 'danggiu' ||
                booked === 'held') &&
              !this.heldSeats.has(seat.id)
            ) {
              return { ...seat, is_booked: 'Còn trống' };
            }
            return {
              ...seat,
              is_booked: seat.is_booked
                ? seat.is_booked.charAt(0).toUpperCase() +
                  seat.is_booked.slice(1)
                : seat.is_booked,
            };
          }),
        }));
        this.loadingSeats = false;
      },
      error: (error) => {
        console.error('Error loading seats:', error);
        this.loadingSeats = false;
        this.seatRows = [];
      },
    });
  }

  // ===== USER INFO =====
  getCurrentUserId(): number | null {
    const userInfo = localStorage.getItem('user_info');
    const userInfoAlt = localStorage.getItem('userInfo');
    const sessionUserInfo = sessionStorage.getItem('user_info');

    if (userInfo) {
      try {
        const user = JSON.parse(userInfo);
        return user.id || null;
      } catch (e) {
        console.error('❌ Lỗi parse user_info:', e);
      }
    }

    if (userInfoAlt) {
      try {
        const user = JSON.parse(userInfoAlt);
        return user.id || null;
      } catch (e) {
        console.error('❌ Lỗi parse userInfo:', e);
      }
    }

    if (sessionUserInfo) {
      try {
        const user = JSON.parse(sessionUserInfo);
        return user.id || null;
      } catch (e) {
        console.error('❌ Lỗi parse sessionStorage user_info:', e);
      }
    }

    return null;
  }

  isLoggedIn(): boolean {
    const userId = this.getCurrentUserId();
    const token = localStorage.getItem('token');
    const accessToken = localStorage.getItem('access_token');
    const authToken = localStorage.getItem('auth_token');
    const sessionToken = sessionStorage.getItem('token');

    const hasAnyToken = !!(token || accessToken || authToken || sessionToken);
    return !!userId && hasAnyToken;
  }

  // ===== GIỮ/HỦY GHẾ LOCAL CHO USER HIỆN TẠI =====
  private holdSeats(seatIds: number[]): void {
    if (!this.selectedShowtime || seatIds.length === 0) return;

    const seatId = seatIds[0];
    let ticketTypeId = 0;
    const found = this.selectedSeats.find((s) => s.id === seatId);
    if (found && found.ticketId) {
      ticketTypeId = found.ticketId;
    } else {
      const seat = this.seatRows
        .flatMap((r) => r.seats)
        .find((s) => s.id === seatId);
      if (seat) {
        const availableTickets = this.getAvailableTicketsForSeat(seat);
        if (availableTickets.length > 0) {
          ticketTypeId = availableTickets[0].id;
        }
      }
    }

    this.isHoldingSeats = true;

    // Gọi API giữ ghế, nhưng chỉ cập nhật local cho user hiện tại
    this.bookingService
      .holdSeat(seatId, this.selectedShowtime.id, ticketTypeId)
      .subscribe({
        next: (response) => {
          console.log('✅ Giữ ghế thành công:', response);
          this.isHoldingSeats = false;
          this.heldSeats.add(seatId);

          if (!this.holdTimer) {
            this.startHoldTimer();
          }
        },
        error: (error) => {
          console.error('❌ Lỗi giữ ghế:', error);
          this.isHoldingSeats = false;
          this.selectedSeats = this.selectedSeats.filter(
            (s) => s.id !== seatId
          );
          this.heldSeats.delete(seatId);
          this.showSmallNotification('Không thể giữ ghế. Vui lòng thử lại.');
        },
      });
  }

  private startHoldTimer(): void {
    this.stopHoldTimer();
    this.holdTimeLeft = 120;
    this.holdTimer = setTimeout(() => {
      console.log('⏰ Hết thời gian giữ vé, reset hoàn toàn');

      // Hủy giữ ghế qua API
      const seatIds = Array.from(this.heldSeats);
      if (seatIds.length > 0 && this.selectedShowtime) {
        seatIds.forEach((seatId) => {
          this.bookingService
            .releaseSeat(seatId, this.selectedShowtime.id)
            .subscribe({
              next: () => console.log(`✅ Đã hủy giữ ghế ${seatId}`),
              error: (err) =>
                console.error(`❌ Lỗi hủy giữ ghế ${seatId}:`, err),
            });
        });
      }

      // Reset hoàn toàn
      this.resetAllSelections();
      this.showFancyboxPopup('Hết thời gian giữ vé. Vui lòng chọn lại.');

      // Cuộn trang lên đầu
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 2 * 60 * 1000);

    this.holdTimerInterval = setInterval(() => {
      this.holdTimeLeft--;
      if (this.holdTimeLeft <= 0) {
        this.stopHoldTimer();
      }
    }, 1000);
  }

  private stopHoldTimer(): void {
    if (this.holdTimer) {
      clearTimeout(this.holdTimer);
      this.holdTimer = null;
    }
    if (this.holdTimerInterval) {
      clearInterval(this.holdTimerInterval);
      this.holdTimerInterval = null;
    }
    this.holdTimeLeft = 120;
  }

  // ===== HỦY GIỮ GHẾ LOCAL =====
  private releaseAllHeldSeats(resetAll: boolean = false): void {
    if (this.heldSeats.size === 0 || !this.selectedShowtime) {
      if (resetAll) this.resetAllSelections();
      return;
    }

    const seatIds = Array.from(this.heldSeats);
    seatIds.forEach((seatId) => {
      this.bookingService
        .releaseSeat(seatId, this.selectedShowtime.id)
        .subscribe({
          next: () => {},
          error: () => {},
        });
    });

    this.heldSeats.clear();
    this.stopHoldTimer();

    if (resetAll) {
      this.resetAllSelections();
      if (this.selectedShowtime) this.reloadSeats();
    }
  }

  private releaseAllHeldSeatsOnDestroy(): void {
    const currentUserId = this.getCurrentUserId();
    if (!currentUserId) return;

    console.log(
      '🔄 Hủy giữ tất cả ghế khi destroy component cho user:',
      currentUserId
    );

    if (this.heldSeats.size > 0 && this.selectedShowtime) {
      const seatIds = Array.from(this.heldSeats);
      seatIds.forEach((seatId) => {
        this.bookingService
          .releaseSeat(seatId, this.selectedShowtime.id)
          .subscribe({
            next: () => console.log(`✅ Đã hủy giữ ghế ${seatId}`),
            error: () => console.log(`❌ Lỗi hủy giữ ghế ${seatId}`),
          });
      });
    }

    this.heldSeats.clear();
    this.selectedSeats = [];
  }

  // ===== CHỌN GHẾ =====
  onSeatSelect(seat: Seat): void {
    if (this.seatLoading.has(seat.id)) return; // Đang loading thì không cho thao tác tiếp

    // Đánh dấu ghế đang loading
    this.seatLoading.add(seat.id);

    if (seat.is_booked === 'Đã đặt') {
      this.seatLoading.delete(seat.id);
      return;
    }

    // Hủy giữ ghế
    if (this.heldSeats.has(seat.id)) {
      this.bookingService.removeSeatById(seat.id).subscribe({
        next: () => {
          this.heldSeats.delete(seat.id);
          this.updateSeatStatus(seat.id, 'available');
          this.selectedSeats = this.selectedSeats.filter(
            (s) => s.id !== seat.id
          );
          if (this.heldSeats.size === 0) this.stopHoldTimer();
          this.seatLoading.delete(seat.id);
        },
        error: () => {
          this.heldSeats.delete(seat.id);
          this.updateSeatStatus(seat.id, 'available');
          this.selectedSeats = this.selectedSeats.filter(
            (s) => s.id !== seat.id
          );
          if (this.heldSeats.size === 0) this.stopHoldTimer();
          this.seatLoading.delete(seat.id);
        },
      });
      return;
    }

    // Giữ ghế (chỉ local cho user hiện tại)
    if (seat.is_booked === 'Còn trống') {
      // Tìm tất cả loại vé phù hợp với loại ghế này và còn số lượng
      const availableTickets = this.ticketTypes.filter(
        (t) =>
          t.seat_type.trim().toLowerCase() === seat.type.trim().toLowerCase() &&
          t.quantity >
            this.selectedSeats.filter((s) => s.ticketId === t.id).length
      );
      // Nếu không còn vé nào phù hợp thì báo lỗi
      if (availableTickets.length === 0) {
        this.showFancyboxPopup('Bạn đã mua đủ số ghế loại này');
        this.seatLoading.delete(seat.id);
        return;
      }
      // Ưu tiên loại vé nào còn số lượng và người dùng đã tăng số lượng
      const ticketType = availableTickets[0];
      this.bookingService
        .holdSeat(seat.id, this.selectedShowtime.id, ticketType.id)
        .subscribe({
          next: () => {
            this.heldSeats.add(seat.id);
            this.updateSeatStatus(seat.id, 'held');
            this.selectedSeats = [
              ...this.selectedSeats,
              {
                ...seat,
                ticketId: ticketType.id,
                selectedBy: ticketType.target_group,
              },
            ];
            if (!this.holdTimer) this.startHoldTimer();
            this.seatLoading.delete(seat.id);
          },
          error: () => {
            // Nếu giữ ghế thất bại (do backend báo ghế đang bị giữ), chỉ cập nhật lại là 'Còn trống', KHÔNG hiển thị thông báo nào
            this.updateSeatStatus(seat.id, 'available');
            this.seatLoading.delete(seat.id);
          },
        });
    } else {
      this.seatLoading.delete(seat.id);
    }
  }

  isSeatSelected(seat: Seat): boolean {
    return this.selectedSeats.some((s) => s.id === seat.id);
  }

  // Hàm chuẩn hóa loại ghế (bỏ dấu, về chữ thường)
  private normalizeSeatType(str: string): string {
    return str
      .normalize('NFD')
      .replace(/[0-\u036f]/g, '')
      .toLowerCase();
  }

  canSelectSeat(seat: Seat): boolean {
    if (this.isProcessingPayment) return false;
    if (seat.is_booked === 'Đã đặt') return false;
    if (this.isSeatSelected(seat)) return false;

    // So sánh trực tiếp loại vé và loại ghế (dùng toLowerCase/trim để phòng trường hợp dữ liệu không đồng nhất)
    const ticketType = this.ticketTypes.find(
      (t) =>
        t.seat_type.trim().toLowerCase() === seat.type.trim().toLowerCase() &&
        t.quantity >
          this.selectedSeats.filter((s) => s.ticketId === t.id).length
    );
    if (!ticketType) return false;

    return true;
  }

  getSeatClass(seat: Seat): string {
    const baseClass =
      'font-bold rounded-md h-10 transition-colors duration-200 ';

    if (seat.is_booked === 'Đã đặt') {
      return baseClass + 'bg-gray-600 text-gray-400 cursor-not-allowed';
    }
    if (seat.is_booked === 'Đang giữ' && !this.heldSeats.has(seat.id)) {
      return baseClass + 'bg-[#ff0033] text-white cursor-not-allowed';
    }
    if (seat.is_booked === 'Đang giữ' && this.heldSeats.has(seat.id)) {
      return baseClass + 'bg-[#ff0033] text-white';
    }
    if (this.isProcessingPayment && this.isSeatSelected(seat)) {
      return baseClass + 'bg-gray-600 text-gray-400 cursor-not-allowed';
    }
    if (seat.type === 'đôi') {
      return (
        baseClass +
        'bg-white text-[#ff0033] border-2 border-[#ff0033] hover:bg-[#ff0033]'
      );
    } else {
      return (
        baseClass +
        'bg-white text-[#ff0033] hover:bg-[#ff0033]'
      );
    }
  }

  private getAvailableTicketsForSeat(seat: Seat): any[] {
    return this.ticketTypes.filter((t) => {
      const hasQuantity = t.quantity > 0;
      const matchingSeatType = t.seat_type === seat.type;
      const validTicketType = [
        'Người lớn',
        'HSSV',
        'Người cao tuổi',
        'Hssv & Người cao tuổi',
      ].includes(t.target_group);
      return hasQuantity && matchingSeatType && validTicketType;
    });
  }

  // ===== VÉ =====
  increaseTicketQuantity(ticket: any) {
    if (this.isProcessingPayment) return;
    const currentTotal = this.totalTicketQuantity;
    if (currentTotal >= 8) {
      this.showSmallNotification('Bạn chỉ được đặt tối đa 8 vé');
      return;
    }
    if (!ticket.quantity) ticket.quantity = 0;
    ticket.quantity++;
  }

  decreaseTicketQuantity(ticket: any) {
    if (this.isProcessingPayment) return;
    if (!ticket.quantity || ticket.quantity <= 0) return;

    const selectedSeatsOfThisTicket = this.selectedSeats.filter(
      (s) => s.type === ticket.seat_type && s.selectedBy === ticket.target_group
    ).length;

    if (selectedSeatsOfThisTicket > ticket.quantity - 1) {
      const seatsToRemove = selectedSeatsOfThisTicket - (ticket.quantity - 1);
      this.showSmallNotification(
        `Bạn cần bỏ chọn ${seatsToRemove} ghế của vé ${ticket.target_group} trước khi giảm số lượng vé`
      );
      return;
    }
    ticket.quantity--;
  }

  get totalTicketQuantity(): number {
    return this.ticketTypes
      .filter((t) =>
        [
          'Người lớn',
          'HSSV',
          'Người cao tuổi',
          'Hssv & Người cao tuổi',
        ].includes(t.target_group)
      )
      .reduce((sum, t) => sum + (t.quantity || 0), 0);
  }

  // ===== ĐỒ ĂN =====
  private loadFoodsAndDrinks() {
    this.loadingFoods = true;
    this.foodError = null;

    this.showtimesService.getFoodsAndDrinks().subscribe({
      next: (response) => {
        console.log('Foods API response:', response.data.combo);
        if (!response.error) {
          this.combos = response.data.combo.map((item) => ({
            ...item,
            quantity: 0,
          }));
          console.log('combos-after: ', this.combos);

          this.drinks = response.data.drinks.map((item) => ({
            ...item,
            quantity: 0,
          }));
        } else {
          this.foodError = response.message;
        }
        this.loadingFoods = false; // THÊM DÒNG NÀY
      },
      error: (error) => {
        console.error('Error loading foods and drinks:', error);
        this.foodError = 'Không thể tải danh sách đồ ăn và thức uống';
        this.loadingFoods = false;
      },
    });
  }

  increaseFoodQuantity(item: Food) {
    if (this.isProcessingPayment) return;
    if (!item.quantity) item.quantity = 0;
    item.quantity++;
  }

  decreaseFoodQuantity(item: Food) {
    if (this.isProcessingPayment) return;
    if (!item.quantity || item.quantity <= 0) return;
    item.quantity--;
  }

  // ===== TÍNH TOÁN =====
  get totalTicketPrice(): number {
    if (!this.ticketTypes || this.ticketTypes.length === 0) return 0;
    return this.ticketTypes.reduce((total, ticket) => {
      const quantity = ticket.quantity || 0;
      return total + ticket.price * quantity;
    }, 0);
  }

  get totalFoodPrice(): number {
    let total = 0;
    if (this.combos && this.combos.length > 0) {
      total += this.combos.reduce((sum, combo) => {
        const quantity = combo.quantity || 0;
        return sum + combo.price * quantity;
      }, 0);
    }
    if (this.drinks && this.drinks.length > 0) {
      total += this.drinks.reduce((sum, drink) => {
        const quantity = drink.quantity || 0;
        return sum + drink.price * quantity;
      }, 0);
    }
    return total;
  }

  get totalPrice(): number {
    return this.totalTicketPrice + this.totalFoodPrice;
  }

  get formattedHoldTime(): string {
    const minutes = Math.floor(this.holdTimeLeft / 60);
    const seconds = this.holdTimeLeft % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds
      .toString()
      .padStart(2, '0')}`;
  }

  // ===== UTILITY =====
  getLeftEmptyCols(row: SeatRow): any[] {
    if (!this.isDoubleRow(row)) return [];
    const totalCols = 12;
    const usedCols = row.seats.length * 2;
    const left = Math.floor((totalCols - usedCols) / 2);
    return Array(left);
  }

  getRightEmptyCols(row: SeatRow): any[] {
    if (!this.isDoubleRow(row)) return [];
    const totalCols = 12;
    const usedCols = row.seats.length * 2;
    const left = Math.floor((totalCols - usedCols) / 2);
    const right = totalCols - usedCols - left;
    return Array(right);
  }

  isDoubleRow(row: SeatRow): boolean {
    return row.seats.every((seat) => seat.type === 'đôi');
  }

  bypassLoginCheck(): boolean {
    return this.bypassLogin;
  }

  toggleBypassLogin(): void {
    this.bypassLogin = !this.bypassLogin;
  }

  showFancyboxPopup(message: string) {
    if (typeof Fancybox !== 'undefined' && Fancybox) {
      Fancybox.close();
      Fancybox.show(
        [
          {
            src: `<div style='padding: 32px 48px; font-size: 1.3rem; color: #ff0033; text-align: center; background: #fff; border-radius: 8px; box-shadow: 0 4px 15px rgba(0,0,0,0.2);'>
              <div style='margin-bottom: 15px; font-weight: bold; font-size: 1.1rem;'>
                📢 Thông báo
              </div>
              <div style='line-height: 1.5;'>
                ${message}
              </div>
            </div>`,
            type: 'html',
          },
        ],
        {
          mainClass: 'custom-fancybox-popup',
          dragToClose: false,
          closeButton: 'top',
          autoFocus: false,
          trapFocus: false,
          hideScrollbar: false,
          animated: true,
          showClass: 'fancybox-fadeIn',
          hideClass: 'fancybox-fadeOut',
          placeFocusBack: false,
          click: false,
          closeExisting: true,
          backdrop: 'rgba(0,0,0,0.6)',
          width: 'auto',
          height: 'auto',
          maxWidth: 450,
        }
      );
    } else {
      alert(message);
    }
  }

  private showSmallNotification(message: string): void {
    // Tạo thông báo nhỏ không cuộn trang
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #ff6b6b;
      color: white;
      padding: 12px 20px;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      z-index: 9999;
      font-size: 14px;
      max-width: 300px;
      word-wrap: break-word;
      animation: slideIn 0.3s ease-out;
    `;

    // Thêm CSS animation
    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
    `;
    document.head.appendChild(style);

    notification.textContent = message;
    document.body.appendChild(notification);

    // Tự động xóa sau 5 giây
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 5000);
  }

  // ===== ĐẶT VÉ =====
  async onBookTickets(): Promise<void> {
    if (!this.bypassLoginCheck() && !this.isLoggedIn()) {
      this.showFancyboxPopup('Vui lòng đăng nhập để đặt vé');
      return;
    }
    if (this.totalTicketQuantity === 0 || this.selectedSeats.length === 0) {
      this.showFancyboxPopup('Vui lòng chọn vé và ghế trước khi đặt vé');
      return;
    }
    if (this.isHoldingSeats) {
      this.showFancyboxPopup('Vui lòng chờ hệ thống giữ vé hoàn tất');
      return;
    }

    const unheldSeats = this.selectedSeats.filter(
      (seat) => !this.heldSeats.has(seat.id)
    );
    if (unheldSeats.length > 0) {
      this.showFancyboxPopup('Một số ghế chưa được giữ. Vui lòng thử lại.');
      return;
    }

    // Lấy mảng vé đã chọn
    const showtime_ticket_type = this.ticketTypes
      .filter((t) => t.quantity > 0)
      .map((t) => ({
        price: t.price,
        id_showtime: this.selectedShowtime.id,
        id_ticket_type: t.id,
      }));

    // Lấy mảng food đã chọn
    const selectedFoods = [
      ...this.combos
        .filter((item) => (item.quantity ?? 0) > 0)
        .map((item) => ({
          id: item.id,
          id_type: item.id_type,
          quantity: item.quantity ?? 0,
        })),
      ...this.drinks
        .filter((item) => (item.quantity ?? 0) > 0)
        .map((item) => ({
          id: item.id,
          id_type: item.id_type,
          quantity: item.quantity ?? 0,
        })),
    ];

    // Lấy mảng ghế đã chọn
    const bookingSeats = this.selectedSeats.map((seat) => ({
      id: seat.id,
      _id_type: seat.ticketId || 0,
    }));

    this.isProcessingPayment = true;
    this.stopHoldTimer();

    try {
      // Chuyển observable sang promise để await
      await new Promise<void>((resolve, reject) => {
        this.bookingService.saveFoodSelection(selectedFoods).subscribe({
          next: (res) => {
            console.log('API saveFoodSelection response:', res); // Log để debug
            if (res.error) {
              this.isProcessingPayment = false;
              this.reloadSeats(); // Reload lại trạng thái ghế mới nhất
              this.selectedSeats = []; // Clear ghế đã chọn
              this.showFancyboxPopup(res.message);
              reject(res.message);
            } else {
              resolve();
              this.router.navigate(['/bookingform']); // Sau khi lưu thành công mới chuyển trang
            }
          },
          error: (err) => {
            let msg = 'Có lỗi khi lưu. Vui lòng thử lại!';
            if (err?.error?.message) {
              msg = err.error.message;
            } else if (err?.message) {
              msg = err.message;
            } else if (typeof err === 'string') {
              msg = err;
            }
            this.showFancyboxPopup(msg);
            this.isProcessingPayment = false;
            this.reloadSeats(); // Reload lại trạng thái ghế mới nhất
            this.selectedSeats = []; // Clear ghế đã chọn
            reject(err);
          },
        });
      });
    } catch (err) {
      setTimeout(() => {
        window.location.reload();
      }, 3000); // chờ 3s mới reload
    }
  }

  onReturnFromPayment(): void {
    this.resetPaymentState();
  }

  // ===== RESET & RELOAD =====
  private resetAllSelections(): void {
    this.selectedSeats = [];
    this.ticketTypes = [];
    this.combos = [];
    this.drinks = [];
    this.selectedShowtime = null;
    this.selectedDate = null;
    this.showtimeTimes = [];
    this.heldSeats.clear();
    this.seatRows = [];
    this.loadingSeats = false;
    this.loadingTicketTypes = false;
    this.isProcessingPayment = false;
    this.holdTimeLeft = 120;
    this.bookingService.clearBookingData();
  }

  private reloadSeats(): void {
    if (this.selectedShowtime) {
      this.loadingSeats = true;
      this.showtimesService
        .getSeatsByRoomId(
          this.selectedShowtime.id_room,
          this.selectedShowtime.id
        )
        .subscribe({
          next: (response) => {
            this.seatRows = (response.data || []).map((row) => ({
              ...row,
              seats: (row.seats || []).map((seat) => {
                // Nếu ghế đang giữ mà không phải do user hiện tại giữ thì vẫn hiển thị là "Còn trống"
                const booked = (seat.is_booked || '').toLowerCase();
                if (
                  (booked === 'đang giữ' ||
                    booked === 'danggiu' ||
                    booked === 'held') &&
                  !this.heldSeats.has(seat.id)
                ) {
                  return { ...seat, is_booked: 'Còn trống' };
                }
                return {
                  ...seat,
                  is_booked: seat.is_booked
                    ? seat.is_booked.charAt(0).toUpperCase() +
                      seat.is_booked.slice(1)
                    : seat.is_booked,
                };
              }),
            }));
            this.loadingSeats = false;
          },
          error: () => {
            this.seatRows = [];
            this.loadingSeats = false;
          },
        });
    }
  }

  private resetPaymentState(): void {
    this.isProcessingPayment = false;
  }

  // ===== CẬP NHẬT TRẠNG THÁI GHẾ LOCAL =====
  private updateSeatStatus(seatId: number, status: string): void {
    for (const row of this.seatRows) {
      for (const seat of row.seats) {
        if (seat.id === seatId) {
          switch (status) {
            case 'available':
              seat.is_booked = 'Còn trống';
              break;
            case 'held':
              seat.is_booked = 'Đang giữ'; // Chỉ user hiện tại thấy
              break;
            case 'booked':
              seat.is_booked = 'Đã đặt';
              break;
          }
          console.log('Cập nhật trạng thái ghế', seatId, '->', seat.is_booked);
          break;
        }
      }
    }
  }

  get seatsDisplayString(): string {
    return (this.selectedSeats || [])
      .map(seat => (seat.row && seat.number ? seat.row + seat.number : seat.id))
      .join(', ');
  }
}
