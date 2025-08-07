import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { Movies, PaginatedMoviesResponse, PaginationParams } from '../models/movies';
import { SliderResponse } from '../models/slider';
import { environment } from '../../environments/environment';

// Interface cho API response
interface ApiResponse {
  error: boolean;
  message: string;
  data: Movies[];
}

// Interface cho single movie response
interface SingleMovieResponse {
  error: boolean;
  message: string;
  data: Movies;
}

@Injectable({
  providedIn: 'root',
})
export class MoviesService {
  private listApiUrl = `${environment.apiUrl}/movies/list`; // URL cho danh sách phim
  private crudApiUrl = `${environment.apiUrl}/api/movies`; // URL cho CRUD operations
  private moviesCache: Movies[] | null = null;

  constructor(private http: HttpClient) { }

  // Phương thức xóa cache
  clearCache(): void {
    this.moviesCache = null;
    console.log('🗑️ Đã xóa cache danh sách phim');
  }

  // Lấy tất cả phim
  getAllMovies(): Observable<Movies[]> {
    return this.http.get<ApiResponse>(this.crudApiUrl).pipe(
      map((response) => {
        if (response && response.data) {
          return response.data;
        }
        return [];
      }),
      catchError((error) => {
        console.error('Lỗi khi tải danh sách phim:', error);
        return throwError(() => error);
      })
    );
  }

  // Lấy phim theo id
  getMovieById(id: number): Observable<Movies> {
    return this.http.get<SingleMovieResponse>(`${this.crudApiUrl}/${id}`).pipe(
      map((response) => {
        if (response && response.data) {
          return response.data;
        }
        throw new Error('Không tìm thấy phim');
      }),
      catchError((error) => {
        console.error('Lỗi khi tìm phim theo ID:', error);
        return throwError(() => error);
      })
    );
  }

  // Lấy phim theo slug
  getMovieBySlug(slug: string): Observable<Movies> {
    return this.http.get<SingleMovieResponse>(`${this.crudApiUrl}/${slug}`).pipe(
      map((response) => {
        if (response && response.data) {
          return response.data;
        }
        throw new Error('Không tìm thấy phim');
      }),
      catchError((error) => {
        console.error('Lỗi khi tìm phim theo slug:', error);
        return throwError(() => error);
      })
    );
  }

  // Tìm kiếm phim theo tên - CẢI THIỆN
  searchMovies(keyword: string): Observable<Movies[]> {
    if (!keyword || !keyword.trim()) {
      return throwError(
        () => new Error('Từ khóa tìm kiếm không được để trống')
      );
    }

    const trimmedKeyword = keyword.trim();
    // Encode URI để xử lý các ký tự đặc biệt và tiếng Việt
    const encodedKeyword = encodeURIComponent(trimmedKeyword);
    const url = `${this.crudApiUrl}/${encodedKeyword}/search`;

    console.log('🔍 Yêu cầu tìm kiếm:');
    console.log('- Từ khóa gốc:', keyword);
    console.log('- Từ khóa đã cắt khoảng trắng:', trimmedKeyword);
    console.log('- Từ khóa đã mã hóa:', encodedKeyword);
    console.log('- URL đầy đủ:', url);

    return this.http.get<any>(url).pipe(
      map((response) => {
        console.log('📥 Phản hồi API:', response);
        console.log('📥 Loại phản hồi:', typeof response);
        console.log('📥 Là mảng:', Array.isArray(response));

        // Xử lý các format response khác nhau
        if (response) {
          // Format 1: { error: false, message: "success", data: [...] }
          if (response.data && Array.isArray(response.data)) {
            console.log('✅ Định dạng 1: Sử dụng response.data');
            return response.data;
          }

          // Format 2: { movies: [...] }
          if (response.movies && Array.isArray(response.movies)) {
            console.log('✅ Định dạng 2: Sử dụng response.movies');
            return response.movies;
          }

          // Format 3: Direct array [...]
          if (Array.isArray(response)) {
            console.log('✅ Định dạng 3: Mảng trực tiếp');
            return response;
          }

          // Format 4: { error: false, data: single_movie } - convert to array
          if (response.data && !Array.isArray(response.data)) {
            console.log('✅ Định dạng 4: Phim đơn lẻ, chuyển thành mảng');
            return [response.data];
          }
        }

        console.log('⚠️ Định dạng phản hồi không mong đợi, trả về mảng rỗng');
        return [];
      }),
      catchError((error: HttpErrorResponse) => {
        console.error('❌ Chi tiết lỗi tìm kiếm:');
        console.error('- Trạng thái:', error.status);
        console.error('- Văn bản trạng thái:', error.statusText);
        console.error('- URL:', error.url);
        console.error('- Lỗi:', error.error);
        console.error('- Thông báo:', error.message);

        let errorMessage = 'Có lỗi xảy ra khi tìm kiếm phim';

        switch (error.status) {
          case 0:
            errorMessage =
              'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.';
            break;
          case 404:
            errorMessage = 'Không tìm thấy phim nào phù hợp với từ khóa này.';
            break;
          case 500:
            errorMessage = 'Lỗi server. Vui lòng thử lại sau.';
            break;
          case 422:
            errorMessage = 'Từ khóa tìm kiếm không hợp lệ.';
            break;
          default:
            errorMessage = `Lỗi ${error.status}: ${error.statusText}`;
        }

        return throwError(() => new Error(errorMessage));
      })
    );
  }

