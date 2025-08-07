import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { DirectorsService } from '../../../services/directors.service';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Director } from '../../../models/directors';
import { AdminLoadingScreenComponent } from '../../shared/spinner/admin-loading-screen.component';

@Component({
  selector: 'app-directors',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, AdminLoadingScreenComponent],
  templateUrl: './Directors.component.html',
  styleUrls: ['./Directors.component.css']
})
export class DirectorsComponent implements OnInit, OnDestroy {
  directors: Director[] = [];
  isLoading = false;
  hasError = false;

  // Thông tin phân trang từ BE
  currentPage = 1;
  totalPages = 1;
  totalItems = 0;
  itemsPerPage = 2;
  paginationLinks: any[] = [];
  isLoadingPagination = false;

  // Popup thêm mới Director
  showAddPopup = false;
  newDirectorName = '';
  isAdding = false;

  // Popup edit Director
  showEditPopup = false;
  isEditing = false;
  editingDirector: Director | null = null;
  editDirectorName = '';

  // Toast notification states
  addSuccess: string | null = null;
  editSuccess: string | null = null;
  error: string | null = null;

  // Services
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private directorsService = inject(DirectorsService);

  constructor() { }

  ngOnInit() {
    this.loadDirectors();
  }

  ngOnDestroy() {
    // Cleanup if needed
  }

  // Hiển thị thông tin phân trang
  getDisplayInfo(): string {
    if (this.totalItems === 0) {
      return 'Không có đạo diễn nào';
    }
    return `Hiển thị ${this.directors.length} đạo diễn trong tổng số ${this.totalItems} đạo diễn (Trang ${this.currentPage}/${this.totalPages})`;
  }

  // Pagination methods
  goToPage(page: number): void {
    if (page !== this.currentPage && page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadDirectors();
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

  private loadDirectors() {
    this.isLoading = true;
    this.hasError = false;
    this.error = null;
    this.isLoadingPagination = true;

    console.log('🔄 Đang tải danh sách đạo diễn trang:', this.currentPage);

    this.directorsService.getDirectorsList(this.currentPage).subscribe({
      next: (response) => {
        console.log('✅ Response từ BE:', response);

        if (response && !response.error && response.data) {
          // Lấy data từ response
          this.directors = response.data.data || [];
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
            directorsCount: this.directors.length,
            linksCount: this.paginationLinks.length
          });
        } else {
          console.error('❌ Response lỗi:', response);
          this.hasError = true;
          this.error = response?.message || 'Có lỗi xảy ra khi tải danh sách đạo diễn';
        }

        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('❌ Lỗi khi tải danh sách đạo diễn:', error);
        this.hasError = true;
        this.error = 'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.';
        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
      }
    });
  }

  retry() {
    this.loadDirectors();
  }

  openAddPopup() {
    this.showAddPopup = true;
    this.newDirectorName = '';
  }

  closeAddPopup() {
    this.showAddPopup = false;
    this.newDirectorName = '';
  }

  openEditPopup(director: Director) {
    this.editingDirector = { ...director };
    this.editDirectorName = director.name;
    this.showEditPopup = true;
  }

  closeEditPopup() {
    this.showEditPopup = false;
    this.editingDirector = null;
    this.editDirectorName = '';
  }

  confirmAdd() {
    if (!this.newDirectorName.trim()) {
      this.error = 'Vui lòng nhập tên đạo diễn!';
      return;
    }

    this.isAdding = true;
    this.clearMessages();

    this.directorsService.addDirector({ name: this.newDirectorName.trim() }).subscribe({
      next: (response) => {
        if (!response.error) {
          this.addSuccess = `Thêm đạo diễn "${this.newDirectorName}" thành công!`;
          this.loadDirectors(); // Reload danh sách

          setTimeout(() => {
            this.addSuccess = null;
            this.cdr.detectChanges();
          }, 4000);

          this.showAddPopup = false;
          this.newDirectorName = '';
        } else {
          this.error = response.message || 'Có lỗi xảy ra khi thêm đạo diễn!';
        }

        this.isAdding = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Lỗi khi thêm đạo diễn:', error);
        this.isAdding = false;

        let errorMessage = 'Có lỗi xảy ra khi thêm đạo diễn!';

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

  confirmEdit() {
    if (!this.editDirectorName.trim() || !this.editingDirector) {
      this.error = 'Vui lòng nhập tên đạo diễn!';
      return;
    }

    const directorId = this.editingDirector?.id;
    if (!directorId) {
      this.error = 'Không thể xác định đạo diễn cần cập nhật!';
      return;
    }

    this.isEditing = true;
    this.clearMessages();

    this.directorsService.updateDirector(
      directorId,
      { name: this.editDirectorName.trim() }
    ).subscribe({
      next: (response) => {
        if (!response.error) {
          this.editSuccess = `Cập nhật đạo diễn thành công!`;
          this.loadDirectors(); // Reload danh sách

          setTimeout(() => {
            this.editSuccess = null;
            this.cdr.detectChanges();
          }, 4000);

          this.closeEditPopup();
        } else {
          this.error = response.message || 'Có lỗi xảy ra khi cập nhật đạo diễn!';
        }

        this.isEditing = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Lỗi khi cập nhật đạo diễn:', error);
        this.isEditing = false;

        let errorMessage = 'Có lỗi xảy ra khi cập nhật đạo diễn!';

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
