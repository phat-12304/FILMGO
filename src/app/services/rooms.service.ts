import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { Room, SeatRow } from '../models/rooms';

interface ApiResponse<T> {
  error: boolean;
  message: string;
  data: T;
}

@Injectable({
  providedIn: 'root'
})
export class RoomsService {
  private apiUrl = `${environment.apiUrl}/api`;
  private listApiUrl = `${environment.apiUrl}/rooms/list`;

  constructor(private http: HttpClient) { }

  // Lấy danh sách phòng
  getRooms(): Observable<ApiResponse<Room[]>> {
    return this.http.get<ApiResponse<Room[]>>(`${this.apiUrl}/rooms`);
  }

  // Lấy danh sách phòng với phân trang
  getRoomsList(page: number = 1): Observable<any> {
    const url = `${this.listApiUrl}?page=${page}`;

    console.log('🌐 Calling API:', url);

    return this.http.get<any>(url).pipe(
      catchError((error) => {
        console.error('🚨 API Error:', error);
        return throwError(() => error);
      })
    );
  }

  // Lấy thông tin phòng theo ID
  getRoomById(id: number): Observable<ApiResponse<Room>> {
    return this.http.get<ApiResponse<Room>>(`${this.apiUrl}/rooms/${id}`);
  }

  // Lấy danh sách ghế theo phòng
  getSeatsByRoomId(roomId: number): Observable<ApiResponse<SeatRow[]>> {
    return this.http.get<ApiResponse<SeatRow[]>>(`${this.apiUrl}/rooms/${roomId}/seats`);
  }

  // Thêm hàng mới
  addRow(roomId: number, data: any): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.apiUrl}/rows`, { ...data, id_room: roomId });
  }

  // Thêm ghế mới
  addSeat(rowId: number, data: any): Observable<ApiResponse<any>> {
    const seatData = {
      ...data,
      id_row: rowId
    };
    return this.http.post<ApiResponse<any>>(`${this.apiUrl}/seats`, seatData);
  }

  // Thêm nhiều ghế cùng lúc
  addMultipleSeats(rowId: number, data: any): Observable<ApiResponse<any>> {
    const seatData = {
      ...data,
      id_row: rowId
    };
    return this.http.post<ApiResponse<any>>(`${this.apiUrl}/seats`, seatData);
  }

  // Xóa ghế
  deleteSeat(seatId: number): Observable<ApiResponse<any>> {
    const options = {
      body: { force: true }
    };
    return this.http.delete<ApiResponse<any>>(`${this.apiUrl}/seats/${seatId}`, options);
  }

  // Xóa hàng
  deleteRow(rowId: number): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.apiUrl}/rows/${rowId}`);
  }

  // Cập nhật thông tin phòng
  updateRoom(id: number, data: any): Observable<ApiResponse<any>> {
    return this.http.put<ApiResponse<any>>(`${this.apiUrl}/rooms/${id}`, data);
  }

  // Thêm phòng mới
  addRoom(data: any): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.apiUrl}/rooms`, data);
  }

  // Xóa phòng
  deleteRoom(id: number): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.apiUrl}/rooms/${id}`);
  }

  clearCache() {
    // Implementation of cache clearing if needed
  }
}
