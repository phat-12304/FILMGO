import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { MovieType } from '../models/movie-types';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class MovieTypesService {
  private apiUrl = `${environment.apiUrl}/api/movie-types`;
  private listApiUrl = `${environment.apiUrl}/movies-type/list`; // URL cho danh sách movie types với phân trang
  private movieTypesCache: MovieType[] | null = null;

  constructor(private http: HttpClient) { }

  /**
   * Lấy danh sách movie types với phân trang từ BE
   */
  getMovieTypesList(page: number = 1): Observable<any> {
    const url = page === 1 ? this.listApiUrl : `${this.listApiUrl}?page=${page}`;
    console.log('🔄 Gọi API danh sách movie types:', url);

    return this.http.get<any>(url).pipe(
      catchError((error) => {
        console.error('❌ Lỗi khi gọi API danh sách movie types:', error);
        return throwError(() => error);
      })
    );
  }

  getAllMovieTypes(forceReload: boolean = false): Observable<MovieType[]> {
    if (this.movieTypesCache && !forceReload) {
      return of(this.movieTypesCache);
    }

    return this.http.get<MovieType[]>(this.apiUrl).pipe(
      tap(types => this.movieTypesCache = types),
      catchError(error => {
        console.error('Error fetching movie types', error);
        return of([]);
      })
    );
  }

  getMovieType(id: number): Observable<MovieType | null> {
    return this.http.get<MovieType>(`${this.apiUrl}/${id}`).pipe(
      catchError(error => {
        console.error(`Error fetching movie type with id ${id}`, error);
        return of(null);
      })
    );
  }

  addMovieType(movieType: { name: string }): Observable<any> {
    return this.http.post<any>(this.apiUrl, movieType).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error('Error creating movie type', error);
        return of({ error: true, message: 'Không thể tạo loại phim mới' });
      })
    );
  }

  updateMovieType(id: number, movieType: { name: string }): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, movieType).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error(`Error updating movie type with id ${id}`, error);
        return of({ error: true, message: 'Không thể cập nhật loại phim' });
      })
    );
  }

  deleteMovieType(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error(`Error deleting movie type with id ${id}`, error);
        return of({ error: true, message: 'Không thể xóa loại phim này' });
      })
    );
  }

  clearCache(): void {
    this.movieTypesCache = null;
  }
}
