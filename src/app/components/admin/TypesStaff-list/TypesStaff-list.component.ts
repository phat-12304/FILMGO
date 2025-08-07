import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { StaffTypeService } from '../../../services/staff-type.service';
import { StaffType } from '../../../models/staff-type';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { AdminLoadingScreenComponent } from '../../shared/spinner/admin-loading-screen.component';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-TypesStaff-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    AdminLoadingScreenComponent
  ],
  templateUrl: './TypesStaff-list.component.html',
  styleUrls: ['./TypesStaff-list.component.css']
})
export class TypesStaffListComponent implements OnInit, OnDestroy {
  staffTypes: StaffType[] = [];
  isLoading = true; // Đặt isLoading = true ngay từ đầu để hiển thị loading khi chuyển trang
  hasError = false;
  private routerSubscription: Subscription | null = null;

  // Thông tin phân trang từ BE
  currentPage = 1;
  totalPages = 1;
  totalItems = 0;
  itemsPerPage = 10;
  paginationLinks: any[] = [];
  isLoadingPagination = false;

  // Popup thêm mới Staff Type
  showAddPopup = false;
  newStaffTypeName = '';
  isAdding = false;

  // Popup edit Staff Type
  showEditPopup = false;
  isEditing = false;
  editingStaffType: StaffType | null = null;
  editStaffTypeName = '';

  // Toast notification states
  addSuccess: string | null = null;
  editSuccess: string | null = null;
  error: string | null = null;

  // Services
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private staffTypeService = inject(StaffTypeService);

  constructor() {
    // Đặt isLoading = true ngay từ khi khởi tạo component
    this.isLoading = true;
  }

