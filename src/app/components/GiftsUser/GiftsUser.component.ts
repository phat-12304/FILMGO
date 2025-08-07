import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { UserSidebarComponent } from '../shared/user-sidebar/user-sidebar.component';
import { AuthService } from '../../services/auth.service';
import { MUserData } from '../../models/MUserData';
import { UserMilestoneService, UserMilestoneData } from '../../services/user-milestone.service';
import { MilestonesService } from '../../services/milestones.service';
import { Milestone } from '../../models/milestone';
import { GiftsService } from '../../services/gifts.service';

@Component({
  selector: 'app-GiftsUser',
  templateUrl: './GiftsUser.component.html',
  styleUrls: ['./GiftsUser.component.css'],
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    UserSidebarComponent
  ]
})
export class GiftsUserComponent implements OnInit {
  getUserData: MUserData | null = null;
  isLoading: boolean = true;
  error: string | null = null;
  avatarUpdateSuccess: string | null = null;
  selectedFile: File | null = null;
  previewUrl: string | null = null;
  isUploadingAvatar: boolean = false;
  milestoneData: UserMilestoneData | null = null;
  milestones: Milestone[] = [];
  giftHistory: any[] = [];
  isLoadingGifts: boolean = false;
  giftError: string | null = null;

  constructor(
    private authService: AuthService,
    private userMilestoneService: UserMilestoneService,
    private milestonesService: MilestonesService,
    private giftsService: GiftsService
  ) { }

  ngOnInit() {
    this.loadUserData();
    this.loadMilestones();
  }

  loadUserData(): void {
    this.isLoading = true;
    this.error = null;

    this.authService.getMe().subscribe({
      next: (response) => {
        if (response && response.data) {
          this.getUserData = response.data as MUserData;
          localStorage.setItem('user', JSON.stringify(response.data));
          this.loadMilestoneData();
          this.loadGiftHistory();
        } else {
          this.error = 'Không thể tải dữ liệu người dùng';
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading user data:', error);
        this.error = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
        this.isLoading = false;
      }
    });
  }

  loadMilestones(): void {
    this.milestonesService.getAllMilestones().subscribe({
      next: (milestones) => {
        this.milestones = milestones.sort((a, b) => a.number - b.number);
      },
      error: (error) => {
        console.error('Error loading milestones:', error);
        this.milestones = [];
      }
    });
  }

  loadMilestoneData(): void {
    if (!this.getUserData?.point) {
      return;
    }

    this.userMilestoneService.getUserMilestoneData(this.getUserData.point).subscribe({
      next: (data) => {
        this.milestoneData = data;
      },
      error: (error) => {
        console.error('Error loading milestone data:', error);
        this.milestoneData = {
          currentMilestone: null,
          nextMilestone: null,
          currentLevel: 'Thành viên',
          progressPercentage: Math.min(((this.getUserData?.point || 0) / 1000) * 100, 100),
          pointsToNext: Math.max(1000 - (this.getUserData?.point || 0), 0)
        };
      }
    });
  }

  loadGiftHistory(): void {
    if (!this.getUserData?.id) {
      return;
    }

    this.isLoadingGifts = true;
    this.giftError = null;

    this.giftsService.getUserGiftHistory(this.getUserData.id).subscribe({
      next: (response) => {
        if (response && !response.error && response.data) {
          this.giftHistory = response.data;
          this.giftError = null;
        } else {
          this.giftHistory = [];
          this.giftError = null; // Không cần hiển thị lỗi vì đã có empty state UI
        }
        this.isLoadingGifts = false;
      },
      error: (error) => {
        console.error('Error loading gift history:', error);
        this.giftHistory = [];
        this.giftError = null; // Không cần hiển thị lỗi vì đã có empty state UI
        this.isLoadingGifts = false;
      }
    });
  }

  onFileSelected(file: File): void {
    this.selectedFile = file;
  }

  uploadAvatar(): void {
    if (!this.selectedFile || !this.getUserData) {
      return;
    }

    this.isUploadingAvatar = true;
    this.avatarUpdateSuccess = null;
    this.error = null;

    const formData = new FormData();
    formData.append('image', this.selectedFile);
    formData.append('_method', 'PUT');

    this.authService.uploadAvatar(this.getUserData.id, formData).subscribe({
      next: (response) => {
        if (response.error === false) {
          this.avatarUpdateSuccess = 'Cập nhật ảnh đại diện thành công!';
          this.authService.getMe().subscribe({
            next: (userData) => {
              if (userData && userData.data) {
                this.getUserData = userData.data;
                localStorage.setItem('user', JSON.stringify(userData.data));
                this.authService.triggerUserDataChange();
              }
              this.resetAvatarUpload();
              this.isUploadingAvatar = false;
            },
            error: () => {
              this.resetAvatarUpload();
              this.isUploadingAvatar = false;
            }
          });
          setTimeout(() => {
            this.avatarUpdateSuccess = null;
          }, 4000);
        } else {
          this.error = response.message || 'Upload ảnh thất bại';
          this.isUploadingAvatar = false;
        }
      },
      error: (error) => {
        console.error('Error uploading avatar:', error);
        this.error = error.error?.message || 'Có lỗi xảy ra khi upload ảnh';
        this.isUploadingAvatar = false;
      }
    });
  }

  resetAvatarUpload(): void {
    this.selectedFile = null;
    this.previewUrl = null;
  }

  clearMessages(): void {
    this.error = null;
    this.avatarUpdateSuccess = null;
  }

  trackByGiftId(index: number, gift: any): any {
    return gift.gift_id || index;
  }


  onImageError(event: any): void {
    event.target.style.display = 'none';
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'N/A';

    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch (error) {
      return dateString;
    }
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => {
        localStorage.removeItem('user');
        alert('Đăng xuất thành công');
        window.location.href = '/';
      },
      error: (error) => {
        console.error('Logout error:', error);
        localStorage.removeItem('user');
        alert('Đã xảy ra lỗi trong quá trình đăng xuất, nhưng bạn vẫn được đăng xuất.');
        window.location.href = '/';
      }
    });
  }
}
