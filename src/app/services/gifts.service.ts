import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { Gift, GiftApiResponse, GiftPaginatedApiResponse, CreateGiftRequest, UpdateGiftRequest } from '../models/gift';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class GiftsService {
  private apiUrl = `${environment.apiUrl}/api/gifts`;
  private giftsCache: Gift[] | null = null;

  constructor(private http: HttpClient) { }

  /**
   * Lấy danh sách gifts với phân trang từ BE
   */
  getGiftsList(page: number = 1): Observable<any> {
    const url = page === 1 ? this.apiUrl : `${this.apiUrl}?page=${page}`;
    console.log('🔄 Gọi API danh sách gifts:', url);

    return this.http.get<any>(url).pipe(
      catchError((error) => {
        console.error('❌ Lỗi khi gọi API danh sách gifts:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Lấy tất cả gifts
   */
  getAllGifts(forceReload: boolean = false): Observable<Gift[]> {
    if (this.giftsCache && !forceReload) {
      return of(this.giftsCache);
    }

    return this.http.get<GiftApiResponse>(this.apiUrl).pipe(
      map(response => {
        if (response && response.data && Array.isArray(response.data)) {
          return response.data;
        }
        // Fallback: nếu API trả về trực tiếp array
        if (Array.isArray(response)) {
          return response as Gift[];
        }
        return [];
      }),
      tap(gifts => this.giftsCache = gifts),
      catchError(error => {
        console.error('Error fetching gifts', error);
        return of([]);
      })
    );
  }

  /**
   * Lấy gift theo ID
   */
  getGift(id: number): Observable<Gift | null> {
    return this.http.get<Gift>(`${this.apiUrl}/${id}`).pipe(
      catchError(error => {
        console.error(`Error fetching gift with id ${id}`, error);
        return of(null);
      })
    );
  }

  /**
   * Tạo mới gift
   */
  addGift(gift: CreateGiftRequest): Observable<any> {
    return this.http.post<any>(this.apiUrl, gift).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error('Error creating gift', error);
        return of({ error: true, message: 'Không thể tạo quà tặng mới' });
      })
    );
  }

  /**
   * Cập nhật gift
   */
  updateGift(id: number, gift: UpdateGiftRequest): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, gift).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error(`Error updating gift with id ${id}`, error);
        return of({ error: true, message: 'Không thể cập nhật quà tặng' });
      })
    );
  }

  /**
   * Xóa gift theo ID
   */
  deleteGift(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error(`Error deleting gift with id ${id}`, error);
        return of({ error: true, message: 'Không thể xóa quà tặng này' });
      })
    );
  }

  /**
   * Lấy lịch sử quà tặng của user
   */
  getUserGiftHistory(userId: number): Observable<any> {
    const url = `${environment.apiUrl}/api/history-gifts/${userId}`;
    console.log('🔄 Gọi API lịch sử quà tặng user:', url);

    return this.http.get<any>(url).pipe(
      catchError((error) => {
        console.error('❌ Lỗi khi gọi API lịch sử quà tặng:', error);
        return throwError(() => error);
      })
    );
  }

  clearCache(): void {
    this.giftsCache = null;
  }
}