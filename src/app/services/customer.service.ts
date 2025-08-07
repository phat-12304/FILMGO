import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { User, ApiResponse, PaginatedResponse } from '../models/user.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CustomerService {
  private apiUrl = `${environment.apiUrl}/api/users`;
  private listApiUrl = `${environment.apiUrl}/user/list`;
  private customersCache: User[] | null = null;

  constructor(private http: HttpClient) { }

  getAllCustomers(forceReload: boolean = false): Observable<User[]> {
    if (this.customersCache && !forceReload) {
      const userOnlyCustomers = this.customersCache.filter(user => user.role === 'user');
      return of(userOnlyCustomers);
    }

    return this.http.get<User[]>(this.apiUrl).pipe(
      map(users => users.filter(user => user.role === 'user')),
      tap(users => this.customersCache = users),
      catchError(error => {
        console.error('Error fetching customers', error);
        return of([]);
      })
    );
  }

  getCustomersList(page: number = 1): Observable<any> {
    return this.http.get<any>(`${this.listApiUrl}?page=${page}`).pipe(
      map(response => {
        if (!response.error && response.data && response.data.data) {
          const filteredUsers = response.data.data.filter((user: User) => user.role === 'user');
          response.data.data = filteredUsers;
          const originalTotal = response.data.total;
          const adminCount = response.data.data.length - filteredUsers.length;
          response.data.total = Math.max(0, originalTotal - adminCount);
        }
        return response;
      }),
      catchError(error => {
        console.error('Lỗi khi tải danh sách khách hàng:', error);
        return throwError(() => error);
      })
    );
  }

  getCustomer(id: number): Observable<User | null> {
    return this.http.get<User>(`${this.apiUrl}/${id}`).pipe(
      map(user => user.role === 'user' ? user : null),
      catchError(error => {
        console.error(`Error fetching customer with id ${id}`, error);
        return of(null);
      })
    );
  }

  getCustomerDetail(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`).pipe(
      map(response => {
        let userData = null;

        // Trường hợp 1: Response có cấu trúc {error: false, data: {...}}
        if (response && response.error === false && response.data && response.data.id && response.data.role) {
          userData = response.data;
        }
        // Trường hợp 2: Response trực tiếp là user data
        else if (response && response.id && response.role) {
          userData = response;
        }
        // Trường hợp 3: Response có cấu trúc khác
        else if (response && response.data) {
          userData = response.data;
        }

        // Kiểm tra user data hợp lệ
        if (userData && userData.id && userData.name && userData.email) {
          // Kiểm tra role nếu có
          if (userData.role && userData.role !== 'user') {
            return {
              error: true,
              message: 'Không có quyền truy cập thông tin này',
              data: null
            };
          }

          return {
            error: false,
            message: 'Success',
            data: userData
          };
        } else {
          return {
            error: true,
            message: 'Không tìm thấy thông tin khách hàng',
            data: null
          };
        }
      }),
      catchError(error => {
        console.error(`Lỗi khi tải chi tiết khách hàng với id ${id}:`, error);
        return of({
          error: true,
          message: 'Không thể tải thông tin khách hàng',
          data: null
        });
      })
    );
  }

  clearCache(): void {
    this.customersCache = null;
  }
}
