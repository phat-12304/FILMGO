import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MilestonesService } from '../../../services/milestones.service';
import { Milestone } from '../../../models/milestone';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { AdminLoadingScreenComponent } from '../../shared/spinner/admin-loading-screen.component';

@Component({
  selector: 'app-milestones',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    AdminLoadingScreenComponent
  ],
  templateUrl: './Milestones.component.html',
  styleUrls: ['./Milestones.component.css']
})
export class MilestonesComponent implements OnInit, OnDestroy {
  milestones: Milestone[] = [];
  isLoading = false;
  hasError = false;

  // Thông tin phân trang từ BE
  currentPage = 1;
  totalPages = 1;
  totalItems = 0;
  itemsPerPage = 2;
  paginationLinks: any[] = [];
  isLoadingPagination = false;

  // Popup thêm mới Milestone
  showAddPopup = false;
  newMilestoneName = '';
  newMilestoneNumber = 0;
  isAdding = false;

  // Popup edit Milestone
  showEditPopup = false;
  isEditing = false;
  editingMilestone: Milestone | null = null;
  editMilestoneName = '';
  editMilestoneNumber = 0;

  // Toast notification states
  addSuccess: string | null = null;
  editSuccess: string | null = null;
  error: string | null = null;

  // Services
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private milestonesService = inject(MilestonesService);

  constructor() { }

  ngOnInit() {
    this.loadMilestones();
  }

  ngOnDestroy() {
    // Cleanup if needed
  }

  // Hiển thị thông tin phân trang
  getDisplayInfo(): string {
    if (this.totalItems === 0) {
      return 'Không có milestone nào';
    }
    return `Hiển thị ${this.milestones.length} milestone trong tổng số ${this.totalItems} milestone (Trang ${this.currentPage}/${this.totalPages})`;
  }

  // Pagination methods
  goToPage(page: number): void {
    if (page !== this.currentPage && page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadMilestones();
    }
  }

  goToFirstPage(): void {
    this.goToPage(1);
  }

  goToLastPage(): void {
    this.goToPage(this.totalPages);
  }

  goToNextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.goToPage(this.currentPage + 1);
    }
  }

  goToPreviousPage(): void {
    if (this.currentPage > 1) {
      this.goToPage(this.currentPage - 1);
    }
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    const maxVisiblePages = 5;
    let startPage = Math.max(1, this.currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(this.totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return pages;
  }

  shouldShowStartEllipsis(): boolean {
    return this.getPageNumbers()[0] > 1;
  }

  shouldShowEndEllipsis(): boolean {
    const pages = this.getPageNumbers();
    return pages[pages.length - 1] < this.totalPages;
  }

  private loadMilestones() {
    this.isLoading = true;
    this.hasError = false;
    this.error = null;
    this.isLoadingPagination = true;

    console.log('🔄 Đang tải danh sách milestone trang:', this.currentPage);

    this.milestonesService.getMilestonesList(this.currentPage).subscribe({
      next: (response) => {
        console.log('✅ Response từ BE:', response);

        if (response && !response.error && Array.isArray(response)) {
          // API trả về trực tiếp array
          this.milestones = response || [];
          this.currentPage = 1;
          this.totalPages = 1;
          this.totalItems = response.length || 0;
          this.itemsPerPage = response.length || 0;
          this.paginationLinks = [];

          console.log('📊 Thông tin milestone:', {
            currentPage: this.currentPage,
            totalPages: this.totalPages,
            totalItems: this.totalItems,
            itemsPerPage: this.itemsPerPage,
            milestonesCount: this.milestones.length
          });
        } else if (response && !response.error && response.data) {
          // Lấy data từ response với phân trang
          this.milestones = response.data.data || [];
          this.currentPage = response.data.current_page || 1;
          this.totalPages = response.data.last_page || 1;
          this.totalItems = response.data.total || 0;
          this.itemsPerPage = response.data.per_page || 2;
          this.paginationLinks = response.data.links || [];

          console.log('📊 Thông tin phân trang:', {
            currentPage: this.currentPage,
            totalPages: this.totalPages,
            totalItems: this.totalItems,
            itemsPerPage: this.itemsPerPage,
            milestonesCount: this.milestones.length,
            linksCount: this.paginationLinks.length
          });
        } else {
          console.error('❌ Response lỗi:', response);
          this.hasError = true;
          this.error = response?.message || 'Có lỗi xảy ra khi tải danh sách milestone';
        }

        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('❌ Lỗi khi tải danh sách milestone:', error);
        this.hasError = true;
        this.error = 'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.';
        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
      }
    });
  }

  retry() {
    this.loadMilestones();
  }

  // Hiển thị popup thêm mới
  openAddPopup() {
    this.showAddPopup = true;
    this.newMilestoneName = '';
    this.newMilestoneNumber = 0;
  }

  // Đóng popup thêm mới
  closeAddPopup() {
    this.showAddPopup = false;
    this.newMilestoneName = '';
    this.newMilestoneNumber = 0;
  }

  // Hiển thị popup chỉnh sửa
  openEditPopup(milestone: Milestone) {
    this.editingMilestone = { ...milestone }; // Tạo bản sao để không ảnh hưởng đến dữ liệu gốc
    this.editMilestoneName = milestone.name;
    this.editMilestoneNumber = milestone.number;
    this.showEditPopup = true;
  }

  // Đóng popup chỉnh sửa
  closeEditPopup() {
    this.showEditPopup = false;
    this.editingMilestone = null;
    this.editMilestoneName = '';
    this.editMilestoneNumber = 0;
  }

  // Xác nhận thêm milestone mới
  confirmAdd() {
    if (!this.newMilestoneName.trim()) {
      this.error = 'Vui lòng nhập tên milestone!';
      return;
    }

    if (!this.newMilestoneNumber || this.newMilestoneNumber <= 0) {
      this.error = 'Vui lòng nhập số điểm hợp lệ!';
      return;
    }

    this.isAdding = true;
    this.clearMessages();

    this.milestonesService.addMilestone({ 
      name: this.newMilestoneName.trim(),
      number: this.newMilestoneNumber
    }).subscribe({
      next: (response) => {
        if (!response.error) {
          this.addSuccess = `Thêm milestone "${this.newMilestoneName}" thành công!`;
          this.loadMilestones(); // Reload danh sách

          setTimeout(() => {
            this.addSuccess = null;
            this.cdr.detectChanges();
          }, 4000);

          this.showAddPopup = false;
          this.newMilestoneName = '';
          this.newMilestoneNumber = 0;
        } else {
          this.error = response.message || 'Có lỗi xảy ra khi thêm milestone!';
        }

        this.isAdding = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Lỗi khi thêm milestone:', error);
        this.isAdding = false;

        let errorMessage = 'Có lỗi xảy ra khi thêm milestone!';

        if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (error.message) {
          errorMessage = error.message;
        }

        this.error = errorMessage;
        this.cdr.detectChanges();
      }
    });
  }

  // Xác nhận chỉnh sửa milestone
  confirmEdit() {
    if (!this.editMilestoneName.trim() || !this.editingMilestone) {
      this.error = 'Vui lòng nhập tên milestone!';
      return;
    }

    if (!this.editMilestoneNumber || this.editMilestoneNumber <= 0) {
      this.error = 'Vui lòng nhập số điểm hợp lệ!';
      return;
    }

    const milestoneId = this.editingMilestone?.id;
    if (!milestoneId) {
      this.error = 'Không thể xác định milestone cần cập nhật!';
      return;
    }

    this.isEditing = true;
    this.clearMessages();

    this.milestonesService.updateMilestone(
      milestoneId,
      { 
        name: this.editMilestoneName.trim(),
        number: this.editMilestoneNumber
      }
    ).subscribe({
      next: (response) => {
        if (!response.error) {
          this.editSuccess = `Cập nhật milestone thành công!`;

          // Cập nhật lại danh sách milestone
          this.loadMilestones();

          setTimeout(() => {
            this.editSuccess = null;
            this.cdr.detectChanges();
          }, 4000);

          this.closeEditPopup();
        } else {
          this.error = response.message || 'Có lỗi xảy ra khi cập nhật milestone!';
        }

        this.isEditing = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Lỗi khi cập nhật milestone:', error);
        this.isEditing = false;

        let errorMessage = 'Có lỗi xảy ra khi cập nhật milestone!';

        if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (error.message) {
          errorMessage = error.message;
        }

        this.error = errorMessage;
        this.cdr.detectChanges();
      }
    });
  }


  clearMessages(): void {
    this.error = null;
    this.addSuccess = null;
    this.editSuccess = null;
  }

  // Tính STT đúng theo trang
  getItemIndex(index: number): number {
    return (this.currentPage - 1) * this.itemsPerPage + index + 1;
  }
}
