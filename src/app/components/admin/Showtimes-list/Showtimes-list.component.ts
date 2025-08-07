import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject, ViewChild, NgZone, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { ShowtimesService } from '../../../services/showtimes.service';
import { Showtime, CalendarEvent } from '../../../models/showtimes';
import { HttpErrorResponse, HttpClient } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AlertService } from '../../../services/alert.service';
import { AlertContainerComponent } from '../../shared/alert-container/alert-container.component';

// Import FullCalendar module và các plugin
import { FullCalendarModule, FullCalendarComponent } from '@fullcalendar/angular';
import { Calendar } from '@fullcalendar/core';
import interactionPlugin from '@fullcalendar/interaction';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import viLocale from '@fullcalendar/core/locales/vi';
import { SpinnerComponent } from '../../shared/spinner/spinner.component';
import type { Movie } from '../../../models/showtimes';
import { AdminLoadingScreenComponent } from '../../../components/shared/spinner/admin-loading-screen.component';
import { environment } from '../../../../environments/environment';

interface ApiResponse<T> {
  error: boolean;
  message?: string;
  data?: T;
  errors?: {
    [key: string]: string[];
  };
}

// Interface cho giá vé theo loại vé
interface ShowtimeTicketType {
  id?: number;
  price: number;
  id_showtime: number;
  id_ticket_type: number | string; // Cho phép cả number và string
}

interface TicketInput {
  ticketTypeId: number;
  price: number;
}

