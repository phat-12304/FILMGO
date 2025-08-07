import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { TicketTypesService, TicketType } from '../../../services/ticket-types.service';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { AlertService } from '../../../services/alert.service';
import { firstValueFrom } from 'rxjs';
import { AdminLoadingScreenComponent } from '../../../components/shared/spinner/admin-loading-screen.component';

@Component({
  selector: 'app-TypesTicket',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, AdminLoadingScreenComponent],
  templateUrl: './TypesTicket.component.html',
  styleUrls: ['./TypesTicket.component.css']
})
export class TypesTicketComponent implements OnInit, OnDestroy {
  ticketTypes: TicketType[] = [];
  isLoading = false;
  hasError = false;

  // Pagination properties
  currentPage = 1;
  totalPages = 1;
  totalItems = 0;
  itemsPerPage = 2;
  paginationLinks: any[] = [];
  isLoadingPagination = false;

  // Popup thêm mới Ticket Type
  showAddPopup = false;
  newTicketTypeName = '';
  newTicketTypeId = 1;
  isAdding = false;

  // Popup edit Ticket Type
  showEditPopup = false;
  isEditing = false;
  editingTicketType: TicketType | null = null;
  editTicketTypeName = '';
  editTicketTypeId = 1;

  // Toast notification states
  addSuccess: string | null = null;
  editSuccess: string | null = null;
  error: string | null = null;

  // Services
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private ticketTypesService = inject(TicketTypesService);
  private alertService = inject(AlertService);

  constructor() { }

  ngOnInit() {
    this.loadTicketTypes();
  }

  ngOnDestroy() {
    // Cleanup if needed
  }

  // Hiển thị thông tin phân trang
  getDisplayInfo(): string {
    if (this.totalItems === 0) {
      return 'Không có loại vé nào';
    }
    return `Hiển thị ${this.ticketTypes.length} loại vé trong tổng số ${this.totalItems} loại vé (Trang ${this.currentPage}/${this.totalPages})`;
  }

  // Pagination methods
  goToPage(page: number): void {
    if (page !== this.currentPage && page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadTicketTypes();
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

  private loadTicketTypes(forceReload: boolean = false) {
    this.isLoading = true;
    this.hasError = false;
    this.isLoadingPagination = true;

    console.log('🔄 Đang tải danh sách loại vé trang:', this.currentPage);

    this.ticketTypesService.getTicketTypesList(this.currentPage, forceReload).subscribe({
      next: (response: any) => {
        console.log('✅ Response từ BE:', response);

        if (response && !response.error && response.data) {
          // Lấy data từ response
          this.ticketTypes = response.data.data || [];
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
            ticketTypesCount: this.ticketTypes.length,
            linksCount: this.paginationLinks.length
          });
        } else {
          console.error('❌ Response lỗi:', response);
          this.hasError = true;
        }

        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('❌ Lỗi khi tải danh sách loại vé:', error);
        this.hasError = true;
        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
      }
    });
  }

  retry() {
    this.loadTicketTypes(true);
  }

  // Hiển thị popup thêm mới
  openAddPopup() {
    this.showAddPopup = true;
    this.newTicketTypeName = '';
    this.newTicketTypeId = 1;
  }

  // Đóng popup thêm mới
  closeAddPopup() {
    this.showAddPopup = false;
    this.newTicketTypeName = '';
    this.newTicketTypeId = 1;
  }

  // Hiển thị popup chỉnh sửa
  openEditPopup(type: TicketType) {
    this.editingTicketType = { ...type }; // Tạo bản sao để không ảnh hưởng đến dữ liệu gốc
    this.editTicketTypeName = type.target_group;
    this.editTicketTypeId = type.id_type;
    this.showEditPopup = true;
  }

  // Đóng popup chỉnh sửa
  closeEditPopup() {
    this.showEditPopup = false;
    this.editingTicketType = null;
    this.editTicketTypeName = '';
    this.editTicketTypeId = 1;
  }

  // Xác nhận thêm loại vé mới
  async confirmAdd() {
    if (!this.newTicketTypeName.trim()) {
      this.error = 'Vui lòng nhập tên nhóm đối tượng!';
      return;
    }

    this.isAdding = true;
    this.clearMessages();

    try {
      const response = await firstValueFrom(this.ticketTypesService.createTicketType({
        target_group: this.newTicketTypeName.trim(),
        id_type: this.newTicketTypeId,
        seat_types: {
          id: this.newTicketTypeId,
          seat_name: this.newTicketTypeId === 1 ? 'đơn' : 'đôi'
        }
      }));

      if (response && !response.error) {
        this.ticketTypesService.clearCache();
        this.addSuccess = `Thêm loại vé "${this.newTicketTypeName}" với loại ghế "${this.newTicketTypeId === 1 ? 'đơn' : 'đôi'}" thành công!`;
        this.loadTicketTypes(true);

        setTimeout(() => {
          this.addSuccess = null;
          this.cdr.detectChanges();
        }, 4000);

        this.showAddPopup = false;
        this.newTicketTypeName = '';
        this.newTicketTypeId = 1;
        this.alertService.showSuccess(
          'THÊM THÀNH CÔNG!',
          `Đã thêm loại vé "${this.newTicketTypeName}" với loại ghế "${this.newTicketTypeId === 1 ? 'đơn' : 'đôi'}" thành công.`
        );
      } else {
        this.error = response?.message || 'Có lỗi xảy ra khi thêm loại vé!';
      }
    } catch (error) {
      this.alertService.showError(
        'CÓ LỖI XẢY RA!',
        'Không thể thêm loại vé. Vui lòng thử lại sau.'
      );
    } finally {
      this.isAdding = false;
      this.cdr.detectChanges();
    }
  }

  // Xác nhận chỉnh sửa loại vé
  async confirmEdit() {
    if (!this.editTicketTypeName.trim() || !this.editingTicketType) {
      this.error = 'Vui lòng nhập tên nhóm đối tượng!';
      return;
    }

    this.isEditing = true;
    this.clearMessages();

    try {
      const response = await firstValueFrom(this.ticketTypesService.updateTicketType(
        this.editingTicketType.id,
        {
          target_group: this.editTicketTypeName.trim(),
          id_type: this.editTicketTypeId,
          seat_types: {
            id: this.editTicketTypeId,
            seat_name: this.editTicketTypeId === 1 ? 'đơn' : 'đôi'
          }
        }
      ));

      if (response && !response.error) {
        this.ticketTypesService.clearCache();
        this.editSuccess = `Cập nhật loại vé thành công!`;

        // Cập nhật lại danh sách loại vé
        this.loadTicketTypes(true);

        setTimeout(() => {
          this.editSuccess = null;
          this.cdr.detectChanges();
        }, 4000);

        this.closeEditPopup();
        this.alertService.showSuccess(
          'CẬP NHẬT THÀNH CÔNG!',
          `Đã cập nhật loại vé thành "${this.editTicketTypeName}" với loại ghế "${this.editTicketTypeId === 1 ? 'đơn' : 'đôi'}" thành công.`
        );
      } else {
        this.error = response?.message || 'Có lỗi xảy ra khi cập nhật loại vé!';
      }
    } catch (error) {
      this.alertService.showError(
        'CÓ LỖI XẢY RA!',
        'Không thể cập nhật loại vé. Vui lòng thử lại sau.'
      );
    } finally {
      this.isEditing = false;
      this.cdr.detectChanges();
    }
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
