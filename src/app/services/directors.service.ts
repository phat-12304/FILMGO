import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { Director, DirectorApiResponse } from '../models/directors';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class DirectorsService {
  private apiUrl = `${environment.apiUrl}/api/directors`;
  private listApiUrl = `${environment.apiUrl}/directors/list`; // URL cho danh sách directors với phân trang
  private directorsCache: Director[] | null = null;

  constructor(private http: HttpClient) { }

  /**
   * Lấy danh sách directors với phân trang từ BE
   */
  getDirectorsList(page: number = 1): Observable<any> {
    const url = page === 1 ? this.listApiUrl : `${this.listApiUrl}?page=${page}`;
    console.log('🔄 Gọi API danh sách directors:', url);

    return this.http.get<any>(url).pipe(
      catchError((error) => {
        console.error('❌ Lỗi khi gọi API danh sách directors:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Lấy tất cả director
   */
  getAllDirectors(forceReload: boolean = false): Observable<Director[]> {
    if (this.directorsCache && !forceReload) {
      return of(this.directorsCache);
    }

    return this.http.get<DirectorApiResponse>(this.apiUrl).pipe(
      map(response => {
        if (response && response.data && Array.isArray(response.data)) {
          return response.data;
        }
        // Fallback: nếu API trả về trực tiếp array
        if (Array.isArray(response)) {
          return response as Director[];
        }
        return [];
      }),
      tap(directors => this.directorsCache = directors),
      catchError(error => {
        console.error('Error fetching actors', error);
        return of([]);
      })
    );
  }

  /**
   * Lấy director theo ID
   */
  getDirector(id: number): Observable<Director | null> {
    return this.http.get<Director>(`${this.apiUrl}/${id}`).pipe(
      catchError(error => {
        console.error(`Error fetching director with id ${id}`, error);
        return of(null);
      })
    );
  }

  /**
   * Tạo mới director
   */
  addDirector(director: { name: string }): Observable<any> {
    return this.http.post<any>(this.apiUrl, director).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error('Error creating actor', error);
        return of({ error: true, message: 'Không thể tạo đạo diễn mới' });
      })
    );
  }

  /**
   * Cập nhật director
   */
  updateDirector(id: number, director: { name: string }): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, director).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error(`Error updating actor with id ${id}`, error);
        return of({ error: true, message: 'Không thể cập nhật diễn viên' });
      })
    );
  }

  /**
   * Xóa director theo ID
   */
  deleteDirector(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error(`Error deleting actor with id ${id}`, error);
        return of({ error: true, message: 'Không thể xóa đạo diễn này' });
      })
    );
  }

  clearCache(): void {
    this.directorsCache = null;
  }
}
