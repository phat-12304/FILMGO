import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MovieTypesService } from '../../../services/movie-types.service';
import { MovieType } from '../../../models/movie-types';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { AdminLoadingScreenComponent } from '../../shared/spinner/admin-loading-screen.component';

@Component({
  selector: 'app-MovieTypes',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, AdminLoadingScreenComponent],
  templateUrl: './MovieTypes.component.html',
  styleUrls: ['./MovieTypes.component.css']
})
export class MovieTypesComponent implements OnInit, OnDestroy {
  movieTypes: MovieType[] = [];
  isLoading = false;
  hasError = false;

  // Thông tin phân trang từ BE
  currentPage = 1;
  totalPages = 1;
  totalItems = 0;
  itemsPerPage = 2;
  paginationLinks: any[] = [];
  isLoadingPagination = false;

  // Popup thêm mới Movie Type
  showAddPopup = false;
  newMovieTypeName = '';
  isAdding = false;

  // Popup edit Movie Type
  showEditPopup = false;
  isEditing = false;
  editingMovieType: MovieType | null = null;
  editMovieTypeName = '';

  // Toast notification states
  addSuccess: string | null = null;
  editSuccess: string | null = null;
  error: string | null = null;

  // Services
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private movieTypesService = inject(MovieTypesService);

  constructor() { }

  ngOnInit() {
    this.loadMovieTypes();
  }

  ngOnDestroy() {
    // Cleanup if needed
  }

  // Hiển thị thông tin phân trang
  getDisplayInfo(): string {
    if (this.totalItems === 0) {
      return 'Không có loại phim nào';
    }
    return `Hiển thị ${this.movieTypes.length} loại phim trong tổng số ${this.totalItems} loại phim (Trang ${this.currentPage}/${this.totalPages})`;
  }

  // Pagination methods
  goToPage(page: number): void {
    if (page !== this.currentPage && page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadMovieTypes();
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

  private loadMovieTypes() {
    this.isLoading = true;
    this.hasError = false;
    this.error = null;
    this.isLoadingPagination = true;

    console.log('🔄 Đang tải danh sách loại phim trang:', this.currentPage);

    this.movieTypesService.getMovieTypesList(this.currentPage).subscribe({
      next: (response) => {
        console.log('✅ Response từ BE:', response);

        if (response && !response.error && response.data) {
          // Lấy data từ response
          this.movieTypes = response.data.data || [];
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
            movieTypesCount: this.movieTypes.length,
            linksCount: this.paginationLinks.length
          });
        } else {
          console.error('❌ Response lỗi:', response);
          this.hasError = true;
          this.error = response?.message || 'Có lỗi xảy ra khi tải danh sách loại phim';
        }

        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('❌ Lỗi khi tải danh sách loại phim:', error);
        this.hasError = true;
        this.error = 'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.';
        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
      }
    });
  }

  retry() {
    this.loadMovieTypes();
  }

  // Hiển thị popup thêm mới
  openAddPopup() {
    this.showAddPopup = true;
    this.newMovieTypeName = '';
  }

  // Đóng popup thêm mới
  closeAddPopup() {
    this.showAddPopup = false;
    this.newMovieTypeName = '';
  }

  // Hiển thị popup chỉnh sửa
  openEditPopup(type: MovieType) {
    this.editingMovieType = { ...type }; // Tạo bản sao để không ảnh hưởng đến dữ liệu gốc
    this.editMovieTypeName = type.name;
    this.showEditPopup = true;
  }

  // Đóng popup chỉnh sửa
  closeEditPopup() {
    this.showEditPopup = false;
    this.editingMovieType = null;
    this.editMovieTypeName = '';
  }

  // Xác nhận thêm loại phim mới
  confirmAdd() {
    if (!this.newMovieTypeName.trim()) {
      this.error = 'Vui lòng nhập tên loại phim!';
      return;
    }

    this.isAdding = true;
    this.clearMessages();

    this.movieTypesService.addMovieType({ name: this.newMovieTypeName.trim() }).subscribe({
      next: (response) => {
        if (!response.error) {
          this.addSuccess = `Thêm loại phim "${this.newMovieTypeName}" thành công!`;
          this.loadMovieTypes(); // Reload danh sách

          setTimeout(() => {
            this.addSuccess = null;
            this.cdr.detectChanges();
          }, 4000);

          this.showAddPopup = false;
          this.newMovieTypeName = '';
        } else {
          this.error = response.message || 'Có lỗi xảy ra khi thêm loại phim!';
        }

        this.isAdding = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Lỗi khi thêm loại phim:', error);
        this.isAdding = false;

        let errorMessage = 'Có lỗi xảy ra khi thêm loại phim!';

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

  // Xác nhận chỉnh sửa loại phim
  confirmEdit() {
    if (!this.editMovieTypeName.trim() || !this.editingMovieType) {
      this.error = 'Vui lòng nhập tên loại phim!';
      return;
    }

    const movieTypeId = this.editingMovieType?.id;
    if (!movieTypeId) {
      this.error = 'Không thể xác định loại phim cần cập nhật!';
      return;
    }

    this.isEditing = true;
    this.clearMessages();

    this.movieTypesService.updateMovieType(
      movieTypeId,
      { name: this.editMovieTypeName.trim() }
    ).subscribe({
      next: (response) => {
        if (!response.error) {
          this.editSuccess = `Cập nhật loại phim thành công!`;

          // Cập nhật lại danh sách loại phim
          this.loadMovieTypes(); // Reload danh sách

          setTimeout(() => {
            this.editSuccess = null;
            this.cdr.detectChanges();
          }, 4000);

          this.closeEditPopup();
        } else {
          this.error = response.message || 'Có lỗi xảy ra khi cập nhật loại phim!';
        }

        this.isEditing = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Lỗi khi cập nhật loại phim:', error);
        this.isEditing = false;

        let errorMessage = 'Có lỗi xảy ra khi cập nhật loại phim!';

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