@Component({
  selector: 'app-Showtimes-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    ReactiveFormsModule,
    FullCalendarModule,
    SpinnerComponent,
    AlertContainerComponent,
    AdminLoadingScreenComponent
  ],
  templateUrl: './Showtimes-list.component.html',
  styleUrls: ['./Showtimes-list.component.css'],
  styles: [`
    .calendar-loading {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 1000;
    }
  `]
})
export class ShowtimesListComponent implements OnInit, OnDestroy {
  // Cấu hình FullCalendar
  calendarOptions: any = {
    plugins: [interactionPlugin, dayGridPlugin, timeGridPlugin],
    initialView: 'timeGridWeek',
    weekends: true,
    editable: true,
    selectable: true,
    selectMirror: true,
    dayMaxEvents: true,
    events: [], // Sẽ được cập nhật động
    eventClick: this.handleEventClick.bind(this),
    select: this.handleDateSelect.bind(this),
    eventDrop: this.handleEventDrop.bind(this),
    eventResize: this.handleEventResize.bind(this),
    eventDragStart: this.handleEventDragStart.bind(this),
    eventDragStop: this.handleEventDragStop.bind(this),
    locale: viLocale,
    slotMinTime: '06:00:00',
    slotMaxTime: '24:00:00',
    allDaySlot: false,
    nowIndicator: true,
    height: 'auto',
    contentHeight: 500,
    aspectRatio: 1.5,
    expandRows: true,
    stickyHeaderDates: true,
    handleWindowResize: true,
    displayEventTime: true,
    displayEventEnd: true,
    themeSystem: 'standard',
    slotEventOverlap: false,
    slotDuration: '00:30:00',
    slotHeight: 25,
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,timeGridWeek,timeGridDay'
    },
    buttonText: {
      today: 'Hôm nay',
      month: 'Tháng',
      week: 'Tuần',
      day: 'Ngày'
    },
    eventTimeFormat: {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    },
    views: {
      timeGridWeek: {
        dayHeaderFormat: {
          weekday: 'short',
          day: 'numeric',
          month: 'numeric',
          omitCommas: true
        }
      }
    },
    eventDidMount: (info: any) => {
      // Tùy chỉnh hiển thị sự kiện
      const showtime = info.event.extendedProps.showtime;
      if (showtime?.is_special === 'đặc biệt') {
        info.el.style.backgroundColor = 'rgba(255, 187, 51, 0.85)';
        info.el.style.borderColor = 'rgba(255, 187, 51, 0.85)';
      } else {
        info.el.style.backgroundColor = '#5390F5';
        info.el.style.borderColor = '#5390F5';
      }
      info.el.style.color = '#ffffff';
    },
    eventContent: (arg: any) => {
      const showtime = arg.event.extendedProps.showtime;
      const movieTitle = showtime.movie?.title || showtime.movie?.name || 'Chưa có tên phim';
      const roomName = showtime.room?.name || `Phòng ${showtime.id_room}`;
      const startTime = new Date(arg.event.start).toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit'
      });
      // Sử dụng time_end từ showtime nếu có, ngược lại sử dụng event.end
      const endTime = new Date(arg.event.end).toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit'
      });
      // Hiển thị thời lượng phim nếu có
      const duration = showtime.movie?.duration ? `(${showtime.movie.duration.substring(0, 5)})` : '';
      return {
        html: `
          <div class="fc-content">
            <div class="fc-time" style="font-weight: bold; font-size: 0.9em;">${startTime} - ${endTime} ${duration}</div>
            <div class="fc-title" style="font-weight: bold;">${movieTitle}</div>
            <div class="fc-room" style="font-size: 0.9em;">${roomName}</div>
          </div>
        `
      };
    }
  };

  calendarEvents: CalendarEvent[] = [];
  showtimes: Showtime[] = [];
  isLoading = false;
  hasError = false;


  // Popup thêm mới Showtime
  showAddPopup = false;
  newShowtimeData: Partial<Showtime> = {
    datetime: '',
    is_special: 'thường',
    id_movie: 0,
    id_room: 1
  };
  isAdding = false;
  selectedMovie: Movie | null = null;

  // Popup edit Showtime
  showEditPopup = false;
  isEditing = false;
  editingShowtime: Showtime | null = null;
  editShowtimeData: Partial<Showtime> = {};
  selectedEditMovie: Movie | null = null;

  // Toast notification states
  addSuccess: string | null = null;
  editSuccess: string | null = null;
  error: string | null = null;

  // Selected showtime for detail view
  selectedShowtime: Showtime | null = null;

  // Services
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private showtimesService = inject(ShowtimesService);
  private alertService = inject(AlertService);
  private http = inject(HttpClient);
  private showtimesCache: Showtime[] = [];

  // Tham chiếu đến Calendar API
  @ViewChild('calendar') calendarComponent!: FullCalendarComponent;
  calendarApi: Calendar | null = null;

  // Thêm NgZone
  private ngZone = inject(NgZone);

  // Thêm properties mới
  movies: Movie[] = [];
  rooms: any[] = [];
  private apiUrl = `${environment.apiUrl}/api`;

  // Thêm các biến cho popup xác nhận di chuyển
  showMoveConfirmPopup = false;
  isMoving = false;
  showtimeToMove: any = null;
  newMoveDateTime: Date | null = null;
  dragInfo: any = null;

  // Thêm biến để theo dõi trạng thái cập nhật
  isCalendarRefreshing = false;

  // Thêm thuộc tính cho quản lý giá vé
  ticketTypes: any[] = [];
  showtime_ticket_types: ShowtimeTicketType[] = [];
  newTicketPrice: number = 0;
  newTicketTypeId: number = 0;

  // Thêm properties mới cho input giá vé
  ticketInputs: TicketInput[] = [{ ticketTypeId: 0, price: 0 }];

  // Thêm biến phân trang
  currentPage = 1;
  totalPages = 1;
  totalItems = 0;
  itemsPerPage = 8;
  paginationLinks: any[] = [];
  isLoadingPagination = false;

  constructor() {
    // Di chuyển loadMoviesAndRooms() vào ngOnInit để control được thứ tự
  }

  ngOnInit() {
    // Load movies/rooms trước, sau đó mới load showtimes
    this.initializeData();
    // Gọi API phân trang cho bảng CRUD
    this.loadShowtimesList(1);
  }

  ngOnDestroy() {
    // Cleanup if needed
  }

  // Hàm khởi tạo dữ liệu
  private async initializeData() {
    try {
      this.isLoading = true;
      this.hasError = false;

      // FALLBACK: Set timeout tối đa 10 giây cho toàn bộ quá trình
      const globalTimeout = setTimeout(() => {
        console.log('🚨 Global timeout - Force stop loading');
        this.isLoading = false;
        this.hasError = false; // Không set error, cứ hiển thị UI
        this.cdr.detectChanges();
      }, 10000);

      // 1. Load movies và rooms trước
      await this.loadMoviesAndRoomsAsync();

      // 2. Load ticket types song song
      this.loadTicketTypes();

      // 3. Load dữ liệu cho calendar (quan trọng)
      // Dù có phân trang, vẫn cần tải tất cả dữ liệu cho calendar
      await this.loadShowtimes();

      // Clear timeout nếu hoàn thành thành công
      clearTimeout(globalTimeout);

    } catch (error) {
      console.error('Lỗi khởi tạo dữ liệu:', error);

      this.isLoading = false;
      this.hasError = false; // Force false để hiển thị UI

      // Hiển thị thông báo nhưng vẫn cho sử dụng trang
      this.alertService.showError('CẢNH BÁO',
        'Có lỗi khi tải dữ liệu, nhưng bạn vẫn có thể sử dụng trang này');

      this.cdr.detectChanges();
    }
  }

  private loadShowtimes(forceReload: boolean = false): Promise<void> {
    console.log('🔄 Bắt đầu loadShowtimes, forceReload:', forceReload);
    console.log('📊 Movies available:', this.movies.length);
    console.log('🏠 Rooms available:', this.rooms.length);

    // Chỉ set loading nếu chưa được set bởi initializeData
    if (!this.isLoading) {
      this.isLoading = true;
    }
    this.hasError = false;

    return new Promise<void>((resolve, reject) => {
      // Add timeout để tránh loading mãi mãi
      const timeoutId = setTimeout(() => {
        console.log('⏰ TIMEOUT: loadShowtimes bị timeout sau 15 giây');
        this.isLoading = false;
        this.hasError = true;
        this.cdr.detectChanges();
        reject(new Error('API timeout - Có thể backend server không hoạt động'));
      }, 15000); // 15 second timeout

      console.log('🚀 Bắt đầu gọi showtimesService.getAllShowtimesSorted...');
      this.showtimesService.getAllShowtimesSorted(forceReload).subscribe({
        next: (response: ApiResponse<Showtime[]>) => {
          console.log('✅ Nhận được response từ getAllShowtimesSorted:', response);
          clearTimeout(timeoutId);
          this.ngZone.run(() => {
            if (!response.error && response.data) {
              console.log(`📋 Xử lý ${response.data.length} showtimes`);
              this.showtimes = response.data;
              this.showtimesCache = [...response.data];

              // Chuyển đổi suất chiếu thành sự kiện calendar (chỉ lấy từ showtime.movie.title và showtime.room.name)
              const events = response.data.map(showtime => {
                const start = new Date(showtime.datetime);
                // Sử dụng time_end từ API nếu có, nếu không thì tính toán dựa trên thời lượng phim
                const end = showtime.time_end
                  ? new Date(showtime.time_end)
                  : new Date(start.getTime() + (showtime.movie?.duration
                    ? this.convertDurationToMilliseconds(showtime.movie.duration)
                    : 2 * 60 * 60 * 1000)); // Fallback 2 giờ
                const movieTitle = showtime.movie?.title || showtime.movie?.name || 'Chưa có tên phim';
                const roomName = showtime.room?.name || `Phòng ${showtime.id_room}`;
                console.log(`🎬 Event: ${movieTitle} - ${roomName} @ ${start.toISOString()} to ${end.toISOString()}`);
                return {
                  id: String(showtime.id),
                  title: `${movieTitle} - ${roomName}`,
                  start: start.toISOString(),
                  end: end.toISOString(),
                  extendedProps: {
                    showtime: showtime
                  }
                };
              });

              console.log(`📅 Tạo được ${events.length} calendar events`);

              // Cập nhật calendar options với events mới
              this.calendarOptions = {
                ...this.calendarOptions,
                events: events
              };

              // Nếu calendar đã được khởi tạo, cập nhật events
              if (this.calendarApi) {
                console.log('🗓️ Cập nhật calendar với events mới');
                this.calendarApi.removeAllEvents();
                this.calendarApi.addEventSource(events);
                this.calendarApi.render(); // Force render lại calendar
              } else {
                console.log('⚠️ CalendarApi chưa sẵn sàng');
              }

              this.isLoading = false;
              this.hasError = false;
              this.cdr.detectChanges();
              console.log('✅ loadShowtimes hoàn thành thành công');
              resolve();
            } else {
              console.log('❌ Response có lỗi hoặc không có data:', response);
              this.isLoading = false;
              this.hasError = true;
              this.cdr.detectChanges();
              reject(new Error(response.message || 'Lỗi không xác định từ API'));
            }
          });
        },
        error: (error) => {
          console.log('💥 Lỗi trong getAllShowtimesSorted:', error);
          clearTimeout(timeoutId);
          this.ngZone.run(() => {
            this.hasError = true;
            this.isLoading = false;
            this.cdr.detectChanges();

            // Log chi tiết lỗi để debug
            console.error('Chi tiết lỗi API:', {
              message: error.message,
              status: error.status,
              statusText: error.statusText,
              url: error.url
            });

            // Tạo error message cụ thể hơn
            let errorMessage = 'Có lỗi xảy ra khi tải dữ liệu suất chiếu';
            if (error.status === 0) {
              errorMessage = 'Không thể kết nối đến server. Vui lòng kiểm tra backend server có đang chạy không.';
            } else if (error.status === 404) {
              errorMessage = 'API endpoint không tồn tại';
            } else if (error.status >= 500) {
              errorMessage = 'Lỗi server nội bộ';
            }

            reject(new Error(errorMessage));
          });
        }
      });
    });
  }

  retry() {
    // Thử khởi tạo lại dữ liệu thay vì reload toàn bộ trang
    this.initializeData();
  }

  // Thêm hàm để kiểm tra trạng thái calendar
  private checkCalendarState() {
    if (this.calendarApi) {
      const events = this.calendarApi.getEvents();
      const view = this.calendarApi.view;
    }
  }

  // Được gọi khi calendar đã sẵn sàng
  handleCalendarReady(calendar: Calendar) {
    this.calendarApi = calendar;

    // Đảm bảo calendar được cấu hình đúng
    if (this.calendarApi) {
      // Thiết lập các tùy chọn
      this.calendarApi.setOption('eventDisplay', 'block');
      this.calendarApi.setOption('displayEventTime', true);
      this.calendarApi.setOption('displayEventEnd', true);

      // Đi đến ngày hiện tại
      this.calendarApi.today();

      // Đảm bảo calendar được render lại
      this.calendarApi.render();
    }

    // Kiểm tra trạng thái calendar sau khi load dữ liệu
    setTimeout(() => {
      this.checkCalendarState();
    }, 2000);
  }

  // Xử lý sự kiện khi click vào một event trên calendar
  handleEventClick(info: any) {
    const showtime = info.event.extendedProps.showtime;
    this.openEditPopup(showtime);
  }

  // Xử lý sự kiện khi chọn một khoảng thời gian trên calendar
  handleDateSelect(info: any) {
    const startDatetime = new Date(info.startStr);

    // Kiểm tra nếu thời gian đã qua
    if (this.isDateInPast(startDatetime)) {
      this.error = 'Không thể đặt suất chiếu vào thời gian đã qua!';
      return;
    }

    // Reset form thêm mới và cập nhật thời gian dựa trên vùng được chọn
    this.resetNewShowtimeData();
    this.newShowtimeData.datetime = this.formatDatetimeForInput(startDatetime);
    this.newShowtimeData.id_room = 1; // Mặc định phòng 1

    // Mở popup thêm mới
    this.showAddPopup = true;
  }

  // Xử lý sự kiện khi kéo thả event trên calendar
  handleEventDrop(info: any) {
    const showtime = this.showtimes.find(s => s.id === parseInt(info.event.id));
    if (!showtime) return;

    if (this.isDateInPast(info.event.start)) {
      info.revert();
      this.alertService.showError('THÔNG BÁO', 'Không thể di chuyển suất chiếu vào thời gian đã qua');
      return;
    }

    // Cập nhật trực tiếp không cần xác nhận
    this.isMoving = true;
    const formattedDatetime = this.formatDatetimeForAPI(info.event.start);

    this.showtimesService.updateShowtime(showtime.id, {
      ...showtime,
      datetime: formattedDatetime
    }).subscribe({
      next: (response: any) => {
        if (!response.error) {
          this.alertService.showSuccess('THÔNG BÁO', 'Di chuyển suất chiếu thành công!');

          // THAY ĐỔI: Reload toàn bộ trang thay vì chỉ làm mới dữ liệu
          setTimeout(() => {
            window.location.reload();
          }, 1000);

          this.isMoving = false;
        } else {
          info.revert();
          this.alertService.showError('THÔNG BÁO', response.message || 'Có lỗi xảy ra khi di chuyển suất chiếu');
          this.isMoving = false;
        }
      },
      error: (error) => {
        info.revert();
        this.alertService.showError('THÔNG BÁO', 'Có lỗi xảy ra khi di chuyển suất chiếu');
        this.isMoving = false;
      }
    });
  }

  // Xử lý sự kiện khi thay đổi kích thước event trên calendar
  handleEventResize(info: any) {
    // Hiện tại chưa thực hiện chức năng điều chỉnh thời gian kết thúc
    // vì thời lượng phim và thời gian kết thúc được tính theo API
    info.revert(); // Không cho phép resize
    this.alertService.showError('THÔNG BÁO', 'Không thể điều chỉnh thời lượng suất chiếu vì nó phụ thuộc vào thời lượng phim');
  }

  // Cập nhật thời gian cho suất chiếu
  updateShowtimeDateTime(showtime: Showtime, newDatetime: Date) {
    // Đảm bảo có id_room
    const roomId = showtime.id_room || (showtime.room ? showtime.room.id : 0);

    // Kiểm tra nếu id_room không tồn tại hoặc bằng 0
    if (!roomId || roomId === 0) {
      this.error = 'Không thể cập nhật suất chiếu: Thiếu thông tin phòng chiếu!';
      if (this.calendarApi) {
        this.calendarApi.refetchEvents();
      }
      return;
    }

    const updatedShowtime: Partial<Showtime> = {
      datetime: this.formatDatetimeForAPI(newDatetime),
      is_special: showtime.is_special,
      id_movie: showtime.id_movie,
      id_room: roomId
    };

    this.showtimesService.updateShowtime(showtime.id, updatedShowtime).subscribe({
      next: (response) => {
        if (!response.error) {
          this.editSuccess = `Cập nhật thời gian suất chiếu thành công!`;

          // THAY ĐỔI: Reload toàn bộ trang
          setTimeout(() => {
            window.location.reload();
          }, 1000);
        } else {
          if (this.calendarApi) {
            this.calendarApi.refetchEvents();
          }
          this.error = response.message || 'Có lỗi xảy ra khi cập nhật thời gian!';
          this.cdr.detectChanges();
        }
      },
      error: (error: HttpErrorResponse) => {
        console.error('Lỗi khi cập nhật thời gian suất chiếu:', error);

        if (this.calendarApi) {
          this.calendarApi.refetchEvents();
        }

        let errorMessage = 'Có lỗi xảy ra khi cập nhật thời gian!';
        if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (error.message) {
          errorMessage = error.message;
        }

        this.error = errorMessage;
        this.cdr.detectChanges();
      }
    });
  }

  // Định dạng ngày giờ cho hiển thị
  formatDateTime(datetime: string): string {
    if (!datetime) return '';
    const date = new Date(datetime);
    return date.toLocaleString('vi-VN');
  }

  // Định dạng ngày giờ cho input datetime-local
  formatDatetimeForInput(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  // Định dạng ngày giờ cho API
  formatDatetimeForAPI(date: Date): string {
    return this.showtimesService.formatDatetimeForAPI(date);
  }

  // Kiểm tra nếu thời gian đã qua
  isDateInPast(date: Date): boolean {
    const now = new Date();
    return date < now;
  }

  // Hiển thị popup thêm mới
  openAddPopup() {
    this.showAddPopup = true;
    this.resetNewShowtimeData();

    // Đặt thời gian mặc định là 1 giờ sau thời điểm hiện tại
    const defaultDate = new Date();
    defaultDate.setHours(defaultDate.getHours() + 1);
    this.newShowtimeData.datetime = this.formatDatetimeForInput(defaultDate);
    this.newShowtimeData.id_room = 1; // Mặc định phòng 1

    // Đặt phim mặc định nếu có
    if (this.movies.length > 0) {
      this.newShowtimeData.id_movie = this.movies[0].id;
      this.onMovieSelect(); // Gọi để hiển thị thông tin phim
    }
  }

  // Đóng popup thêm mới
  closeAddPopup() {
    this.showAddPopup = false;
    this.resetNewShowtimeData();
  }

  // Reset form thêm mới
  resetNewShowtimeData() {
    this.newShowtimeData = {
      datetime: '',
      is_special: 'thường',
      id_movie: 0,
      id_room: 1 // Mặc định phòng 1
    };
    this.selectedMovie = null;
  }

  // Hiển thị popup chỉnh sửa
  openEditPopup(showtime: Showtime) {
    // Đảm bảo movies đã load xong
    console.log('🟡 Movies when openEditPopup:', this.movies);
    if (!this.movies || this.movies.length === 0) {
      this.alertService.showError('LỖI', 'Danh sách phim chưa sẵn sàng, vui lòng thử lại!');
      return;
    }
    // Lưu trữ thông tin suất chiếu hiện tại
    this.editingShowtime = { ...showtime };

    // Chuyển định dạng datetime để tương thích với input datetime-local
    const datetime = new Date(showtime.datetime);

    this.editShowtimeData = {
      datetime: this.formatDatetimeForInput(datetime),
      is_special: showtime.is_special,
      id_movie: Number(showtime.id_movie),
      id_room: showtime.id_room || (showtime.room ? showtime.room.id : 0)
    };

    // Tìm thông tin phim để hiển thị
    if (showtime.id_movie) {
      const selectedId = Number(showtime.id_movie);
      this.selectedEditMovie = this.movies.find(movie => Number(movie.id) === selectedId) || null;
    }

    // Reset mảng giá vé
    this.showtime_ticket_types = [];

    // Lấy thông tin mới nhất của suất chiếu từ API
    const showtimeId = this.editingShowtime.id;

    this.http.get<ApiResponse<any>>(`${this.apiUrl}/showtimes/${showtimeId}`).subscribe({
      next: (response) => {
        if (!response.error && response.data) {
          const showtimeData = response.data;

          // Xử lý dữ liệu showtime_ticket_types
          if (showtimeData.showtime_ticket_types && Array.isArray(showtimeData.showtime_ticket_types)) {
            this.showtime_ticket_types = showtimeData.showtime_ticket_types.map((item: any) => ({
              id: item.id,
              price: Number(item.price),
              id_showtime: showtimeId,
              id_ticket_type: item.id_ticket_type
            }));
          }

          // Hiển thị popup
          this.showEditPopup = true;
          this.cdr.detectChanges();
        }
      },
      error: (error) => {
        console.error('Lỗi khi tải thông tin suất chiếu:', error);
        this.alertService.showError('LỖI', 'Có lỗi xảy ra khi tải thông tin suất chiếu');
        this.showEditPopup = true;
        this.cdr.detectChanges();
      }
    });
  }

  // Đóng popup chỉnh sửa
  closeEditPopup() {
    this.showEditPopup = false;
    this.editingShowtime = null;
    this.editShowtimeData = {};
    this.selectedEditMovie = null;
    this.showtime_ticket_types = [];
  }

  // Load danh sách loại vé
  loadTicketTypes() {
    this.http.get<any>(`${this.apiUrl}/ticket-types`).subscribe({
      next: (response) => {
        if (Array.isArray(response)) {
          this.ticketTypes = response;
        } else if (response.data && Array.isArray(response.data)) {
          this.ticketTypes = response.data;
        } else {
          console.error('Dữ liệu API không đúng định dạng:', response);
          this.ticketTypes = [];
        }
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Lỗi khi tải danh sách loại vé:', error);
        this.ticketTypes = [];
        this.cdr.detectChanges();
      }
    });
  }

  // Thêm một loại vé mới cho suất chiếu
  addTicketType() {
    if (!this.editingShowtime || !this.newTicketTypeId || this.newTicketPrice <= 0) {
      this.alertService.showError('LỖI', 'Vui lòng chọn loại vé và nhập giá vé hợp lệ');
      return;
    }

    // Kiểm tra trùng lặp loại vé
    const isDuplicate = this.showtime_ticket_types.some(
      ticket => String(ticket.id_ticket_type) === String(this.newTicketTypeId)
    );

    if (isDuplicate) {
      this.alertService.showError('LỖI', 'Loại vé này đã được thêm');
      return;
    }

    const data = {
      price: this.newTicketPrice,
      id_showtime: this.editingShowtime.id,
      id_ticket_type: this.newTicketTypeId
    };

    this.http.post<ApiResponse<any>>(`${this.apiUrl}/showtime-ticket-types`, data).subscribe({
      next: (response) => {
        if (!response.error) {
          // Sau khi thêm thành công, load lại dữ liệu từ API
          if (this.editingShowtime?.id) {
            this.loadShowtimeTicketTypes(this.editingShowtime.id);
          }

          // Reset form và focus vào dropdown để nhập tiếp
          this.newTicketPrice = 0;
          this.newTicketTypeId = 0;

          this.alertService.showSuccess('THÀNH CÔNG', 'Đã thêm giá vé thành công');
        } else {
          // Xử lý thông báo lỗi chi tiết
          let errorMessage = response.message || 'Có lỗi xảy ra khi thêm giá vé';

          // Nếu có errors object, hiển thị thông báo lỗi chi tiết
          if (response.errors) {
            const errors = response.errors;
            if (errors['price'] && errors['price'].length > 0) {
              errorMessage = errors['price'][0];
            }
          }

          this.alertService.showError('LỖI', errorMessage);
        }
      },
      error: (error) => {
        console.error('Lỗi khi thêm giá vé:', error);

        // Xử lý thông báo lỗi từ response error
        let errorMessage = 'Có lỗi xảy ra khi thêm giá vé';

        if (error.error) {
          if (error.error.errors && error.error.errors['price']) {
            errorMessage = error.error.errors['price'][0];
          } else if (error.error.message) {
            errorMessage = error.error.message;
          }
        }

        this.alertService.showError('LỖI', errorMessage);
      }
    });
  }

  // Lấy tên loại vé từ id
  getTicketTypeName(id: string | number): string {
    const ticketType = this.ticketTypes.find(t => t.id === Number(id));
    if (!ticketType) return 'Không xác định';
    return `${ticketType.target_group} - Ghế ${ticketType.seat_types?.seat_name || ''}`.trim();
  }

  // Load danh sách giá vé theo loại vé của một suất chiếu
  loadShowtimeTicketTypes(showtimeId: number) {
    this.http.get<ApiResponse<any>>(`${this.apiUrl}/showtimes/${showtimeId}`).subscribe({
      next: (response) => {
        if (!response.error && response.data) {
          const showtimeData = response.data;

          // Xử lý dữ liệu showtime_ticket_types
          if (showtimeData.showtime_ticket_types && Array.isArray(showtimeData.showtime_ticket_types)) {
            this.showtime_ticket_types = showtimeData.showtime_ticket_types.map((item: any) => ({
              id: item.id,
              price: Number(item.price),
              id_showtime: showtimeId,
              id_ticket_type: item.id_ticket_type
            }));
          }

          this.cdr.detectChanges();
        }
      },
      error: (error) => {
        console.error('Lỗi khi tải giá vé của suất chiếu:', error);
        this.showtime_ticket_types = [];
        this.cdr.detectChanges();
      }
    });
  }

  // Xác nhận thêm suất chiếu mới
  confirmAdd() {
    if (!this.validateShowtimeData(this.newShowtimeData)) {
      return;
    }

    // Chuyển định dạng datetime từ input datetime-local sang định dạng cho API
    const datetime = new Date(this.newShowtimeData.datetime as string);
    const formattedDatetime = this.formatDatetimeForAPI(datetime);

    const showtimeToAdd = {
      ...this.newShowtimeData,
      datetime: formattedDatetime
    };

    this.isAdding = true;
    this.clearMessages();

    this.showtimesService.createShowtime(showtimeToAdd).subscribe({
      next: (response: ApiResponse<Showtime>) => {
        this.ngZone.run(() => {
          if (!response.error) {
            // Đóng popup và hiển thị thông báo thành công
            this.showAddPopup = false;
            this.resetNewShowtimeData();
            this.alertService.showSuccess('THÊM THÀNH CÔNG!', 'Thêm suất chiếu mới thành công!');

            // THAY ĐỔI: Reload toàn bộ trang thay vì chỉ làm mới dữ liệu
            setTimeout(() => {
              window.location.reload();
            }, 1000);

            this.isAdding = false;
          } else {
            this.alertService.showError('CÓ LỖI XẢY RA!', response.message || 'Có lỗi xảy ra khi thêm suất chiếu!');
            this.isAdding = false;
            this.cdr.detectChanges();
          }
        });
      },
      error: (error: HttpErrorResponse) => {
        console.error('Lỗi khi thêm suất chiếu:', error);
        this.ngZone.run(() => {
          this.isAdding = false;
          let errorMessage = 'Có lỗi xảy ra khi thêm suất chiếu!';

          if (error.error?.message) {
            errorMessage = error.error.message;
          } else if (error.message) {
            errorMessage = error.message;
          }

          this.alertService.showError('CÓ LỖI XẢY RA!', errorMessage);
          this.cdr.detectChanges();
        });
      }
    });
  }

  // Kiểm tra dữ liệu hợp lệ
  validateShowtimeData(data: Partial<Showtime>): boolean {
    if (!data.datetime) {
      this.alertService.showError('CÓ LỖI XẢY RA!', 'Vui lòng nhập ngày giờ chiếu!');
      return false;
    }

    // Kiểm tra nếu thời gian đã qua
    const selectedDate = new Date(data.datetime);
    if (this.isDateInPast(selectedDate)) {
      this.alertService.showError('CÓ LỖI XẢY RA!', 'Không thể đặt suất chiếu vào thời gian đã qua!');
      return false;
    }

    if (!data.id_movie || data.id_movie <= 0) {
      this.alertService.showError('CÓ LỖI XẢY RA!', 'Vui lòng chọn phim!');
      return false;
    }

    if (!data.id_room || data.id_room <= 0) {
      this.alertService.showError('CÓ LỖI XẢY RA!', 'Vui lòng chọn phòng chiếu!');
      return false;
    }

    return true;
  }


  // Xóa tất cả thông báo
  clearMessages(): void {
    this.error = null;
    this.addSuccess = null;
    this.editSuccess = null;
  }

  // Tạo version async của loadMoviesAndRooms để control được flow
  private loadMoviesAndRoomsAsync(): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      let moviesLoaded = false;
      let roomsLoaded = false;
      let hasError = false;

      const checkCompletion = () => {
        if (moviesLoaded && roomsLoaded && !hasError) {
          resolve();
        }
      };

      const handleError = (error: any, source: string) => {
        if (!hasError) {
          hasError = true;
          console.error(`Lỗi khi tải ${source}:`, error);
          reject(error);
        }
      };

      // Load danh sách phim - Sửa để handle paginated response
      this.http.get<any>(`${this.apiUrl}/movies`).subscribe({
        next: (response) => {
          this.ngZone.run(() => {
            try {
              // Handle paginated response từ Laravel
              if (response && !response.error && response.data) {
                if (Array.isArray(response.data.data)) {
                  // Laravel pagination: response.data.data
                  this.movies = response.data.data;
                } else if (Array.isArray(response.data)) {
                  // Direct array: response.data
                  this.movies = response.data;
                } else {
                  // Fallback
                  this.movies = [];
                }
              } else {
                this.movies = [];
              }

              console.log(`✅ Loaded ${this.movies.length} movies:`, this.movies);
              moviesLoaded = true;
              checkCompletion();
            } catch (error) {
              handleError(error, 'parse movies data');
            }
          });
        },
        error: (error) => handleError(error, 'danh sách phim')
      });

      // Load danh sách phòng
      this.showtimesService.getRooms().subscribe({
        next: (response: ApiResponse<any>) => {
          this.ngZone.run(() => {
            if (!response.error && response.data) {
              this.rooms = response.data;
            }
            console.log(`✅ Loaded ${this.rooms.length} rooms:`, this.rooms);
            roomsLoaded = true;
            checkCompletion();
          });
        },
        error: (error) => handleError(error, 'danh sách phòng')
      });

      // Timeout fallback
      setTimeout(() => {
        if (!moviesLoaded || !roomsLoaded) {
          handleError(new Error('Timeout loading movies/rooms'), 'timeout');
        }
      }, 10000); // 10 second timeout
    });
  }

  // Thêm hàm chuyển đổi thời lượng dạng HH:MM:SS sang milliseconds
  convertDurationToMilliseconds(duration: string): number {
    if (!duration) return 2 * 60 * 60 * 1000; // Mặc định 2 giờ nếu không có thời lượng

    const parts = duration.split(':');
    const hours = parseInt(parts[0], 10) || 0;
    const minutes = parseInt(parts[1], 10) || 0;
    const seconds = parts.length > 2 ? (parseInt(parts[2], 10) || 0) : 0;

    return ((hours * 60 + minutes) * 60 + seconds) * 1000;
  }

  // Cập nhật hàm convertShowtimeToEvent để sử dụng time_end
  private convertShowtimeToEvent(showtime: Showtime): CalendarEvent {
    const start = new Date(showtime.datetime);
    // Sử dụng time_end từ API nếu có
    const end = showtime.time_end
      ? new Date(showtime.time_end)
      : new Date(start.getTime() + (showtime.movie?.duration
        ? this.convertDurationToMilliseconds(showtime.movie.duration)
        : 2 * 60 * 60 * 1000)); // Fallback 2 giờ

    // Lấy trực tiếp từ showtime.movie và showtime.room
    const movieTitle = showtime.movie?.title || showtime.movie?.name || 'Chưa có tên phim';
    const roomName = showtime.room?.name || `Phòng ${showtime.id_room}`;
    const isSpecial = showtime.is_special === 'đặc biệt';
    return {
      id: showtime.id.toString(),
      title: `${movieTitle} - ${roomName}`,
      start: start,
      end: end,
      backgroundColor: isSpecial ? 'rgba(255, 187, 51, 0.85)' : 'rgba(255, 99, 132, 0.85)',
      borderColor: isSpecial ? 'rgba(255, 187, 51, 0.85)' : 'rgba(255, 99, 132, 0.85)',
      textColor: '#ffffff',
      extendedProps: {
        showtime: showtime
      }
    };
  }

  // Xử lý khi chọn phim trong dropdown thêm mới
  onMovieSelect(): void {
    if (this.newShowtimeData.id_movie) {
      const selectedId = Number(this.newShowtimeData.id_movie);
      this.selectedMovie = this.movies.find(movie => movie.id === selectedId) || null;
    } else {
      this.selectedMovie = null;
    }
  }

  // Xử lý khi chọn phim trong dropdown chỉnh sửa
  onEditMovieSelect(): void {
    if (this.editShowtimeData.id_movie) {
      const selectedId = Number(this.editShowtimeData.id_movie);
      this.selectedEditMovie = this.movies.find(movie => Number(movie.id) === selectedId) || null;
    } else {
      this.selectedEditMovie = null;
    }
  }

  // Xác nhận di chuyển suất chiếu
  confirmMove() {
    if (!this.showtimeToMove || !this.newMoveDateTime) {
      return;
    }

    this.isMoving = true;

    // Định dạng datetime cho API
    const formattedDatetime = this.formatDatetimeForAPI(this.newMoveDateTime);

    const showtimeToUpdate = {
      id_movie: this.showtimeToMove.id_movie,
      id_room: this.showtimeToMove.id_room,
      is_special: this.showtimeToMove.is_special,
      datetime: formattedDatetime
    };

    // Tắt popup ngay để tránh xung đột UI
    this.showMoveConfirmPopup = false;

    this.showtimesService.updateShowtime(
      this.showtimeToMove.id,
      showtimeToUpdate
    ).subscribe({
      next: (response: ApiResponse<Showtime>) => {
        this.ngZone.run(() => {
          if (!response.error) {
            // Cập nhật thành công
            this.editSuccess = `Di chuyển suất chiếu thành công!`;

            // THAY ĐỔI: Reload toàn bộ trang thay vì chỉ làm mới dữ liệu
            setTimeout(() => {
              window.location.reload();
            }, 1000);

            // Reset các biến
            this.isMoving = false;
            this.showtimeToMove = null;
            this.newMoveDateTime = null;
            this.dragInfo = null;
          } else {
            // Revert lại nếu có lỗi
            if (this.dragInfo) {
              this.dragInfo.revert();
            }
            this.error = response.message ? response.message : 'Có lỗi xảy ra khi di chuyển suất chiếu!';
            this.isMoving = false;
            this.showtimeToMove = null;
            this.newMoveDateTime = null;
            this.dragInfo = null;
            this.cdr.detectChanges();
          }
        });
      },
      error: (error: HttpErrorResponse) => {
        console.error('Lỗi khi di chuyển suất chiếu:', error);

        // Revert lại nếu có lỗi
        if (this.dragInfo) {
          this.dragInfo.revert();
        }

        this.ngZone.run(() => {
          let errorMessage = 'Có lỗi xảy ra khi di chuyển suất chiếu!';
          if (error.error?.message) {
            errorMessage = error.error.message;
          } else if (error.message) {
            errorMessage = error.message;
          }

          this.error = errorMessage;
          this.isMoving = false;
          this.showMoveConfirmPopup = false;
          this.showtimeToMove = null;
          this.newMoveDateTime = null;
          this.dragInfo = null;
          this.cdr.detectChanges();
        });
      }
    });
  }

  // Hủy di chuyển suất chiếu
  cancelMove() {
    if (this.dragInfo) {
      this.dragInfo.revert();
    }
    this.showMoveConfirmPopup = false;
    this.showtimeToMove = null;
    this.newMoveDateTime = null;
    this.dragInfo = null;
  }

  // Thêm xử lý khi bắt đầu kéo sự kiện
  handleEventDragStart(info: any) {
    const draggedEl = info.el;
    if (draggedEl) {
      // Thêm class để hiển thị hiệu ứng kéo
      draggedEl.classList.add('fc-event-dragging');
    }
  }

  // Thêm xử lý khi kết thúc kéo sự kiện
  handleEventDragStop(info: any) {
    const draggedEl = info.el;
    if (draggedEl) {
      // Xóa class hiệu ứng kéo
      draggedEl.classList.remove('fc-event-dragging');
    }
  }

  // Thêm hàm loadShowtimesWithTimeout
  private loadShowtimesWithTimeout(forceReload: boolean = false, timeoutMs: number = 15000): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      // Tạo một timeout để hủy nếu API gọi quá lâu
      const timeoutId = setTimeout(() => {
        reject(new Error('Tải dữ liệu suất chiếu quá thời gian, vui lòng thử lại!'));
      }, timeoutMs);

      this.loadShowtimes(forceReload)
        .then((result) => {
          clearTimeout(timeoutId);
          resolve(result);
        })
        .catch((error) => {
          clearTimeout(timeoutId);
          reject(error);
        });
    });
  }

  // Cập nhật calendar sau các thao tác CRUD
  refreshCalendar() {
    if (this.calendarApi) {
      // Đánh dấu đang refresh
      this.isCalendarRefreshing = true;

      // Thêm class để hiển thị hiệu ứng loading
      const calendarEl = document.querySelector('.fc');
      if (calendarEl) {
        calendarEl.classList.add('calendar-refreshing');
      }

      // Xóa tất cả các sự kiện hiện tại
      this.calendarApi.removeAllEvents();

      // Load lại tất cả dữ liệu cho calendar từ API
      this.loadShowtimesWithTimeout(false, 10000)
        .then(() => {
          // Xóa class loading
          if (calendarEl) {
            calendarEl.classList.remove('calendar-refreshing');
          }

          // Đánh dấu đã hoàn thành refresh
          this.isCalendarRefreshing = false;
          this.cdr.detectChanges();
        })
        .catch(error => {
          console.error('Lỗi khi cập nhật lịch:', error);

          // Xóa class loading
          if (calendarEl) {
            calendarEl.classList.remove('calendar-refreshing');
          }

          // Hiển thị thông báo lỗi
          this.alertService.showError('LỖI', 'Có lỗi xảy ra khi cập nhật lịch!');

          // Đánh dấu đã hoàn thành refresh (mặc dù có lỗi)
          this.isCalendarRefreshing = false;
          this.cdr.detectChanges();
        });
    }
  }

  // Thêm hàm reloadPage
  public reloadData(delay: number = 100): void {
    setTimeout(() => {
      // Tải lại dữ liệu trang hiện tại
      this.loadShowtimesList(this.currentPage);
      // Cập nhật lại calendar nếu cần
      this.refreshCalendar();
    }, delay);
  }

  // Thêm hàm getLoadingText để hiển thị text cho spinner
  getLoadingText(): string {
    if (this.isAdding) return 'Đang thêm suất chiếu...';
    if (this.isEditing) return 'Đang cập nhật suất chiếu...';
    if (this.isMoving) return 'Đang di chuyển suất chiếu...';
    return 'Đang tải danh sách suất chiếu...';
  }


  // Cập nhật tất cả giá vé khi bấm nút cập nhật
  confirmEdit() {
    if (!this.editingShowtime) return;

    // Validate giá vé
    const invalidTickets = this.showtime_ticket_types.some(ticket =>
      !ticket.id_ticket_type || ticket.price <= 0
    );

    if (invalidTickets) {
      this.alertService.showError('LỖI', 'Vui lòng chọn loại vé và nhập giá vé hợp lệ cho tất cả các loại vé');
      return;
    }

    // Kiểm tra trùng lặp loại vé
    const ticketTypeIds = this.showtime_ticket_types.map(t => t.id_ticket_type);
    const hasDuplicates = ticketTypeIds.length !== new Set(ticketTypeIds).size;

    if (hasDuplicates) {
      this.alertService.showError('LỖI', 'Không được chọn trùng loại vé');
      return;
    }

    // Lưu lại datetime gốc từ editingShowtime để đảm bảo không bị mất
    const originalDatetime = new Date(this.editingShowtime.datetime);

    // Kiểm tra xem người dùng có thay đổi datetime trong form không
    let datetimeToUse = originalDatetime;
    if (this.editShowtimeData.datetime &&
      this.editShowtimeData.datetime !== this.formatDatetimeForInput(originalDatetime)) {
      datetimeToUse = new Date(this.editShowtimeData.datetime);
    }

    // Định dạng datetime cho API
    const formattedDatetime = this.formatDatetimeForAPI(datetimeToUse);

    const showtimeToUpdate: Partial<Showtime> = {
      id_movie: this.editShowtimeData.id_movie || this.editingShowtime.id_movie,
      id_room: this.editShowtimeData.id_room || this.editingShowtime.id_room,
      is_special: this.editShowtimeData.is_special || this.editingShowtime.is_special,
      datetime: formattedDatetime,
      showtime_ticket_types: this.showtime_ticket_types
    };

    this.isEditing = true;
    const editingShowtimeId = this.editingShowtime.id;

    // Gọi API cập nhật suất chiếu
    this.http.put<ApiResponse<any>>(`${this.apiUrl}/showtimes/${editingShowtimeId}`, showtimeToUpdate).subscribe({
      next: (response) => {
        if (!response.error) {
          this.alertService.showSuccess('THÀNH CÔNG', 'Cập nhật suất chiếu và giá vé thành công');

          // THAY ĐỔI: Reload toàn bộ trang
          setTimeout(() => {
            window.location.reload();
          }, 1000);

          // Đóng popup sau khi cập nhật thành công
          this.closeEditPopup();
          this.isEditing = false;
        } else {
          this.alertService.showError('LỖI', response.message || 'Có lỗi xảy ra khi cập nhật suất chiếu');
          this.isEditing = false;
        }
      },
      error: (error) => {
        console.error('Lỗi khi cập nhật suất chiếu:', error);
        this.alertService.showError('LỖI', 'Có lỗi xảy ra khi cập nhật suất chiếu');
        this.isEditing = false;
      }
    });
  }

  // Kiểm tra xem loại vé đã được chọn chưa
  isTicketTypeSelected(ticketTypeId: number): boolean {
    return this.showtime_ticket_types.some(
      ticket => Number(ticket.id_ticket_type) === Number(ticketTypeId)
    );
  }

  // Thêm một input giá vé mới
  addNewTicketInput() {
    this.ticketInputs.push({ ticketTypeId: 0, price: 0 });
  }


  // Kiểm tra xem có input hợp lệ không
  hasValidTicketInputs(): boolean {
    return this.ticketInputs.some(input =>
      input.ticketTypeId > 0 && input.price > 0 && !this.isTicketTypeSelected(input.ticketTypeId)
    );
  }

  // Thêm tất cả các loại vé hợp lệ
  addAllTicketTypes() {
    const validInputs = this.ticketInputs.filter(input =>
      input.ticketTypeId > 0 && input.price > 0 && !this.isTicketTypeSelected(input.ticketTypeId)
    );

    if (validInputs.length === 0) {
      this.alertService.showError('LỖI', 'Vui lòng chọn loại vé và nhập giá vé hợp lệ');
      return;
    }

    // Tạo một mảng các promise để thêm từng loại vé
    const addPromises = validInputs.map(input => {
      const data = {
        price: input.price,
        id_showtime: this.editingShowtime!.id,
        id_ticket_type: input.ticketTypeId
      };

      return new Promise<void>((resolve, reject) => {
        this.http.post<ApiResponse<any>>(`${this.apiUrl}/showtime-ticket-types`, data).subscribe({
          next: (response) => {
            if (!response.error) {
              resolve();
            } else {
              reject(response.message || 'Có lỗi xảy ra khi thêm giá vé');
            }
          },
          error: (error) => {
            let errorMessage = 'Có lỗi xảy ra khi thêm giá vé';
            if (error.error) {
              if (error.error.errors && error.error.errors['price']) {
                errorMessage = error.error.errors['price'][0];
              } else if (error.error.message) {
                errorMessage = error.error.message;
              }
            }
            reject(errorMessage);
          }
        });
      });
    });

    // Thực hiện tất cả các request thêm vé
    Promise.all(addPromises)
      .then(() => {
        // THAY ĐỔI: Hiển thị thông báo và reload toàn bộ trang
        this.alertService.showSuccess('THÀNH CÔNG', 'Thêm giá vé thành công');
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      })
      .catch((error) => {
        this.alertService.showError('LỖI', error);
      });
  }

  // Hàm gọi API phân trang cho bảng CRUD
  loadShowtimesList(page: number = 1) {
    this.isLoading = true;
    this.hasError = false;
    this.isLoadingPagination = true;

    // Reset showtimes array trước khi load trang mới
    this.showtimes = [];

    this.http.get<any>(`${environment.apiUrl}/showtimes/list?page=${page}`).subscribe({
      next: (response) => {
        if (response && !response.error && response.data) {
          // Cập nhật dữ liệu phân trang
          this.currentPage = response.data.current_page;
          this.totalPages = response.data.last_page;
          this.totalItems = response.data.total;
          this.itemsPerPage = response.data.per_page;

          // Cập nhật danh sách showtimes - lấy chính xác từ data.data của API
          this.showtimes = response.data.data.map((item: any) => ({
            ...item,
            movie: {
              id: item.movie?.id,
              title: item.movie?.title
            },
            room: {
              id: item.room?.id,
              name: item.room?.name
            }
          }));

          this.cdr.detectChanges();
        } else {
          this.hasError = true;
          this.error = response?.message || 'Có lỗi xảy ra khi tải danh sách suất chiếu';
        }
        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Lỗi khi tải danh sách suất chiếu:', error);
        this.hasError = true;
        this.error = 'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.';
        this.isLoading = false;
        this.isLoadingPagination = false;
        this.showtimes = [];
        this.cdr.detectChanges();
      }
    });
  }

  // Hàm chuyển trang giống bên Actors

  goToPage(page: number): void {
    if (page !== this.currentPage && page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadShowtimesList(page);
    }
  }
  goToFirstPage(): void { this.goToPage(1); }
  goToLastPage(): void { this.goToPage(this.totalPages); }
  goToNextPage(): void { if (this.currentPage < this.totalPages) this.goToPage(this.currentPage + 1); }
  goToPreviousPage(): void { if (this.currentPage > 1) this.goToPage(this.currentPage - 1); }

  // Hàm lấy số trang hiển thị (giống bên Actors)
  getPageNumbers(): number[] {
    const pages: number[] = [];
    const maxVisiblePages = 5;
    let startPage = Math.max(1, this.currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(this.totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return pages;
  }

  shouldShowStartEllipsis(): boolean {
    return this.getPageNumbers()[0] > 1;
  }

  shouldShowEndEllipsis(): boolean {
    const pages = this.getPageNumbers();
    return pages[pages.length - 1] < this.totalPages;
  }

  // Thêm phương thức hiển thị thông tin phân trang giống như trong component Actors
  getDisplayInfo(): string {
    const start = (this.currentPage - 1) * this.itemsPerPage + 1;
    const end = Math.min(this.currentPage * this.itemsPerPage, this.totalItems);
    return `Hiển thị ${start}-${end} của ${this.totalItems} suất chiếu (Trang ${this.currentPage}/${this.totalPages})`;
  }

  // Thêm phương thức tính STT của item dựa trên trang hiện tại
  getItemIndex(index: number): number {
    return (this.currentPage - 1) * this.itemsPerPage + index + 1;
  }

  // View showtime detail method
  viewShowtimeDetail(showtimeId: number): void {
    const found = this.showtimes?.find((showtime: Showtime) => showtime.id === showtimeId);
    if (found) {
      this.selectedShowtime = found;
    }
  }
}
