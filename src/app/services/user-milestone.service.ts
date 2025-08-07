import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { Milestone } from '../models/milestone';
import { environment } from '../../environments/environment';

export interface UserMilestoneData {
  currentMilestone: Milestone | null;
  nextMilestone: Milestone | null;
  currentLevel: string;
  progressPercentage: number;
  pointsToNext: number;
}

@Injectable({
  providedIn: 'root',
})
export class UserMilestoneService {
  private apiUrl = `${environment.apiUrl}/api/milestone`;
  private milestonesCache: Milestone[] | null = null;

  constructor(private http: HttpClient) { }

  /**
   * Lấy tất cả milestones từ API
   */
  getAllMilestones(): Observable<Milestone[]> {
    if (this.milestonesCache) {
      return of(this.milestonesCache);
    }

    return this.http.get<any>(this.apiUrl).pipe(
      map(response => {
        // Kiểm tra nếu API trả về trực tiếp array
        if (Array.isArray(response)) {
          const milestones = response as Milestone[];
          this.milestonesCache = milestones.sort((a, b) => Number(a.number) - Number(b.number));
          return this.milestonesCache;
        }

        // Kiểm tra nếu có data wrapper
        if (response && response.data && Array.isArray(response.data)) {
          const milestones = response.data as Milestone[];
          this.milestonesCache = milestones.sort((a, b) => Number(a.number) - Number(b.number));
          return this.milestonesCache;
        }

        return [];
      }),
      catchError(error => {
        console.error('Error fetching milestones:', error);
        return of([]);
      })
    );
  }

  /**
   * Tính toán thông tin milestone cho user dựa trên điểm hiện tại
   */
  getUserMilestoneData(userPoints: number): Observable<UserMilestoneData> {
    return this.getAllMilestones().pipe(
      map(milestones => {
        if (milestones.length === 0) {
          // Fallback về system cũ nếu không có milestone
          return {
            currentMilestone: null,
            nextMilestone: null,
            currentLevel: 'Thành viên',
            progressPercentage: Math.min((userPoints / 1000) * 100, 100),
            pointsToNext: Math.max(1000 - userPoints, 0)
          };
        }

        // Sắp xếp milestones theo số điểm tăng dần
        const sortedMilestones = milestones.sort((a, b) => Number(a.number) - Number(b.number));

        // Tìm milestone hiện tại (milestone cao nhất mà user đã đạt được)
        let currentMilestone: Milestone | null = null;
        let nextMilestone: Milestone | null = null;

        for (let i = 0; i < sortedMilestones.length; i++) {
          if (userPoints >= Number(sortedMilestones[i].number)) {
            currentMilestone = sortedMilestones[i];
          } else {
            nextMilestone = sortedMilestones[i];
            break;
          }
        }

        // Nếu user chưa đạt milestone nào, milestone đầu tiên sẽ là next
        if (!currentMilestone && sortedMilestones.length > 0) {
          nextMilestone = sortedMilestones[0];
        }

        // Tính progress percentage
        let progressPercentage = 0;
        let pointsToNext = 0;

        if (nextMilestone) {
          const startPoints = currentMilestone ? Number(currentMilestone.number) : 0;
          const endPoints = Number(nextMilestone.number);
          const currentProgress = userPoints - startPoints;
          const totalProgress = endPoints - startPoints;

          progressPercentage = Math.min((currentProgress / totalProgress) * 100, 100);
          pointsToNext = Math.max(endPoints - userPoints, 0);
        } else {
          // User đã đạt milestone cao nhất
          progressPercentage = 100;
          pointsToNext = 0;
        }

        return {
          currentMilestone,
          nextMilestone,
          currentLevel: currentMilestone ? currentMilestone.name : 'Thành viên mới',
          progressPercentage,
          pointsToNext
        };
      })
    );
  }

  /**
   * Clear cache khi cần refresh data
   */
  clearCache(): void {
    this.milestonesCache = null;
  }
}
