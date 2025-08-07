import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { MTicketHistoryResponse } from '../models/MTicketHistory';
import { tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private apiUrl = environment.apiUrl;
  public userDataChanged = new Subject<void>();

  constructor(private http: HttpClient) { }

  // Method để manually trigger user data change event
  triggerUserDataChange(): void {
    console.log('AuthService: Manually triggering userDataChanged event');
    this.userDataChanged.next();
  }

  getUserData(userId?: number): Observable<any> {
    const id = userId || 1; // Default to 1 if no userId provided
    return this.http.get(`${this.apiUrl}/api/users/${id}`, { withCredentials: true });
  }

  // Cập nhật thông tin user
  updateUserProfile(userId: number, userData: any): Observable<any> {
    const url = `${this.apiUrl}/api/users/${userId}`;
    return this.http.put(url, userData, { withCredentials: true }).pipe(
      tap(() => {
        this.userDataChanged.next();
      })
    );
  }

  // Đổi mật khẩu
  changePassword(userId: number, passwordData: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/api/users/${userId}/password`, passwordData, { withCredentials: true });
  }

  // Upload avatar - sử dụng API update user có sẵn
  uploadAvatar(userId: number, formData: FormData): Observable<any> {
    const url = `${this.apiUrl}/api/users/${userId}`;
    return this.http.post(url, formData, { withCredentials: true }).pipe(
      tap((response) => {
        console.log('AuthService: Avatar upload successful, emitting userDataChanged event');
        // Emit event when avatar is updated successfully
        this.userDataChanged.next();
      })
    );
  }

  // Lấy lịch sử mua vé với phân trang
  getTicketHistory(userId?: number, page: number = 1): Observable<MTicketHistoryResponse> {
    const id = userId || 1; // Default to 1 if no userId provided
    return this.http.get<MTicketHistoryResponse>(`${this.apiUrl}/api/ticket-history/${id}?page=${page}`, { withCredentials: true });
  }

  // Lấy chi tiết vé phim
  getTicketMovieDetail(ticketId: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/ticket-movie-detail/${ticketId}`, { withCredentials: true });
  }

  // Lấy chi tiết đơn mua đồ ăn
  getTicketFoodDetail(ticketId: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/ticket-food-detail/${ticketId}`, { withCredentials: true });
  }
  // cập nhật password
  resetPassword(email: string, newPass: string, confirmPass: string) {
    return this.http.post(`${this.apiUrl}/api/users/reset-password`,
      { email, new_password: newPass, confirm_password: confirmPass },
      { withCredentials: true }
    );
  }

  login(email: string, password: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/api/login`, { email, password }, { withCredentials: true });
  }

  getMe(): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/auth/me`, { withCredentials: true });
  }

  // Cập nhật phương thức logout
  logout(): Observable<any> {
    // Gọi API logout
    return this.http.post(`${this.apiUrl}/api/auth/logout`, {}, { withCredentials: true });
  }

  applyPromotionCode(voucherId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/api/auth/promo/${voucherId}`, null, { withCredentials: true });
  }

  getBill(): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/auth/bill`, { withCredentials: true });
  }

  // Phương thức gửi đánh giá
  submitRating(ratingData: { id_ticket: number, score: number, content: string }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/api/rating`, ratingData);
  }

  // Phương thức checkTicketRating không còn cần thiết vì đã có trường rating từ API trả về
  // Giữ lại để tương thích ngược trong trường hợp cần

}
