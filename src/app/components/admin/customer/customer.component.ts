import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { CustomerService } from '../../../services/customer.service';
import { User } from '../../../models/user.model';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { AlertService } from '../../../services/alert.service';
import { AdminLoadingScreenComponent } from '../../shared/spinner/admin-loading-screen.component';

// Khai báo Fancybox để tránh lỗi TypeScript
declare const Fancybox: any;

@Component({
  selector: 'app-customer',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, AdminLoadingScreenComponent],
  templateUrl: './customer.component.html',
  styleUrls: ['./customer.component.css']
})
export class CustomerComponent implements OnInit, OnDestroy, AfterViewInit {
  customers: User[] = [];
  selectedCustomer: User | null = null;
  currentPage = 1;
  itemsPerPage = 10;
  totalItems = 0;
  totalPages = 0;
  isLoading = true;
  isLoadingPagination = false;
  hasError = false;

  private customerService = inject(CustomerService);
  private alertService = inject(AlertService);
  private cdr = inject(ChangeDetectorRef);

  ngOnInit(): void {
    this.loadCustomers();
  }

  ngAfterViewInit(): void {
    this.initFancybox();
  }

  ngOnDestroy(): void {
    // Cleanup Fancybox
    if (typeof Fancybox !== 'undefined') {
      Fancybox.destroy();
    }
  }

  private initFancybox(): void {
    if (typeof Fancybox !== 'undefined') {
      const fancyboxConfig = {
        animated: true,
        showClass: 'fancybox-fadeIn',
        hideClass: 'fancybox-fadeOut',
        dragToClose: true,
        closeButton: 'top',
        Image: {
          fit: 'contain',
          maxHeight: '80vh',
          maxWidth: '80vw',
        },
        Thumbs: false,
        Toolbar: {
          display: {
            left: [],
            middle: [],
            right: ['close'],
          },
        },
        click: 'close',
        clickOutside: 'close',
      };
      Fancybox.bind('[data-fancybox="customer-avatars"]', fancyboxConfig);
    }
  }

  loadCustomers(page: number = 1): void {
    this.isLoading = true;
    this.hasError = false;

    this.customerService.getCustomersList(page).subscribe({
      next: (response: any) => {
        if (!response.error && response.data) {
          this.customers = response.data.data;
          this.totalItems = response.data.total;
          this.currentPage = response.data.current_page;
          this.totalPages = response.data.last_page;
          this.isLoading = false;
          this.isLoadingPagination = false;
          this.cdr.detectChanges();

          // Khởi tạo lại Fancybox sau khi load dữ liệu
          setTimeout(() => {
            this.initFancybox();
          });
        } else {
          this.handleError('LỖI TẢI DỮ LIỆU', 'Không thể tải danh sách khách hàng');
        }
      },
      error: (error: HttpErrorResponse) => {
        this.handleError('LỖI KẾT NỐI', 'Không thể tải danh sách khách hàng. Vui lòng thử lại sau.');
        console.error('Error loading customers:', error);
      }
    });
  }

  private handleError(title: string, message: string): void {
    this.isLoading = false;
    this.isLoadingPagination = false;
    this.hasError = true;
    this.alertService.showError(title, message);
  }

  viewCustomerDetail(customerId: number): void {
    this.customerService.getCustomerDetail(customerId).subscribe({
      next: (response: any) => {
        if (!response.error && response.data) {
          this.selectedCustomer = response.data;
          // Khởi tạo lại Fancybox cho popup chi tiết
          setTimeout(() => {
            this.initFancybox();
          });
        } else {
          this.alertService.showError(
            'LỖI TẢI DỮ LIỆU',
            response.message || 'Không thể tải thông tin khách hàng'
          );
        }
      },
      error: (error: HttpErrorResponse) => {
        this.alertService.showError(
          'LỖI KẾT NỐI',
          'Không thể tải thông tin khách hàng. Vui lòng thử lại sau.'
        );
        console.error('Error loading customer details:', error);
      }
    });
  }

  closeCustomerDetail(): void {
    this.selectedCustomer = null;
  }

  onImageError(event: any): void {
    event.target.src = 'assets/img/user_default.jpg';
  }

  // Pagination methods
  getItemIndex(index: number): number {
    return (this.currentPage - 1) * this.itemsPerPage + index + 1;
  }

  goToPage(page: number): void {
    if (page !== this.currentPage && !this.isLoadingPagination) {
      this.isLoadingPagination = true;
      this.loadCustomers(page);
    }
  }

  goToPreviousPage(): void {
    if (this.currentPage > 1) {
      this.goToPage(this.currentPage - 1);
    }
  }

  goToNextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.goToPage(this.currentPage + 1);
    }
  }

  goToFirstPage(): void {
    if (this.currentPage !== 1) {
      this.goToPage(1);
    }
  }

  goToLastPage(): void {
    if (this.currentPage !== this.totalPages) {
      this.goToPage(this.totalPages);
    }
  }

  getPageNumbers(): number[] {
    const maxVisiblePages = 5;
    const pages: number[] = [];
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
    return this.getPageNumbers()[this.getPageNumbers().length - 1] < this.totalPages;
  }

  getDisplayInfo(): string {
    const start = (this.currentPage - 1) * this.itemsPerPage + 1;
    const end = Math.min(this.currentPage * this.itemsPerPage, this.totalItems);
    return `Hiển thị ${start}-${end} trên tổng số ${this.totalItems} khách hàng`;
  }

  retry(): void {
    this.loadCustomers(this.currentPage);
  }
}
