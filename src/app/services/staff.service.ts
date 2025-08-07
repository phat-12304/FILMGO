// staff.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export interface Ticket {
    id: string;
    customerName: string;
    movieName: string;
    showtime: string;
    seatNumber: string;
    status: 'pending' | 'verified' | 'cancelled';
    ticketCode: string;
    verifiedAt?: string;
    verifiedBy?: string;
}

export interface StaffDashboardStats {
    pendingTicketsCount: number;
    verifiedTicketsCount: number;
    onlineStaffCount: number;
    todayRevenue: number;
}

export interface TicketVerificationResult {
    isValid: boolean;
    message: string;
    ticket?: Ticket;
    error?: string;
}

@Injectable({
    providedIn: 'root'
})
export class StaffService {
    private apiUrl = environment.apiUrl;

    constructor(private http: HttpClient) { }

    /**
     * Lấy thống kê dashboard cho staff
     */
    getDashboardStats(): Observable<StaffDashboardStats> {
        return this.http.get<StaffDashboardStats>(`${this.apiUrl}/staff/dashboard/stats`);
    }

    /**
     * Lấy danh sách vé chờ soát
     */
    getPendingTickets(): Observable<Ticket[]> {
        return this.http.get<Ticket[]>(`${this.apiUrl}/staff/tickets/pending`);
    }

    /**
     * Lấy danh sách vé đã soát
     */
    getVerifiedTickets(): Observable<Ticket[]> {
        return this.http.get<Ticket[]>(`${this.apiUrl}/staff/tickets/verified`);
    }

    /**
     * Lấy danh sách vé gần đây
     */
    getRecentTickets(limit: number = 10): Observable<Ticket[]> {
        return this.http.get<Ticket[]>(`${this.apiUrl}/staff/tickets/recent?limit=${limit}`);
    }

    /**
     * Soát vé theo mã vé - API quét QR
     */
    verifyTicket(ticketCode: string): Observable<TicketVerificationResult> {
        return this.http.post<TicketVerificationResult>(`${environment.apiUrl}/api/check-ticket`, {
            code: ticketCode
        });
    }

    /**
     * Lấy thông tin chi tiết vé
     */
    getTicketDetails(ticketCode: string): Observable<Ticket> {
        return this.http.get<Ticket>(`${this.apiUrl}/staff/tickets/${ticketCode}`);
    }

    /**
     * Hủy vé (nếu cần)
     */
    cancelTicket(ticketCode: string, reason: string): Observable<{ success: boolean; message: string }> {
        return this.http.post<{ success: boolean; message: string }>(`${this.apiUrl}/staff/tickets/cancel`, {
            ticketCode,
            reason
        });
    }

    /**
     * Lấy lịch sử soát vé của staff hiện tại
     */
    getVerificationHistory(): Observable<Ticket[]> {
        return this.http.get<Ticket[]>(`${this.apiUrl}/staff/verification-history`);
    }

    /**
     * Cập nhật trạng thái online/offline của staff
     */
    updateStaffStatus(isOnline: boolean): Observable<{ success: boolean }> {
        return this.http.post<{ success: boolean }>(`${this.apiUrl}/staff/status`, {
            isOnline
        });
    }

    /**
     * Lấy thông tin staff hiện tại
     */
    getCurrentStaffInfo(): Observable<{
        id: string;
        name: string;
        email: string;
        role: string;
        isOnline: boolean;
        lastActivity: string;
    }> {
        return this.http.get<{
            id: string;
            name: string;
            email: string;
            role: string;
            isOnline: boolean;
            lastActivity: string;
        }>(`${this.apiUrl}/staff/profile`);
    }

    /**
     * Tìm kiếm vé theo nhiều tiêu chí
     */
    searchTickets(params: {
        customerName?: string;
        movieName?: string;
        showtime?: string;
        status?: string;
        dateFrom?: string;
        dateTo?: string;
    }): Observable<Ticket[]> {
        const queryParams = new URLSearchParams();

        Object.entries(params).forEach(([key, value]) => {
            if (value) {
                queryParams.append(key, value);
            }
        });

        return this.http.get<Ticket[]>(`${this.apiUrl}/staff/tickets/search?${queryParams.toString()}`);
    }

    /**
     * Xuất báo cáo vé đã soát
     */
    exportVerificationReport(dateFrom: string, dateTo: string): Observable<Blob> {
        return this.http.get(`${this.apiUrl}/staff/reports/verification?dateFrom=${dateFrom}&dateTo=${dateTo}`, {
            responseType: 'blob'
        });
    }

    /**
     * Lấy danh sách tất cả các vé từ API get-tickets
     */
    getAllTickets(): Observable<{tickets: Ticket[], pending: number, checked: number}> {
        return this.http.get<{
            error: boolean;
            message: string;
            data: {
                tickets: any[];
                pending: number;
                checked: number;
            }
        }>(`${environment.apiUrl}/api/get-tickets`).pipe(
            map(response => {
                if (response.error === false && response.data) {
                    const mappedTickets = response.data.tickets.map((item: any, index: number) => ({
                        id: `ticket_${index + 1}`,
                        ticketCode: `VE${String(index + 1).padStart(6, '0')}`,
                        customerName: item.ticket.username,
                        movieName: item.showtime.movie,
                        showtime: new Date(item.showtime.datetime).toLocaleString('vi-VN'),
                        seatNumber: item.showtime.room,
                        status: 'pending' as 'pending' | 'verified' | 'cancelled',
                        verifiedAt: item.ticket.datetime,
                        verifiedBy: undefined
                    }));

                    return {
                        tickets: mappedTickets,
                        pending: response.data.pending,
                        checked: response.data.checked
                    };
                } else {
                    return {
                        tickets: [],
                        pending: 0,
                        checked: 0
                    };
                }
            })
        );
    }
}
