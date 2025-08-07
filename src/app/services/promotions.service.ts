import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { Promotion } from '../models/promotions';
import { environment } from '../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class PromotionsService {
    private apiUrl = `${environment.apiUrl}/api/promotions`;
    private cache: { [key: string]: any } = {};

    constructor(private http: HttpClient) { }

    // Get all promotions with pagination
    getPromotionsList(page: number = 1): Observable<any> {
        const cacheKey = `promotions_list_page_${page}`;

        if (this.cache[cacheKey]) {
            console.log('📦 Returning cached promotions for page:', page);
            return of(this.cache[cacheKey]);
        }

        const url = `${this.apiUrl}?page=${page}`;
        return this.http.get<any>(url).pipe(
            tap(response => {
                console.log('💾 Caching promotions for page:', page);
                this.cache[cacheKey] = response;
            }),
            catchError(this.handleError)
        );
    }

    // Get all promotions (no pagination)
    getAllPromotions(): Observable<any> {
        return this.http.get<any>(this.apiUrl).pipe(
            catchError(this.handleError)
        );
    }

    // Get promotion by ID
    getPromotionById(id: number): Observable<Promotion> {
        const url = `${this.apiUrl}/${id}`;
        return this.http.get<Promotion>(url).pipe(
            catchError(this.handleError)
        );
    }

    // Add new promotion
    addPromotion(promotionData: FormData): Observable<any> {
        this.clearCache();
        return this.http.post<any>(this.apiUrl, promotionData).pipe(
            tap(() => {
                console.log('🗑️ Cache cleared after adding promotion');
                this.clearCache();
            }),
            catchError(this.handleError)
        );
    }

    // Update promotion
    updatePromotion(id: number, promotionData: FormData): Observable<any> {
        this.clearCache();
        const url = `${this.apiUrl}/${id}`;

        // Laravel yêu cầu method POST với _method=PUT cho FormData
        promotionData.append('_method', 'PUT');

        return this.http.post<any>(url, promotionData).pipe(
            tap(() => {
                console.log('🗑️ Cache cleared after updating promotion');
                this.clearCache();
            }),
            catchError(this.handleError)
        );
    }

    // Delete promotion
    delete(id: string): Observable<any> {
        this.clearCache();
        const url = `${this.apiUrl}/${id}`;
        return this.http.delete<any>(url).pipe(
            tap(() => {
                console.log('🗑️ Cache cleared after deleting promotion');
                this.clearCache();
            }),
            catchError(this.handleError)
        );
    }

    // Clear cache
    clearCache(): void {
        this.cache = {};
        console.log('🧹 Promotions cache cleared');
    }

    // Handle errors
    private handleError(error: HttpErrorResponse) {
        let errorMessage = 'Có lỗi xảy ra!';

        if (error.error instanceof ErrorEvent) {
            errorMessage = `Lỗi: ${error.error.message}`;
        } else {
            if (error.status === 0) {
                errorMessage = 'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.';
            } else if (error.status === 404) {
                errorMessage = 'Không tìm thấy khuyến mãi này.';
            } else if (error.status === 422) {
                errorMessage = 'Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.';
            } else if (error.status === 500) {
                errorMessage = 'Lỗi server. Vui lòng thử lại sau.';
            }
        }

        console.error('Error:', error);
        return throwError(() => new Error(errorMessage));
    }
}
