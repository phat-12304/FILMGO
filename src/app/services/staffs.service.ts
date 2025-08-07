import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, tap, map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { Staff } from '../models/staff';

interface ApiResponse<T> {
  error: boolean;
  message: string;
  data: T;
}

@Injectable({
  providedIn: 'root'
})
export class StaffsService {
  // Sử dụng cả baseUrl và apiUrl cho các endpoint khác nhau
  private baseUrl = environment.apiUrl;
  private apiUrl = environment.apiUrl;
  private http = inject(HttpClient);
  private cache: any = {};

  // Lấy danh sách nhân viên với phân trang - sử dụng endpoint không có /api prefix
  getStaffsList(page: number = 1): Observable<ApiResponse<any>> {
    const url = `${this.baseUrl}/staffs/list?page=${page}`;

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
        console.error('Lỗi khi lấy danh sách nhân viên:', error);
        return of({ error: true, message: 'Lỗi khi lấy danh sách nhân viên', data: null });
      })
    );
  }

  // Thêm nhân viên mới - sử dụng endpoint API chính thống
  addStaff(staff: Partial<Staff>): Observable<ApiResponse<any>> {
    const formData = new FormData();
    formData.append('name', String(staff.name || ''));
    formData.append('email', String(staff.email || ''));
    formData.append('password', String(staff.password || ''));
    formData.append('confirm_password', String(staff.confirm_password || ''));
    formData.append('id_type', String(staff.id_type ?? '1'));

    const url = `${this.apiUrl}/users`;
    console.log('URL FE đang gọi:', url);

    return this.http.post<ApiResponse<any>>(url, formData, { observe: 'response' }).pipe(
      map(res => res.body as ApiResponse<any>),
      tap((body) => {
        console.log('Body:', body);
        this.clearCache();
      }),
      catchError(error => {
        console.error('Lỗi khi thêm nhân viên:', error);
        return of({ error: true, message: 'Lỗi khi thêm nhân viên', data: null });
      })
    );
  }

  // Cập nhật nhân viên - sử dụng endpoint API chính thống
  updateStaff(id: number, staff: Partial<Staff>): Observable<ApiResponse<any>> {
    const formData = new FormData();
    formData.append('name', staff.name || '');
    formData.append('email', staff.email || '');
    formData.append('birthday', staff.birthday || '');
    formData.append('id_type', staff.id_type?.toString() || '1');
    formData.append('_method', 'PUT'); // Laravel yêu cầu _method cho PUT requests
    formData.append('phone', staff.phone || '');
    formData.append('point', staff.point?.toString() || '0');
    if (staff.image) {
      formData.append('image', staff.image);
    }
    console.log('Data gửi lên cho cập nhật:', {
      name: staff.name,
      email: staff.email,
      birthday: staff.birthday,
      id_type: staff.id_type,
      phone: staff.phone || '',
      point: staff.point || 0,
      image: staff.image ? 'Có ảnh' : 'Không có ảnh',
      _method: 'PUT'
    });
    // Sử dụng đúng endpoint /users thay vì /staffs
    return this.http.post<ApiResponse<any>>(`${this.apiUrl}/api/users/${id}`, formData).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error('Lỗi khi cập nhật nhân viên:', error);
        return of({ error: true, message: 'Lỗi khi cập nhật nhân viên', data: null });
      })
    );
  }

  // Xóa nhân viên - sử dụng endpoint API chính thống
  deleteStaff(id: number): Observable<ApiResponse<any>> {
    const formData = new FormData();
    formData.append('_method', 'DELETE'); // Laravel yêu cầu _method cho DELETE requests

    // Sửa URL endpoint để sử dụng API chính thống
    return this.http.post<ApiResponse<any>>(`${this.apiUrl}/staffs/${id}`, formData).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error('Lỗi khi xóa nhân viên:', error);
        return of({ error: true, message: 'Lỗi khi xóa nhân viên', data: null });
      })
    );
  }

  // Xóa cache
  clearCache(): void {
    this.cache = {};
  }
}
