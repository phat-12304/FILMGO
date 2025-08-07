import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError } from 'rxjs';
import { map, tap, catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export interface SeatType {
    id: number;
    seat_name: string;
}

export interface TicketType {
    id: number;
    target_group: string;
    id_type: number;
    seat_types: SeatType;
    created_at?: string | null;
    updated_at?: string | null;
}

export interface CreateTicketTypeDTO {
    target_group: string;
    id_type: number;
    seat_types: SeatType;
}

export interface UpdateTicketTypeDTO {
    target_group: string;
    id_type: number;
    seat_types: SeatType;
}

export interface ApiResponse<T> {
    data?: T;
    error?: boolean;
    message?: string;
    status?: number;
}

@Injectable({
    providedIn: 'root'
})
export class TicketTypesService {
    private apiUrl = `${environment.apiUrl}/api/ticket-types`;
    private listApiUrl = `${environment.apiUrl}/tickets-type/list`;
    private ticketTypesSubject = new BehaviorSubject<TicketType[]>([]);
    private cachedTicketTypes: TicketType[] = [];
    private cacheTimeout: any;

    constructor(private http: HttpClient) { }

    getAllTicketTypes(forceReload: boolean = false): Observable<TicketType[]> {
        if (this.ticketTypesSubject.value.length > 0 && !forceReload) {
            return this.ticketTypesSubject.asObservable();
        }

        return this.http.get<TicketType[]>(this.apiUrl).pipe(
            tap((ticketTypes) => {
                this.cachedTicketTypes = ticketTypes;
                this.ticketTypesSubject.next(ticketTypes);
                this.setCacheTimeout();
            })
        );
    }

    getTicketTypeById(id: number): Observable<TicketType | undefined> {
        return this.getAllTicketTypes().pipe(
            map(ticketTypes => ticketTypes.find(type => type.id === id))
        );
    }

    createTicketType(ticketType: CreateTicketTypeDTO): Observable<ApiResponse<TicketType>> {
        return this.http.post<ApiResponse<TicketType>>(this.apiUrl, ticketType);
    }

    updateTicketType(id: number, ticketType: UpdateTicketTypeDTO): Observable<ApiResponse<TicketType>> {
        return this.http.put<ApiResponse<TicketType>>(`${this.apiUrl}/${id}`, ticketType);
    }

    deleteTicketType(id: number): Observable<ApiResponse<any>> {
        return this.http.delete<ApiResponse<any>>(`${this.apiUrl}/${id}`);
    }

    clearCache(): void {
        if (this.cacheTimeout) {
            clearTimeout(this.cacheTimeout);
        }
        this.cachedTicketTypes = [];
        this.ticketTypesSubject.next([]);
    }

    private setCacheTimeout(): void {
        if (this.cacheTimeout) {
            clearTimeout(this.cacheTimeout);
        }
        this.cacheTimeout = setTimeout(() => {
            this.clearCache();
        }, 5 * 60 * 1000); // 5 minutes
    }

    // Lấy danh sách loại vé với phân trang
    getTicketTypesList(page: number = 1, forceReload: boolean = false): Observable<any> {
        const url = `${this.listApiUrl}?page=${page}`;

        console.log('🌐 Calling Ticket Types API:', url);

        return this.http.get<any>(url).pipe(
            catchError((error) => {
                console.error('🚨 Ticket Types API Error:', error);
                return throwError(() => error);
            })
        );
    }
}
