import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private apiUrl = `${environment.apiUrl}/api/tickets-with-user`;

  constructor(private http: HttpClient) {}

  // Lấy danh sách đơn hàng
  getOrders(): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl);
  }

  // Xoá đơn hàng theo ticket_id
  deleteOrder(ticket_id: number): Observable<any> {
    const url = `${this.apiUrl}/${ticket_id}`;
    return this.http.delete<any>(url);
  }
}