  // Thêm method test API trực tiếp
  testSearchEndpoint(keyword: string): void {
    const encodedKeyword = encodeURIComponent(keyword.trim());
    const testUrl = `${this.crudApiUrl}/${encodedKeyword}/search`;

    console.log('🧪 Đang kiểm tra URL:', testUrl);

    fetch(testUrl)
      .then((response) => {
        console.log('🧪 Trạng thái phản hồi kiểm tra:', response.status);
        console.log('🧪 Headers phản hồi kiểm tra:', response.headers);
        return response.json();
      })
      .then((data) => {
        console.log('🧪 Dữ liệu phản hồi kiểm tra:', data);
      })
      .catch((error) => {
        console.error('🧪 Lỗi kiểm tra:', error);
      });
  }

  // Thêm phim mới
  addMovie(movie: Movies | FormData): Observable<Movies> {
    return this.http.post<SingleMovieResponse>(this.crudApiUrl, movie).pipe(
      map((response) => response.data),
      catchError((error) => {
        console.error('Lỗi khi thêm phim:', error);
        return throwError(() => error);
      })
    );
  }

  // Cập nhật phim
  updateMovie(id: number, movie: Movies | FormData): Observable<Movies> {
    return this.http.post<SingleMovieResponse>(`${this.crudApiUrl}/${id}`, movie).pipe(
      map((response) => response.data),
      catchError((error) => {
        console.error('Lỗi khi cập nhật phim:', error);
        return throwError(() => error);
      })
    );
  }

  // Xóa phim
  delete(id: string): Observable<any> {
    return this.http.delete<ApiResponse>(`${this.crudApiUrl}/${id}`).pipe(
      catchError((error) => {
        console.error('Lỗi khi xóa phim:', error);
        return throwError(() => error);
      })
    );
  }

  // Lấy phim đang chiếu (NOW SHOWING)
  getNowShowingMovies(): Observable<Movies[]> {
    const url = `${environment.apiUrl}/api/home-movies/now`;
    return this.http.get<any>(url).pipe(
      map((response) => {
        if (response && Array.isArray(response.data)) {
          return response.data;
        }
        // fallback nếu API trả về trực tiếp array
        if (Array.isArray(response)) {
          return response;
        }
        return [];
      }),
      catchError((error) => {
        console.error('❌ Lỗi khi tải phim đang chiếu:', error);
        return throwError(() => error);
      })
    );
  }

  // Lấy phim sắp chiếu (COMING SOON)
  getComingSoonMovies(): Observable<Movies[]> {
    const url = `${environment.apiUrl}/api/home-movies/soon`;
    return this.http.get<any>(url).pipe(
      map((response) => {
        if (response && Array.isArray(response.data)) {
          return response.data;
        }
        // fallback nếu API trả về trực tiếp array
        if (Array.isArray(response)) {
          return response;
        }
        return [];
      }),
      catchError((error) => {
        console.error('❌ Lỗi khi tải phim sắp chiếu:', error);
        return throwError(() => error);
      })
    );
  }

  // Lấy dữ liệu slider cho trang chủ
  fetchSliderData(): Observable<SliderResponse> {
    const url = `${environment.apiUrl}/api/home-slider`;
    return this.http.get<SliderResponse>(url);
  }

  // Lấy danh sách phim với phân trang từ BE
  getMoviesList(page: number = 1): Observable<any> {
    const url = page === 1 ? this.listApiUrl : `${this.listApiUrl}?page=${page}`;
    console.log('🔄 Gọi API danh sách phim:', url);

    return this.http.get<any>(url).pipe(
      catchError((error) => {
        console.error('❌ Lỗi khi gọi API danh sách phim:', error);
        return throwError(() => error);
      })
    );
  }

  // Lấy danh sách quốc gia
  getNations() {
    return this.http.get<{ data: any[] }>(`${environment.apiUrl}/api/nations`);
  }

  // Lấy danh sách thể loại phim
  getMovieTypes() {
    return this.http.get<any[]>(`${environment.apiUrl}/api/movie-types`);
  }

  // Lấy phim có suất chiếu đặc biệt
  getSpecialShowtimesMovies(): Observable<Movies[]> {
    const url = `${environment.apiUrl}/api/movie/special-showtimes`;
    return this.http.get<any>(url).pipe(
      map((response) => {
        if (response && response.data) {
          return response.data;
        }
        return [];
      }),
      catchError((error) => {
        console.error('Lỗi khi tải phim suất chiếu đặc biệt:', error);
        return throwError(() => error);
      })
    );
  }
}
