import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { ActorsService } from '../../../services/actors.service';
import { Actor } from '../../../models/actors';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { AdminLoadingScreenComponent } from '../../shared/spinner/admin-loading-screen.component';

@Component({
  selector: 'app-actors',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    AdminLoadingScreenComponent
  ],
  templateUrl: './Actors.component.html',
  styleUrls: ['./Actors.component.css']
})
export class ActorsComponent implements OnInit, OnDestroy {
  actors: Actor[] = [];
  isLoading = false;
  hasError = false;

  // Thông tin phân trang từ BE
  currentPage = 1;
  totalPages = 1;
  totalItems = 0;
  itemsPerPage = 2;
  paginationLinks: any[] = [];
  isLoadingPagination = false;

  // Popup thêm mới Actor
  showAddPopup = false;
  newActorName = '';
  isAdding = false;

  // Popup edit Actor
  showEditPopup = false;
  isEditing = false;
  editingActor: Actor | null = null;
  editActorName = '';

  // Toast notification states
  addSuccess: string | null = null;
  editSuccess: string | null = null;
  error: string | null = null;

  // Services
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private actorsService = inject(ActorsService);

  constructor() { }

  ngOnInit() {
    this.loadActors();
  }

  ngOnDestroy() {
    // Cleanup if needed
  }

  // Hiển thị thông tin phân trang
  getDisplayInfo(): string {
    if (this.totalItems === 0) {
      return 'Không có diễn viên nào';
    }
    return `Hiển thị ${this.actors.length} diễn viên trong tổng số ${this.totalItems} diễn viên (Trang ${this.currentPage}/${this.totalPages})`;
  }

  // Pagination methods
  goToPage(page: number): void {
    if (page !== this.currentPage && page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadActors();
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

  private loadActors() {
    this.isLoading = true;
    this.hasError = false;
    this.error = null;
    this.isLoadingPagination = true;

    console.log('🔄 Đang tải danh sách diễn viên trang:', this.currentPage);

    this.actorsService.getActorsList(this.currentPage).subscribe({
      next: (response) => {
        console.log('✅ Response từ BE:', response);

        if (response && !response.error && response.data) {
          // Lấy data từ response
          this.actors = response.data.data || [];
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
            actorsCount: this.actors.length,
            linksCount: this.paginationLinks.length
          });
        } else {
          console.error('❌ Response lỗi:', response);
          this.hasError = true;
          this.error = response?.message || 'Có lỗi xảy ra khi tải danh sách diễn viên';
        }

        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('❌ Lỗi khi tải danh sách diễn viên:', error);
        this.hasError = true;
        this.error = 'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.';
        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
      }
    });
  }

  retry() {
    this.loadActors();
  }

  // Hiển thị popup thêm mới
  openAddPopup() {
    this.showAddPopup = true;
    this.newActorName = '';
  }

  // Đóng popup thêm mới
  closeAddPopup() {
    this.showAddPopup = false;
    this.newActorName = '';
  }

  // Hiển thị popup chỉnh sửa
  openEditPopup(actor: Actor) {
    this.editingActor = { ...actor }; // Tạo bản sao để không ảnh hưởng đến dữ liệu gốc
    this.editActorName = actor.name;
    this.showEditPopup = true;
  }

  // Đóng popup chỉnh sửa
  closeEditPopup() {
    this.showEditPopup = false;
    this.editingActor = null;
    this.editActorName = '';
  }

  // Xác nhận thêm diễn viên mới
  confirmAdd() {
    if (!this.newActorName.trim()) {
      this.error = 'Vui lòng nhập tên diễn viên!';
      return;
    }

    this.isAdding = true;
    this.clearMessages();

    this.actorsService.addActor({ name: this.newActorName.trim() }).subscribe({
      next: (response) => {
        if (!response.error) {
          this.addSuccess = `Thêm diễn viên "${this.newActorName}" thành công!`;
          this.loadActors(); // Reload danh sách

          setTimeout(() => {
            this.addSuccess = null;
            this.cdr.detectChanges();
          }, 4000);

          this.showAddPopup = false;
          this.newActorName = '';
        } else {
          this.error = response.message || 'Có lỗi xảy ra khi thêm diễn viên!';
        }

        this.isAdding = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Lỗi khi thêm diễn viên:', error);
        this.isAdding = false;

        let errorMessage = 'Có lỗi xảy ra khi thêm diễn viên!';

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

  // Xác nhận chỉnh sửa diễn viên
  confirmEdit() {
    if (!this.editActorName.trim() || !this.editingActor) {
      this.error = 'Vui lòng nhập tên diễn viên!';
      return;
    }

    const actorId = this.editingActor?.id;
    if (!actorId) {
      this.error = 'Không thể xác định diễn viên cần cập nhật!';
      return;
    }

    this.isEditing = true;
    this.clearMessages();

    this.actorsService.updateActor(
      actorId,
      { name: this.editActorName.trim() }
    ).subscribe({
      next: (response) => {
        if (!response.error) {
          this.editSuccess = `Cập nhật diễn viên thành công!`;

          // Cập nhật lại danh sách diễn viên
          this.loadActors();

          setTimeout(() => {
            this.editSuccess = null;
            this.cdr.detectChanges();
          }, 4000);

          this.closeEditPopup();
        } else {
          this.error = response.message || 'Có lỗi xảy ra khi cập nhật diễn viên!';
        }

        this.isEditing = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Lỗi khi cập nhật diễn viên:', error);
        this.isEditing = false;

        let errorMessage = 'Có lỗi xảy ra khi cập nhật diễn viên!';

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
