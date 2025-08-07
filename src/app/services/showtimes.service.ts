import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of, throwError } from 'rxjs';
import { map, tap, catchError } from 'rxjs/operators';
import { SeatResponse } from '../models/seats';
import { Food, FoodResponse } from '../models/foods';
import { Showtime, ShowtimeResponse, CalendarEvent } from '../models/showtimes';
import { environment } from '../../environments/environment';

interface ApiResponse<T> {
  error: boolean;
  message?: string;
  data?: T;
}

// Interface định nghĩa cấu trúc dữ liệu ngày chiếu
interface ShowtimeDate {
  day_month: string;    // Định dạng: "13/06"
  day_in_week: string;  // Định dạng: "Thứ Sáu"
  date: string;         // Định dạng: "2025-06-13"
}

// Interface định nghĩa cấu trúc response API lấy danh sách ngày chiếu
interface ShowtimeDateResponse {
  error: boolean;
  message: string;
  data: { date: ShowtimeDate }[];
}

// Interface định nghĩa cấu trúc dữ liệu suất chiếu
interface ShowtimeTime {
  id: number;           // ID suất chiếu
  datetime: string;     // Thời gian chiếu (định dạng: "2025-06-17 18:45:00")
  is_special: string;   // Loại suất chiếu (thường/đặc biệt)
  id_movie: number;     // ID phim
  id_room: number;      // ID phòng chiếu
  created_at: string;   // Thời gian tạo
  updated_at: string;   // Thời gian cập nhật
  deleted_at: string | null; // Thời gian xóa (null nếu chưa xóa)
}

// Interface định nghĩa cấu trúc response API lấy danh sách suất chiếu
interface ShowtimeTimeResponse {
  error: boolean;
  message: string;
  data: ShowtimeTime[];
}

// Interface định nghĩa cấu trúc dữ liệu loại vé
interface TicketType {
  id: number;
  price: number;
  id_showtime: number;
  target_group: string;
  id_type: number;
  seat_type: string;
}

// Interface định nghĩa cấu trúc response API lấy danh sách loại vé
interface TicketTypeResponse {
  error: boolean;
  message: string;
  data: TicketType[];
}

// Interface cho ghế
interface Seat {
  id: number;
  number: number;
  is_booked: string;
  id_row: number;
  id_type: number;
  type: string;
  row: string;
}

// Interface cho hàng ghế
interface SeatRow {
  id: number;
  name: string;
  id_room: number;
  greeting: string;
  seats: Seat[];
}

@Injectable({
  providedIn: 'root'
})
export class ShowtimesService {
  private apiUrl = `${environment.apiUrl}/api`;
  private cache: Showtime[] | undefined;
  private cachedShowtimes: Showtime[] | null = null;
  private lastCacheTime: Date | null = null;
  private cacheCleared$ = new BehaviorSubject<boolean>(false);
  private showtimesCache: Showtime[] = [];
  private showtimesCacheSubject = new BehaviorSubject<Showtime[]>([]);

  constructor(private http: HttpClient) { }

  /**
   * Lấy danh sách tất cả các suất chiếu đã được phân loại theo ngày
   * @param forceReload Có bắt buộc tải lại dữ liệu hay không
   * @returns Observable chứa danh sách suất chiếu
   */
  getAllShowtimesSorted(forceReload: boolean = false): Observable<ApiResponse<Showtime[]>> {
    console.log('getAllShowtimesSorted với forceReload =', forceReload);

    // Nếu có cache và không yêu cầu force reload thì trả về cache
    if (this.cache && !forceReload) {
      console.log('Trả về dữ liệu từ cache:', this.cache);
      return of({ error: false, data: this.cache });
    }

    // Nếu không có cache hoặc yêu cầu force reload thì gọi API
    console.log('Gọi API để lấy dữ liệu mới');
    return this.http.get<any>(`${this.apiUrl}/showtimes`).pipe(
      tap(response => console.log('Response từ API showtimes:', response)),
      map(response => {
        // Kiểm tra cấu trúc response
        if (response && Array.isArray(response)) {
          // Trường hợp API trả về mảng trực tiếp
          console.log('API trả về mảng dữ liệu trực tiếp:', response);
          const validShowtimes = this.validateShowtimes(response);
          this.cache = validShowtimes;
          return {
            error: false,
            data: validShowtimes
          };
        } else if (response && !response.error && response.data) {
          // Trường hợp API trả về đối tượng có thuộc tính data
          console.log('API trả về đối tượng có data:', response.data);
          const validShowtimes = this.validateShowtimes(response.data);
          this.cache = validShowtimes;
          return {
            error: false,
            data: validShowtimes
          };
        } else {
          // Trường hợp không có dữ liệu hoặc có lỗi
          console.error('API trả về dữ liệu không hợp lệ:', response);
          return {
            error: true,
            message: response.message || 'Dữ liệu không hợp lệ',
            data: []
          };
        }
      }),
      catchError(error => {
        console.error('Lỗi khi lấy danh sách suất chiếu:', error);
        return of({
          error: true,
          message: 'Không thể tải danh sách suất chiếu. Vui lòng thử lại sau.',
          data: []
        });
      })
    );
  }

