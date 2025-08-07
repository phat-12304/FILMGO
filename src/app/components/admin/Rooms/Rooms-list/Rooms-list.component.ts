import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { RoomsService } from '../../../../services/rooms.service';
import { Room } from '../../../../models/rooms';
import { Subscription } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AdminLoadingScreenComponent } from '../../../shared/spinner/admin-loading-screen.component';

interface ApiResponse<T> {
  error: boolean;
  message: string;
  data: T;
}

@Component({
  selector: 'app-rooms-list',
  standalone: true,
  imports: [CommonModule, RouterModule, AdminLoadingScreenComponent],
  templateUrl: './Rooms-list.component.html',
  styleUrls: ['./Rooms-list.component.css']
})
export class RoomsListComponent implements OnInit, OnDestroy {
  rooms: Room[] = [];
  isLoading = true;
  hasError = false;
  errorMessage = '';

  // Pagination properties
  currentPage = 1;
  totalPages = 1;
  totalItems = 0;
  itemsPerPage = 2;
  paginationLinks: any[] = [];
  isLoadingPagination = false;

  private subscription = new Subscription();

  // Toast notification states
  successMessage: string | null = null;
  error: string | null = null;

  // Thêm mới phòng
  isAddingRoom = false;

  // Services
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private roomsService = inject(RoomsService);

  constructor() { }

  ngOnInit() {
    this.loadRooms();
  }

  ngOnDestroy() {
    this.subscription.unsubscribe();
  }

  // Hiển thị thông tin phân trang
  getDisplayInfo(): string {
    if (this.totalItems === 0) {
      return 'Không có phòng chiếu nào';
    }
    return `Hiển thị ${this.rooms.length} phòng trong tổng số ${this.totalItems} phòng (Trang ${this.currentPage}/${this.totalPages})`;
  }

  // Pagination methods
  goToPage(page: number): void {
    if (page !== this.currentPage && page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadRooms();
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

  loadRooms(forceReload: boolean = false) {
    this.isLoading = true;
    this.hasError = false;
    this.isLoadingPagination = true;

    console.log('🔄 Đang tải danh sách phòng trang:', this.currentPage);

    const sub = this.roomsService.getRoomsList(this.currentPage).subscribe({
      next: (response: any) => {
        console.log('✅ Response từ BE:', response);

        if (response && !response.error && response.data) {
          // Lấy data từ response
          this.rooms = response.data.data || [];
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
            roomsCount: this.rooms.length,
            linksCount: this.paginationLinks.length
          });
        } else {
          console.error('❌ Response lỗi:', response);
          this.hasError = true;
          this.errorMessage = response?.message || 'Có lỗi xảy ra khi tải danh sách phòng';
        }

        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('❌ Lỗi khi tải danh sách phòng:', error);
        this.hasError = true;
        this.errorMessage = 'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.';
        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
      }
    });

    this.subscription.add(sub);
  }

  retry() {
    this.loadRooms(true);
  }

  // Thêm phòng chiếu mới tự động
  addNewRoom() {
    if (this.isAddingRoom) return;

    this.isAddingRoom = true;
    this.clearMessages();

    // Tạo tên phòng mới dựa trên số lượng phòng hiện có
    const nextRoomNumber = this.rooms.length + 1;
    const newRoomName = `Phòng số ${nextRoomNumber}`;

    this.roomsService.addRoom({ name: newRoomName }).subscribe({
      next: (response) => {
        if (!response.error) {
          // Tải lại danh sách phòng
          this.loadRooms();

          // Hiển thị thông báo thành công
          this.successMessage = `Thêm phòng "${newRoomName}" thành công!`;

          setTimeout(() => {
            this.successMessage = null;
            this.cdr.detectChanges();
          }, 4000);
        } else {
          this.error = response.message || 'Có lỗi xảy ra khi thêm phòng!';
        }

        this.isAddingRoom = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Lỗi khi thêm phòng:', error);
        this.isAddingRoom = false;

        let errorMessage = 'Có lỗi xảy ra khi thêm phòng!';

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

  // Xóa tất cả thông báo
  clearMessages(): void {
    this.error = null;
    this.successMessage = null;
  }

  // Tính STT đúng theo trang
  getItemIndex(index: number): number {
    return (this.currentPage - 1) * this.itemsPerPage + index + 1;
  }

  handleError(message: string) {
    console.error(message);
    this.hasError = true;
    this.errorMessage = message;
    this.cdr.detectChanges();
  }
}
