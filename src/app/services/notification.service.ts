import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface NotificationDto {
    user_name: string;
    avatar: string;
    message: string;
    time: string;
    exact_time: string;
}

export interface NotificationApiResponse {
    error: boolean;
    message: string;
    data: NotificationDto[];
}

@Injectable({
    providedIn: 'root'
})
export class NotificationService {
    private readonly apiUrl = `${environment.apiUrl}/api/notifications`;

    constructor(private http: HttpClient) { }

    getNotifications(): Observable<NotificationApiResponse> {
        return this.http.get<NotificationApiResponse>(this.apiUrl);
    }
} 