  // Hàm kiểm tra và lọc dữ liệu không hợp lệ
  private validateShowtimes(showtimes: any[]): Showtime[] {
    console.log('Kiểm tra tính hợp lệ của', showtimes.length, 'suất chiếu');

    const validShowtimes = showtimes.filter(showtime => {
      if (!showtime.datetime) {
        console.warn('Bỏ qua showtime không có datetime:', showtime);
        return false;
      }

      try {
        const date = new Date(showtime.datetime);
        if (isNaN(date.getTime())) {
          console.warn(`Bỏ qua showtime có datetime không hợp lệ: ${showtime.datetime}`, showtime);
          return false;
        }
        return true;
      } catch (error) {
        console.warn('Lỗi khi parse datetime:', error);
        return false;
      }
    });

    console.log('Số lượng showtime hợp lệ:', validShowtimes.length);
    return validShowtimes;
  }

  /**
   * Chuyển đổi danh sách suất chiếu thành sự kiện cho FullCalendar
   */
  convertToCalendarEvents(showtimes: Showtime[]): CalendarEvent[] {
    console.log('Bắt đầu chuyển đổi', showtimes.length, 'suất chiếu thành events');

    const events: CalendarEvent[] = [];

    for (const showtime of showtimes) {
      try {
        // Kiểm tra datetime có tồn tại không
        if (!showtime.datetime) {
          console.warn('Bỏ qua showtime không có datetime:', showtime);
          continue;
        }

        // Chuyển đổi datetime thành Date
        const start = new Date(showtime.datetime);

        // Kiểm tra datetime có hợp lệ không
        if (isNaN(start.getTime())) {
          console.warn(`Bỏ qua showtime có datetime không hợp lệ: ${showtime.datetime}`, showtime);
          continue;
        }

        // Tính thời gian kết thúc (2 giờ sau thời gian bắt đầu)
        const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);

        // Lấy tên phim
        let title = 'Chưa xác định';
        if (showtime.movie && showtime.movie.name) {
          title = showtime.movie.name;
        } else if (typeof showtime.id_movie === 'number') {
          title = `Phim ID: ${showtime.id_movie}`;
        }

        // Tạo event
        const event: CalendarEvent = {
          id: showtime.id.toString(),
          title: title,
          start: start,
          end: end,
          backgroundColor: showtime.is_special === 'đặc biệt' ? 'rgba(255, 187, 51, 0.85)' : 'rgba(255, 99, 132, 0.85)',
          borderColor: showtime.is_special === 'đặc biệt' ? 'rgba(255, 187, 51, 0.85)' : 'rgba(255, 99, 132, 0.85)',
          textColor: '#ffffff',
          extendedProps: {
            showtime: showtime
          }
        };

        console.log(`Đã tạo event: ID=${showtime.id}, Title=${title}, Start=${start.toISOString()}, End=${end.toISOString()}`);

        events.push(event);
      } catch (error) {
        console.error('Lỗi khi chuyển đổi showtime thành event:', error, showtime);
      }
    }

