import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { FoodType } from '../models/foods';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CategoryFoodService {
  private apiUrl = `${environment.apiUrl}/api/food-types`;
  private listApiUrl = `${environment.apiUrl}/food-type/list`;
  private foodTypesCache: FoodType[] | null = null;

  constructor(private http: HttpClient) { }

  getAllFoodTypes(forceReload: boolean = false): Observable<FoodType[]> {
    if (this.foodTypesCache && !forceReload) {
      return of(this.foodTypesCache);
    }

    return this.http.get<FoodType[]>(this.apiUrl).pipe(
      tap(types => this.foodTypesCache = types),
      catchError(error => {
        console.error('Error fetching food types', error);
        return of([]);
      })
    );
  }

  getFoodType(id: number): Observable<FoodType | null> {
    return this.http.get<FoodType>(`${this.apiUrl}/${id}`).pipe(
      catchError(error => {
        console.error(`Error fetching food type with id ${id}`, error);
        return of(null);
      })
    );
  }

  createFoodType(foodType: { name: string }): Observable<any> {
    return this.http.post<any>(this.apiUrl, foodType).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error('Error creating food type', error);
        return of({ error: true, message: 'Không thể tạo loại món ăn mới' });
      })
    );
  }

  updateFoodType(id: number, foodType: { name: string }): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, foodType).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error(`Error updating food type with id ${id}`, error);
        return of({ error: true, message: 'Không thể cập nhật loại món ăn' });
      })
    );
  }

  deleteFoodType(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error(`Error deleting food type with id ${id}`, error);
        return of({ error: true, message: 'Không thể xóa loại món ăn này' });
      })
    );
  }

  getCategoryFoodsList(page: number): Observable<any> {
    return this.http.get<any>(`${this.listApiUrl}?page=${page}`).pipe(
      catchError(error => {
        console.error('Lỗi khi tải danh sách loại món ăn:', error);
        return throwError(() => error);
      })
    );
  }

  clearCache(): void {
    this.foodTypesCache = null;
  }
}