  ngOnInit() {
    // Đảm bảo isLoading = true
    this.isLoading = true;

    // Thêm một khoảng thời gian nhỏ để đảm bảo loading screen hiển thị
    setTimeout(() => {
      this.loadStaffTypes();
    }, 300);

    // Đăng ký lắng nghe sự kiện chuyển trang
    this.routerSubscription = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        // Khi có sự kiện chuyển trang, đặt isLoading = true
        this.isLoading = true;
        this.cdr.detectChanges();

        // Tải lại dữ liệu sau một khoảng thời gian nhỏ
        setTimeout(() => {
          this.loadStaffTypes();
        }, 300);
      });
  }

  ngOnDestroy() {
    // Hủy đăng ký lắng nghe sự kiện router
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
  }

  // Hiển thị thông tin phân trang
  getDisplayInfo(): string {
    if (this.totalItems === 0) {
      return 'Không có loại nhân viên nào';
    }
    return `Hiển thị ${this.staffTypes.length} loại nhân viên trong tổng số ${this.totalItems} loại nhân viên (Trang ${this.currentPage}/${this.totalPages})`;
  }

  // Pagination methods
  goToPage(page: number): void {
    if (page !== this.currentPage && page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadStaffTypes();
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

  private loadStaffTypes() {
    this.isLoading = true;
    this.hasError = false;
    this.error = null;
    this.isLoadingPagination = true;

    console.log('🔄 Đang tải danh sách loại nhân viên trang:', this.currentPage);

    this.staffTypeService.getStaffTypesList(this.currentPage).subscribe({
      next: (response) => {
        console.log('✅ Response từ BE:', response);

        if (response && !response.error && response.data) {
          // Kiểm tra xem response.data có phải là mảng trực tiếp không (không có phân trang)
          if (Array.isArray(response.data)) {
            // Nếu response.data là mảng, gán trực tiếp
            this.staffTypes = response.data;
            this.currentPage = 1;
            this.totalPages = 1;
            this.totalItems = this.staffTypes.length;
            this.itemsPerPage = this.staffTypes.length;
          } else if (response.data.data) {
            // Nếu có phân trang
            this.staffTypes = response.data.data;
            this.currentPage = response.data.current_page || 1;
            this.totalPages = response.data.last_page || 1;
            this.totalItems = response.data.total || 0;
            this.itemsPerPage = response.data.per_page || 10;
            this.paginationLinks = response.data.links || [];
          } else {
            // Trường hợp khác, gán mảng rỗng
            this.staffTypes = [];
          }

          console.log('📊 Thông tin phân trang:', {
            currentPage: this.currentPage,
            totalPages: this.totalPages,
            totalItems: this.totalItems,
            itemsPerPage: this.itemsPerPage,
            staffTypesCount: this.staffTypes.length
          });
        } else {
          console.error('❌ Response lỗi:', response);
          this.hasError = true;
          this.error = response?.message || 'Có lỗi xảy ra khi tải danh sách loại nhân viên';
        }

        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('❌ Lỗi khi tải danh sách loại nhân viên:', error);
        this.hasError = true;
        this.error = 'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.';
        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
      }
    });
  }

  retry() {
    this.loadStaffTypes();
  }

  // Hiển thị popup thêm mới
  openAddPopup() {
    this.showAddPopup = true;
    this.newStaffTypeName = '';
  }

  // Đóng popup thêm mới
  closeAddPopup() {
    this.showAddPopup = false;
    this.newStaffTypeName = '';
  }

  // Hiển thị popup chỉnh sửa
  openEditPopup(staffType: StaffType) {
    this.editingStaffType = { ...staffType }; // Tạo bản sao để không ảnh hưởng đến dữ liệu gốc
    this.editStaffTypeName = staffType.name;
    this.showEditPopup = true;
  }

  // Đóng popup chỉnh sửa
  closeEditPopup() {
    this.showEditPopup = false;
    this.editingStaffType = null;
    this.editStaffTypeName = '';
  }

  // Xác nhận thêm loại nhân viên mới
  confirmAdd() {
    if (!this.newStaffTypeName.trim()) {
      this.error = 'Vui lòng nhập tên loại nhân viên!';
      return;
    }

    this.isAdding = true;
    this.clearMessages();

    this.staffTypeService.addStaffType({ name: this.newStaffTypeName.trim() }).subscribe({
      next: (response) => {
        if (!response.error) {
          this.addSuccess = `Thêm loại nhân viên "${this.newStaffTypeName}" thành công!`;
          this.loadStaffTypes(); // Reload danh sách

          setTimeout(() => {
            this.addSuccess = null;
            this.cdr.detectChanges();
          }, 4000);

          this.showAddPopup = false;
          this.newStaffTypeName = '';
        } else {
          this.error = response.message || 'Có lỗi xảy ra khi thêm loại nhân viên!';
        }

        this.isAdding = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Lỗi khi thêm loại nhân viên:', error);
        this.isAdding = false;

        let errorMessage = 'Có lỗi xảy ra khi thêm loại nhân viên!';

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

  // Xác nhận chỉnh sửa loại nhân viên
  confirmEdit() {
    if (!this.editStaffTypeName.trim() || !this.editingStaffType) {
      this.error = 'Vui lòng nhập tên loại nhân viên!';
      return;
    }

    const staffTypeId = this.editingStaffType?.id;
    if (!staffTypeId) {
      this.error = 'Không thể xác định loại nhân viên cần cập nhật!';
      return;
    }

    this.isEditing = true;
    this.clearMessages();

    this.staffTypeService.updateStaffType(
      staffTypeId,
      { name: this.editStaffTypeName.trim() }
    ).subscribe({
      next: (response) => {
        if (!response.error) {
          this.editSuccess = `Cập nhật loại nhân viên thành công!`;

          // Cập nhật lại danh sách loại nhân viên
          this.loadStaffTypes();

          setTimeout(() => {
            this.editSuccess = null;
            this.cdr.detectChanges();
          }, 4000);

          this.closeEditPopup();
        } else {
          this.error = response.message || 'Có lỗi xảy ra khi cập nhật loại nhân viên!';
        }

        this.isEditing = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Lỗi khi cập nhật loại nhân viên:', error);
        this.isEditing = false;

        let errorMessage = 'Có lỗi xảy ra khi cập nhật loại nhân viên!';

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