    console.log('Đã chuyển đổi thành công', events.length, 'events');
    return events;
  }

  /**
   * Định dạng ngày giờ cho API
   * @param date Đối tượng Date
   * @returns Chuỗi ngày giờ định dạng Y-m-d H:i:s
   */
  formatDatetimeForAPI(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');

    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }

  /**
   * Lấy tất cả các suất chiếu (không phân loại)
   * @param forceReload Có bắt buộc tải lại dữ liệu hay không
   * @returns Observable chứa danh sách suất chiếu
   */
  getAllShowtimes(forceReload: boolean = false): Observable<Showtime[]> {
    return this.getAllShowtimesSorted(forceReload).pipe(
      map(response => response.data || [])
    );
  }

  /**
   * Lấy suất chiếu theo ID
   * @param id ID của suất chiếu cần lấy
   * @returns Observable chứa thông tin suất chiếu
   */
  _getShowtimeById(id: number): Observable<ApiResponse<Showtime>> {
    return this.http.get<ApiResponse<Showtime>>(`${this.apiUrl}/showtimes/${id}`).pipe(
      catchError(error => {
        console.error(`Lỗi khi lấy thông tin showtime ID ${id}:`, error);
        return of({
          error: true,
          message: `Không thể lấy thông tin suất chiếu ID ${id}. Vui lòng thử lại sau.`,
          data: undefined
        });
      })
    );
  }

  /**
   * Tạo mới suất chiếu
   * @param showtime Thông tin suất chiếu cần tạo mới
   * @returns Observable chứa kết quả tạo mới
   */
  createShowtime(showtime: Partial<Showtime>): Observable<ApiResponse<Showtime>> {
    console.log('Dữ liệu gửi lên khi tạo:', showtime);
    return this.http.post<ApiResponse<Showtime>>(`${this.apiUrl}/showtimes`, showtime).pipe(
      tap(response => {
        console.log('Response từ API create:', response);
        this.clearCache(); // Xóa cache sau khi tạo mới
      }),
      catchError(error => {
        console.error('Lỗi khi tạo suất chiếu:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Cập nhật thông tin suất chiếu
   * @param id ID của suất chiếu cần cập nhật
   * @param data Thông tin cập nhật
   * @returns Observable chứa kết quả cập nhật
   */
  updateShowtime(id: number, data: Partial<Showtime>): Observable<ApiResponse<Showtime>> {
    console.log('[SHOWTIME UPDATE] Gửi request cập nhật suất chiếu ID', id);
    console.log('[SHOWTIME UPDATE] URL:', `${this.apiUrl}/showtimes/${id}`);
    console.log('[SHOWTIME UPDATE] Data:', JSON.stringify(data, null, 2));

    // Xóa cache trước khi gửi request
    this.clearCache();

    return this.http.put<ApiResponse<Showtime>>(`${this.apiUrl}/showtimes/${id}`, data)
      .pipe(
        tap(response => {
          console.log('[SHOWTIME UPDATE] Response thành công:', response);
          if (!response.error) {
            // Xóa cache sau khi cập nhật thành công
            this.clearCache();

            // Cập nhật cache local nếu có
            if (response.data) {
              this.updateLocalCache(response.data);
            }
          }
        })
      );
  }

  /**
   * Xóa suất chiếu
   * @param id ID của suất chiếu cần xóa
   * @returns Observable chứa kết quả xóa
   */
  deleteShowtime(id: number): Observable<ApiResponse<any>> {
    console.log(`Xóa suất chiếu ID ${id}`);
    return this.http.delete<ApiResponse<any>>(`${this.apiUrl}/showtimes/${id}`).pipe(
      tap(response => {
        console.log('Response từ API delete:', response);
        this.clearCache(); // Xóa cache sau khi xóa
      }),
      catchError(error => {
        console.error(`Lỗi khi xóa suất chiếu ID ${id}:`, error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Lấy danh sách ngày chiếu của một phim (chỉ 5 ngày gần nhất)
   * @param movieId ID của phim cần lấy lịch chiếu
   * @returns Observable chứa danh sách ngày chiếu (tối đa 5 ngày)
   */
  getShowtimesByMovieId(movieId: number): Observable<ShowtimeDateResponse> {
    return this.http.get<ShowtimeDateResponse>(`${this.apiUrl}/showtimes/movie/${movieId}`).pipe(
      map(response => {
        if (!response.data) return response;

        // Lọc ra các ngày chiếu trong tương lai
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const futureShowtimes = response.data.filter(showtime => {
          const showDate = new Date(showtime.date.date);
          showDate.setHours(0, 0, 0, 0);
          return showDate >= today;
        });

        // Sắp xếp theo ngày tăng dần
        futureShowtimes.sort((a, b) => {
          const dateA = new Date(a.date.date);
          const dateB = new Date(b.date.date);
          return dateA.getTime() - dateB.getTime();
        });

        // Chỉ lấy 5 ngày gần nhất
        const nextFiveShowtimes = futureShowtimes.slice(0, 5);

        return {
          ...response,
          data: nextFiveShowtimes
        };
      })
    );
  }

  /**
   * Lấy danh sách suất chiếu của một ngày cụ thể
   * @param date Ngày cần lấy suất chiếu (định dạng: "2025-06-17")
   * @param id_movie ID của phim
   * @returns Observable chứa danh sách suất chiếu
   */
  getShowtimesByDate(date: string, id_movie: number): Observable<ShowtimeTimeResponse> {
    return this.http.get<ShowtimeTimeResponse>(`${this.apiUrl}/showtimes/times/${date}/${id_movie}`);
  }


  /**
   * Lấy danh sách loại vé của một suất chiếu
   * @param showtimeId ID của suất chiếu cần lấy loại vé
   * @returns Observable chứa danh sách loại vé
   */
  getTicketTypesByShowtimeId(showtimeId: number): Observable<TicketTypeResponse> {
    return this.http.get<TicketTypeResponse>(`${this.apiUrl}/type-ticket/${showtimeId}`);
  }

  /**
   * Lấy danh sách ghế của một phòng chiếu
   * @param roomId ID của phòng chiếu
   * @param showtimeId ID của suất chiếu
   * @returns Observable chứa danh sách ghế
   */
  getSeatsByRoomId(roomId: number, showtimeId?: number): Observable<SeatResponse> {
    let url = `${this.apiUrl}/showtimes/type/${roomId}`;
    if (showtimeId) {
      url += `?showtime=${showtimeId}`;
    }
    return this.http.get<SeatResponse>(url);
  }

  /**
   * Lấy danh sách combo và đồ uống
   * @returns Observable chứa danh sách combo và đồ uống
   */
  getFoodsAndDrinks(): Observable<FoodResponse> {
    return this.http.get<FoodResponse>(`${this.apiUrl}/foods/order/combo-drinks`);
  }


  // Lấy danh sách phim
  getMovies(): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.apiUrl}/movies`);
  }

  // Lấy danh sách phòng
  getRooms(): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.apiUrl}/rooms`);
  }

  /**
   * Lấy danh sách suất chiếu hôm nay
   * @returns Observable chứa danh sách suất chiếu hôm nay
   */
  getShowtimesToday(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/showtimestoday`);
  }

  // Cập nhật cache local
  updateLocalCache(updatedShowtime: Showtime) {
    console.log('[SHOWTIME SERVICE] Cập nhật cache local:', updatedShowtime);

    // Cập nhật trong cache array
    const index = this.showtimesCache.findIndex(s => s.id === updatedShowtime.id);
    if (index !== -1) {
      this.showtimesCache[index] = updatedShowtime;
    } else {
      this.showtimesCache.push(updatedShowtime);
    }

    // Emit giá trị mới
    this.showtimesCacheSubject.next([...this.showtimesCache]);

    console.log('[SHOWTIME SERVICE] Cache sau khi cập nhật:', this.showtimesCache);
  }

  // Xóa cache
  clearCache() {
    console.log('Xóa cache service');
    this.showtimesCache = [];
    this.showtimesCacheSubject.next([]);
    localStorage.removeItem('showtimesCache');
  }

  // Phương thức mới sử dụng fetch API thay vì HttpClient
  updateShowtimeFetch(id: number, data: Partial<Showtime>): Promise<any> {
    console.log('[FETCH UPDATE] Gửi request cập nhật suất chiếu ID', id);
    console.log('[FETCH UPDATE] URL:', `${this.apiUrl}/showtimes/${id}`);
    console.log('[FETCH UPDATE] Data:', JSON.stringify(data, null, 2));

    // Xóa cache trước khi gửi request
    this.clearCache();

    return fetch(`${this.apiUrl}/showtimes/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(data)
    })
      .then(response => {
        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`);
        }
        return response.json();
      })
      .then(response => {
        console.log('[FETCH UPDATE] Response thành công:', response);
        if (!response.error) {
          // Xóa cache sau khi cập nhật thành công
          this.clearCache();

          // Cập nhật cache local nếu có
          if (response.data) {
            this.updateLocalCache(response.data);
          }
        }
        return response;
      });
  }

}
