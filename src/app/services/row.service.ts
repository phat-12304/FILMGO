import { Injectable, Injector } from "@angular/core";
import BaseService from "./base.service";
import { Observable } from "rxjs";

@Injectable({
    providedIn: 'root'
})
export class RowService extends BaseService<any> {
    constructor(injector: Injector) {
        super(injector);
    }

    public getRowsByCinemaId(id_cinema: number): Observable<any> {
        return this.http.get<any>(`${this.apiUrl}/rows/${id_cinema}`);
    }

    public getRowById(id_row: number): Observable<any> {
        return this.http.get<any>(`${this.apiUrl}/rows/${id_row}`);
    }
}