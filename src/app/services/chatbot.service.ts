import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ChatbotService {
  private apiUrl = `${environment.apiUrl}/api/chatbox`;
  private historyUrl = `${environment.apiUrl}/api/chat-history`;

  constructor(private http: HttpClient) {}

  sendMessage(message: string, option: string = ''): Observable<any> {
    return this.http.post<any>(this.apiUrl, { message, option }, { withCredentials: true });
  }

  getChatHistory(): Observable<any> {
    return this.http.get<any>(this.historyUrl, { withCredentials: true });
  }
}
