import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  Page,
  PageResponse,
  PageListResponse,
  PageUpdateRequest,
  PageCreateRequest,
  ImageUploadResponse
} from '../models/about-page.model';

@Injectable({
  providedIn: 'root'
})
export class AboutPageService {
  private readonly apiUrl = `${environment.apiUrl}/api/pages`;

  constructor(private http: HttpClient) { }

  getPage(id: number): Observable<PageResponse> {
    return this.http.get<PageResponse>(`${this.apiUrl}/${id}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  getPageByName(name: string): Observable<PageResponse> {
    return this.http.get<PageResponse>(`${this.apiUrl}/show/${name}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  getAllPages(): Observable<PageListResponse> {
    return this.http.get<PageListResponse>(`${this.apiUrl}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  updatePage(id: number, data: PageUpdateRequest): Observable<PageResponse> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });

    return this.http.put<PageResponse>(`${this.apiUrl}/${id}`, data, { headers })
      .pipe(
        catchError(this.handleError)
      );
  }

  createPage(data: PageCreateRequest): Observable<PageResponse> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });

    return this.http.post<PageResponse>(`${this.apiUrl}`, data, { headers })
      .pipe(
        catchError(this.handleError)
      );
  }

  uploadImage(file: File, name: string): Observable<ImageUploadResponse> {
    const formData = new FormData();
    formData.append('upload', file);
    formData.append('name', name);

    return this.http.post<ImageUploadResponse>(`${this.apiUrl}/upload-image`, formData)
      .pipe(
        catchError(this.handleError)
      );
  }

  private handleError(error: any): Observable<never> {
    let errorMessage = 'Đã xảy ra lỗi không xác định';

    if (error.error instanceof ErrorEvent) {
      errorMessage = `Lỗi: ${error.error.message}`;
    } else {
      errorMessage = error.error?.message || `Lỗi server: ${error.status} - ${error.statusText}`;
    }

    console.error('API Error:', error);
    return throwError(() => new Error(errorMessage));
  }
}
