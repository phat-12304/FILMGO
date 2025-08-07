import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { Milestone, MilestoneApiResponse } from '../models/milestone';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class MilestonesService {
  private apiUrl = `${environment.apiUrl}/api/milestone`;
  private milestonesCache: Milestone[] | null = null;

  constructor(private http: HttpClient) { }

  /**
   * Lấy danh sách milestones với phân trang từ BE
   */
  getMilestonesList(page: number = 1): Observable<any> {
    const url = page === 1 ? this.apiUrl : `${this.apiUrl}?page=${page}`;
    console.log('🔄 Gọi API danh sách milestones:', url);

    return this.http.get<any>(url).pipe(
      catchError((error) => {
        console.error('❌ Lỗi khi gọi API danh sách milestones:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Lấy tất cả milestones
   */
  getAllMilestones(forceReload: boolean = false): Observable<Milestone[]> {
    if (this.milestonesCache && !forceReload) {
      return of(this.milestonesCache);
    }

    return this.http.get<MilestoneApiResponse>(this.apiUrl).pipe(
      map(response => {
        if (response && response.data && Array.isArray(response.data)) {
          return response.data;
        }
        // Fallback: nếu API trả về trực tiếp array
        if (Array.isArray(response)) {
          return response as Milestone[];
        }
        return [];
      }),
      tap(milestones => this.milestonesCache = milestones),
      catchError(error => {
        console.error('Error fetching milestones', error);
        return of([]);
      })
    );
  }

  /**
   * Lấy milestone theo ID
   */
  getMilestone(id: number): Observable<Milestone | null> {
    return this.http.get<Milestone>(`${this.apiUrl}/${id}`).pipe(
      catchError(error => {
        console.error(`Error fetching milestone with id ${id}`, error);
        return of(null);
      })
    );
  }

  /**
   * Tạo mới milestone
   */
  addMilestone(milestone: { name: string; number: number }): Observable<any> {
    return this.http.post<any>(this.apiUrl, milestone).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error('Error creating milestone', error);
        return of({ error: true, message: 'Không thể tạo milestone mới' });
      })
    );
  }

  /**
   * Cập nhật milestone
   */
  updateMilestone(id: number, milestone: { name: string; number: number }): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, milestone).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error(`Error updating milestone with id ${id}`, error);
        return of({ error: true, message: 'Không thể cập nhật milestone' });
      })
    );
  }

  /**
   * Xóa milestone theo ID
   */
  deleteMilestone(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`).pipe(
      tap(() => this.clearCache()),
      catchError(error => {
        console.error(`Error deleting milestone with id ${id}`, error);
        return of({ error: true, message: 'Không thể xóa milestone này' });
      })
    );
  }

  clearCache(): void {
    this.milestonesCache = null;
  }
}