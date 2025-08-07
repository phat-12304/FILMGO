import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { Actor, ActorApiResponse } from '../models/actors';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ActorsService {
  private apiUrl = `${environment.apiUrl}/api/actors`;
  private listApiUrl = `${environment.apiUrl}/actors/list`; // URL cho danh sách actors với phân trang
  private actorsCache: Actor[] | null = null;

  constructor(private http: HttpClient) { }

  /**
   * Lấy danh sách actors với phân trang từ BE
   */
  getActorsList(page: number = 1): Observable<any> {
    const url = page === 1 ? this.listApiUrl : `${this.listApiUrl}?page=${page}`;
    console.log('🔄 Gọi API danh sách actors:', url);

    return this.http.get<any>(url).pipe(
      catchError((error) => {
        console.error('❌ Lỗi khi gọi API danh sách actors:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Lấy tất cả actors
   */
  getAllActors(forceReload: boolean = false): Observable<Actor[]> {
    if (this.actorsCache && !forceReload) {
      return of(this.actorsCache);
    }

    return this.http.get<ActorApiResponse>(this.apiUrl).pipe(
      map(response => {
        if (response && response.data && Array.isArray(response.data)) {
          return response.data;
        }
        // Fallback: nếu API trả về trực tiếp array
        if (Array.isArray(response)) {
          return response as Actor[];
        }
        return [];
      }),
      tap(actors => this.actorsCache = actors),
      catchError(error => {
        console.error('Error fetching actors', error);
        return of([]);
      })
    );
  }

  /**
   * Lấy actor theo ID
   */
  getActor(id: number): Observable<Actor | null> {
    return this.http.get<Actor>(`${this.apiUrl}/${id}`).pipe(
      catchError(error => {
        console.error(`Error fetching actor with id ${id}`, error);
        return of(null);
      })
    );
  }

  /**
   * Tạo mới actor
   */
  addActor(actor: { name: string }): Observable<any> {
    return this.http.post<any>(this.apiUrl, actor).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error('Error creating actor', error);
        return of({ error: true, message: 'Không thể tạo diễn viên mới' });
      })
    );
  }

  /**
   * Cập nhật actor
   */
  updateActor(id: number, actor: { name: string }): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, actor).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error(`Error updating actor with id ${id}`, error);
        return of({ error: true, message: 'Không thể cập nhật diễn viên' });
      })
    );
  }

  /**
   * Xóa actor theo ID
   */
  deleteActor(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error(`Error deleting actor with id ${id}`, error);
        return of({ error: true, message: 'Không thể xóa diễn viên này' });
      })
    );
  }

  clearCache(): void {
    this.actorsCache = null;
  }
}
