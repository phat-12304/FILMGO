import { Injectable, Injector } from "@angular/core";
import BaseService from "./base.service";
import { Observable } from "rxjs";

export class PaymentVnpayRequest {
    language: string = 'vn';
    bankCode: string = 'NCB';
    total: number;
    id_promotion: number;
    id_showtime: number;
    id_user: number;
    options: any

    constructor(total: number, id_promotion: number, id_showtime: number, id_user: number, options?: any) {
        this.total = total;
        this.id_promotion = id_promotion;
        this.id_showtime = id_showtime;
        this.id_user = id_user;
        if (options) {
            this.options = options;
        }
    }
}

@Injectable ({
    providedIn: 'root'
})
export class PaymentService extends BaseService<any> {
    constructor(injector: Injector) {
        super(injector);
    }

    public createPaymentVnpayRequest(name_payment_method: string): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/api/auth/${name_payment_method}`, {
            withCredentials: true,
        });
    }
}
