import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { Nation, NationApiResponse } from '../models/nations';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class NationsService {
  private nationsapi = `${environment.apiUrl}/api/nations`;

  constructor(private http: HttpClient) {}

  // Lấy tất cả nations
  getAllNations(): Observable<Nation[]> {
    return this.http.get<NationApiResponse>(this.nationsapi).pipe(
      map(response => {
        console.log('Nations API Response:', response);

        if (response && response.data && Array.isArray(response.data)) {
          return response.data;
        }

        // Fallback: nếu API trả về trực tiếp array
        if (Array.isArray(response)) {
          return response as Nation[];
        }

        console.warn('Unexpected nations API response format:', response);
        return [];
      }),
      catchError((error: HttpErrorResponse) => {
        console.error('Error fetching nations:', error);

        let errorMessage = 'Có lỗi xảy ra khi tải danh sách quốc gia';

        switch (error.status) {
          case 0:
            errorMessage = 'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.';
            break;
          case 404:
            errorMessage = 'Không tìm thấy API quốc gia.';
            break;
          case 500:
            errorMessage = 'Lỗi server. Vui lòng thử lại sau.';
            break;
          default:
            errorMessage = `Lỗi ${error.status}: ${error.statusText || 'Unknown error'}`;
        }

        return throwError(() => new Error(errorMessage));
      })
    );
  }
}
