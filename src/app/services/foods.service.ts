import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, shareReplay, tap, catchError, throwError } from 'rxjs';
import { Foods, ApiResponse } from '../models/foods';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class FoodsService {
  private apiUrl = `${environment.apiUrl}/api/foods`;
  private listApiUrl = `${environment.apiUrl}/food/list`;
  private cache$: Observable<Foods[]> | null = null;

  constructor(private http: HttpClient) { }

  getAllFoods(forceReload: boolean = false): Observable<Foods[]> {
    if (!this.cache$ || forceReload) {
      this.cache$ = this.http.get<ApiResponse<Foods[]>>(this.apiUrl).pipe(
        map(response => response.data),
        shareReplay(1)
      );
    }
    return this.cache$;
  }

  getFoodById(id: number): Observable<Foods> {
    return this.http.get<ApiResponse<Foods>>(`${this.apiUrl}/${id}`).pipe(
      map(response => response.data)
    );
  }

  createFood(food: Foods): Observable<Foods> {
    return this.http.post<ApiResponse<Foods>>(this.apiUrl, food).pipe(
      map(response => response.data)
    );
  }

  addFood(formData: FormData): Observable<any> {
    return this.http.post<any>(this.apiUrl, formData);
  }

  updateFood(id: number, food: any): Observable<any> {
    if (food instanceof FormData) {
      food.append('_method', 'PUT');
      return this.http.post<any>(`${this.apiUrl}/${id}`, food);
    }
    return this.http.put<any>(`${this.apiUrl}/${id}`, food);
  }

  deleteFood(id: number): Observable<any> {
    return this.http.delete<ApiResponse<any>>(`${this.apiUrl}/${id}`);
  }

  getFoodsList(page: number): Observable<any> {
    return this.http.get<any>(`${this.listApiUrl}?page=${page}`).pipe(
      catchError(error => {
        console.error('Lỗi khi tải danh sách món ăn:', error);
        return throwError(() => error);
      })
    );
  }

  clearCache(): void {
    this.cache$ = null;
  }
}
