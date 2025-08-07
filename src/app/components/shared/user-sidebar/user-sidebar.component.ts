import { Component, OnInit, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MUserData } from '../../../models/MUserData';
import { UserMilestoneData } from '../../../services/user-milestone.service';
import { Milestone } from '../../../models/milestone';

@Component({
  selector: 'app-user-sidebar',
  templateUrl: './user-sidebar.component.html',
  styleUrls: ['./user-sidebar.component.css'],
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule]
})
export class UserSidebarComponent implements OnInit {
  @Input() getUserData: MUserData | null = null;
  @Input() isLoading: boolean = true;
  @Input() error: string | null = null;
  @Input() avatarUpdateSuccess: string | null = null;
  @Input() milestoneData: UserMilestoneData | null = null;
  @Input() milestones: Milestone[] = [];
  @Input() currentRoute: string = '';

  @Output() fileSelected = new EventEmitter<File>();
  @Output() uploadAvatar = new EventEmitter<void>();
  @Output() resetUpload = new EventEmitter<void>();
  @Output() logout = new EventEmitter<void>();

  // Avatar upload states
  selectedFile: File | null = null;
  previewUrl: string | null = null;
  isUploadingAvatar: boolean = false;

  constructor() { }

  ngOnInit() {
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
      if (!allowedTypes.includes(file.type)) {
        // Handle error
        return;
      }

      // Validate file size (max 5MB)
      const maxSize = 5 * 1024 * 1024;
      if (file.size > maxSize) {
        // Handle error
        return;
      }

      this.selectedFile = file;
      this.fileSelected.emit(file);

      // Create preview URL
      const reader = new FileReader();
      reader.onload = () => {
        this.previewUrl = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  triggerFileInput(): void {
    const fileInput = document.getElementById('avatarInput') as HTMLInputElement;
    if (fileInput) {
      fileInput.click();
    }
  }

  handleUploadAvatar(): void {
    this.uploadAvatar.emit();
  }

  resetAvatarUpload(): void {
    this.selectedFile = null;
    this.previewUrl = null;
    this.resetUpload.emit();
    const fileInput = document.getElementById('avatarInput') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  }

  handleLogout(): void {
    this.logout.emit();
  }

  // Milestone methods
  getProgressPercentage(): number {
    const userPoints = Number(this.getUserData?.point) || 0;

    if (!this.milestones || this.milestones.length === 0) {
      return Math.min((userPoints / 2000) * 100, 100);
    }

    const sortedMilestones = [...this.milestones].sort((a, b) => a.number - b.number);
    let currentMilestone: Milestone | null = null;
    let nextMilestone: Milestone | null = null;
    let currentIndex = -1;
    let nextIndex = -1;

    for (let i = 0; i < sortedMilestones.length; i++) {
      const milestone = sortedMilestones[i];
      if (userPoints >= Number(milestone.number)) {
        currentMilestone = milestone;
        currentIndex = i;
      } else {
        nextMilestone = milestone;
        nextIndex = i;
        break;
      }
    }

    if (currentMilestone && !nextMilestone) {
      return 100;
    }

    if (!currentMilestone && nextMilestone) {
      const firstMilestonePosition = (1 / sortedMilestones.length) * 100;
      const progressToFirstMilestone = (userPoints / nextMilestone.number) * firstMilestonePosition;
      return progressToFirstMilestone;
    }

    if (currentMilestone && nextMilestone) {
      const basePoints = currentMilestone.number;
      const targetPoints = nextMilestone.number;
      const progressInSegment = userPoints - basePoints;
      const segmentSize = targetPoints - basePoints;

      const currentMilestonePosition = ((currentIndex + 1) / sortedMilestones.length) * 100;
      const nextMilestonePosition = ((nextIndex + 1) / sortedMilestones.length) * 100;
      const segmentWidth = nextMilestonePosition - currentMilestonePosition;

      const percentInSegment = progressInSegment / segmentSize;
      const progressInSegmentPosition = percentInSegment * segmentWidth;

      return currentMilestonePosition + progressInSegmentPosition;
    }

    return (userPoints / 2000) * 100;
  }

  getCurrentMilestoneLevel(): string {
    if (this.milestoneData?.currentLevel) {
      return this.milestoneData.currentLevel;
    }

    const userPoints = Number(this.getUserData?.point) || 0;
    if (this.milestones.length > 0) {
      let currentMilestone: Milestone | null = null;
      for (const milestone of this.milestones) {
        if (userPoints >= Number(milestone.number)) {
          currentMilestone = milestone;
        } else {
          break;
        }
      }
      return currentMilestone ? currentMilestone.name : 'Thành viên mới';
    }

    return 'Thành viên';
  }

  getMilestoneTextClass(milestoneName?: string): string {
    if (!milestoneName) {
      milestoneName = this.getCurrentMilestoneLevel();
    }

    if (milestoneName.includes('Bạc')) {
      return 'font-bold text-silver-400 drop-shadow-lg';
    } else if (milestoneName.includes('Vàng')) {
      return 'font-bold text-yellow-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]';
    } else if (milestoneName.includes('Kim Cương')) {
      return 'font-bold text-cyan-200 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]';
    } else if (milestoneName.includes('VIP')) {
      return 'font-bold text-purple-400 drop-shadow-lg';
    }

    return 'font-bold text-white drop-shadow-lg';
  }

  getMemberStatusBoxClass(): string {
    const currentLevel = this.getCurrentMilestoneLevel();

    if (currentLevel.includes('Bạc')) {
      return 'bg-gradient-to-r from-gray-400 to-gray-500 border-gray-300';
    } else if (currentLevel.includes('Vàng')) {
      return 'bg-gradient-to-r from-yellow-500 to-amber-600 border-yellow-400';
    } else if (currentLevel.includes('Kim Cương')) {
      return 'bg-gradient-to-r from-cyan-500 to-blue-600 border-cyan-400';
    } else if (currentLevel.includes('VIP')) {
      return 'bg-gradient-to-r from-purple-400 to-pink-500 border-purple-300';
    }

    return 'bg-gradient-to-r from-gray-500 to-gray-600 border-gray-400';
  }

  getAllMilestonesForDisplay(): Milestone[] {
    return this.milestones || [];
  }

  getMilestonePosition(index: number): number {
    if (!this.milestones || this.milestones.length === 0) return 0;
    if (this.milestones.length === 1) return 100;
    return ((index + 1) / this.milestones.length) * 100;
  }

  hasReachedMilestone(milestonePoints: number): boolean {
    const userPoints = Number(this.getUserData?.point) || 0;
    return userPoints >= milestonePoints;
  }
}
