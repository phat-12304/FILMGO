import { Observable } from "rxjs";
import BaseService from "./base.service";
import { Injectable, Injector } from "@angular/core";


@Injectable({
    providedIn: 'root'
})
export class SeatService extends BaseService<any> {
    constructor(injector: Injector) {
        super(injector);
    }

    public getSeatsByShowtimeId(id_showtime: number): Observable<any> {
        return this.http.get<any>(`${this.apiUrl}/seats/${id_showtime}`);
    }

    public updateSeatStatus(id_showtime: number, id_seat: number, status: string): Observable<any> {
        return this.http.put<any>(`${this.apiUrl}/seats/${id_showtime}/${id_seat}`, { status });
    }

    public getSeatById(id_seat: number): Observable<any> {
        return this.http.get<any>(`${this.apiUrl}/seats/${id_seat}`);
    }
}