import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ChatMessage {
  role: 'user' | 'bot';
  content: string;
}

export interface ChatHistoryResponse {
  data: ChatMessage[];
  message?: string;
  error?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ChatHistoryService {
  private apiUrl = `${environment.apiUrl}/api/chat-history`;

  constructor(private http: HttpClient) {}

  /**
   * Lấy lịch sử chat từ API
   */
  getChatHistory(): Observable<ChatHistoryResponse> {
    const token = this.getToken();
    const headers = this.createHeaders(token);

    return this.http.get<ChatHistoryResponse>(this.apiUrl, { headers });
  }

  /**
   * Lưu tin nhắn mới vào API
   */
  saveMessage(role: 'user' | 'bot', content: string): Observable<any> {
    const token = this.getToken();
    const headers = this.createHeaders(token);
    // Map role từ frontend sang backend
    const backendRole = role === 'user' ? 'user' : 'model';
    const payload = { role: backendRole, content };

    return this.http.post<any>(this.apiUrl, payload, { headers });
  }

  /**
   * Xóa lịch sử chat
   */
  clearChatHistory(): Observable<any> {
    const token = this.getToken();
    const headers = this.createHeaders(token);

    return this.http.delete<any>(this.apiUrl, { headers });
  }

  /**
   * Lấy token từ localStorage
   */
  private getToken(): string | null {
    if (typeof window === 'undefined') {
      return null;
    }
    return localStorage.getItem('token') ||
           localStorage.getItem('access_token') ||
           localStorage.getItem('auth_token');
  }

  /**
   * Tạo headers với token
   */
  private createHeaders(token: string | null): HttpHeaders {
    let headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });

    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }

    return headers;
  }
}
