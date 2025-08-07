import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { StaffType } from '../models/staff-type';

interface ApiResponse<T> {
  error: boolean;
  message: string;
  data: T;
}

@Injectable({
  providedIn: 'root'
})
export class StaffTypeService {
  // Fix: Sửa lại URL trực tiếp vì endpoint không nằm trong apiUrl mà là baseUrl
  private baseUrl = environment.apiUrl;
  private http = inject(HttpClient);
  private cache: any = {};

  // Lấy danh sách loại nhân viên với phân trang
  getStaffTypesList(page: number = 1): Observable<ApiResponse<any>> {
    // Fix: Sử dụng endpoint chính xác từ routes/web.php
    const url = `${this.baseUrl}/staff-types/list?page=${page}`;
    console.log('URL call API staff-types:', url);

    // Kiểm tra cache
    if (this.cache[url]) {
      console.log('Lấy từ cache:', url);
      return of(this.cache[url]);
    }

    return this.http.get<ApiResponse<any>>(url).pipe(
      tap(response => {
        // Lưu vào cache
        this.cache[url] = response;
      }),
      catchError(error => {
        console.error('Lỗi khi lấy danh sách loại nhân viên:', error);
        return of({ error: true, message: 'Lỗi khi lấy danh sách loại nhân viên', data: null });
      })
    );
  }

  // Thêm loại nhân viên mới - sử dụng API endpoint
  addStaffType(staffType: { name: string }): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${environment.apiUrl}/api/staff-types`, staffType).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error('Lỗi khi thêm loại nhân viên:', error);
        return of({ error: true, message: 'Lỗi khi thêm loại nhân viên', data: null });
      })
    );
  }

  // Cập nhật loại nhân viên
  updateStaffType(id: number, staffType: { name: string }): Observable<ApiResponse<any>> {
    return this.http.put<ApiResponse<any>>(`${environment.apiUrl}/api/staff-types/${id}`, staffType).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error('Lỗi khi cập nhật loại nhân viên:', error);
        return of({ error: true, message: 'Lỗi khi cập nhật loại nhân viên', data: null });
      })
    );
  }

  // Xóa loại nhân viên
  deleteStaffType(id: number): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${environment.apiUrl}/api/staff-types/${id}`).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error('Lỗi khi xóa loại nhân viên:', error);
        return of({ error: true, message: 'Lỗi khi xóa loại nhân viên', data: null });
      })
    );
  }

  // Xóa cache
  clearCache(): void {
    this.cache = {};
  }
}
