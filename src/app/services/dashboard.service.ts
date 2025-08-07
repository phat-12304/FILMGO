import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { RevenueResponse, MovieRevenueResponse } from '../models/dashboard';
import { environment } from '../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class DashboardService {
    private apiUrl = environment.apiUrl;

    constructor(private http: HttpClient) { }

    getRevenue(date: string): Observable<RevenueResponse> {
        return this.http.get<RevenueResponse>(`${this.apiUrl}/api/tickets/revenue/${date}`);
    }

    getMovieRevenue(date: string): Observable<MovieRevenueResponse> {
        return this.http.get<MovieRevenueResponse>(`${this.apiUrl}/api/tickets/revenue/movie/${date}`);
    }

    getPreviousMonthRevenue(date: string): Observable<RevenueResponse> {
        // Tính toán tháng trước
        const [year, month] = date.split('-');
        let prevMonth = parseInt(month) - 1;
        let prevYear = parseInt(year);

        if (prevMonth === 0) {
            prevMonth = 12;
            prevYear--;
        }

        const prevDate = `${prevYear}-${prevMonth.toString().padStart(2, '0')}`;
        return this.http.get<RevenueResponse>(`${this.apiUrl}/api/tickets/revenue/${prevDate}`);
    }
}
