import { Component, OnInit, OnDestroy, ChangeDetectorRef, AfterViewInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { PromotionsService } from '../../../../services/promotions.service';
import { Promotion } from '../../../../models/promotions';
import { AdminLoadingScreenComponent } from '../../../shared/spinner/admin-loading-screen.component';

// Declare Fancybox to avoid TypeScript errors
declare const Fancybox: any;

@Component({
  selector: 'app-promotions-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, AdminLoadingScreenComponent],
  templateUrl: './Promotions-list.component.html',
  styleUrls: ['./Promotions-list.component.css']
})
export class PromotionsListComponent implements OnInit, OnDestroy, AfterViewInit {
  isLoading = true;
  hasError = false;
  promotions: Promotion[] = [];
  showScrollButton = false;

  // Thông tin phân trang từ BE
  currentPage = 1;
  totalPages = 1;
  totalItems = 0;
  itemsPerPage = 10;
  paginationLinks: any[] = [];
  isLoadingPagination = false;

  // Toast notification states
  error: string | null = null;

  // Selected promotion for detail view
  selectedPromotion: Promotion | null = null;

  constructor(
    private cdr: ChangeDetectorRef,
    private router: Router,
    private promotionsService: PromotionsService,
  ) { }

  @HostListener('window:scroll', ['$event'])
  onWindowScroll() {
    const scrollPosition = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    const screenWidth = window.innerWidth;
    this.showScrollButton = scrollPosition > 100 && screenWidth <= 768;
  }

  scrollToBottom() {
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: 'smooth'
    });
  }

  ngOnInit() {
    this.loadPromotions();
  }

  ngAfterViewInit() {
    this.initFancybox();
  }

  ngOnDestroy() {
    if (typeof Fancybox !== 'undefined') {
      Fancybox.destroy();
    }
  }

  private initFancybox() {
    if (typeof Fancybox !== 'undefined') {
      Fancybox.bind('[data-fancybox="promotion-images"]', {
        animated: true,
        showClass: "fancybox-fadeIn",
        hideClass: "fancybox-fadeOut",
        dragToClose: true,
        closeButton: "top",
        Image: {
          fit: "contain",
          maxHeight: "80vh",
          maxWidth: "80vw",
        },
        Thumbs: false,
        Toolbar: {
          display: {
            left: [],
            middle: [],
            right: ["close"],
          },
        },
        click: "close",
        clickOutside: "close",
      });
    }
  }

  // Hiển thị thông tin phân trang
  getDisplayInfo(): string {
    if (this.totalItems === 0) {
      return 'Không có khuyến mãi nào';
    }
    return `Hiển thị ${this.promotions.length} khuyến mãi trong tổng số ${this.totalItems} khuyến mãi (Trang ${this.currentPage}/${this.totalPages})`;
  }

  // Pagination methods
  goToPage(page: number): void {
    if (page !== this.currentPage && page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadPromotions();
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

  private loadPromotions() {
    this.isLoading = true;
    this.hasError = false;
    this.error = null;
    this.isLoadingPagination = true;

    console.log('🔄 Đang tải danh sách khuyến mãi trang:', this.currentPage);

    this.promotionsService.getPromotionsList(this.currentPage).subscribe({
      next: (response) => {
        console.log('✅ Response từ BE:', response);

        if (response && !response.error) {
          // Xử lý dữ liệu có phân trang
          if (response.data && response.data.data) {
            this.promotions = response.data.data || [];
            this.currentPage = response.data.current_page || 1;
            this.totalPages = response.data.last_page || 1;
            this.totalItems = response.data.total || 0;
            this.itemsPerPage = response.data.per_page || 10;
            this.paginationLinks = response.data.links || [];
          } else if (Array.isArray(response.data)) {
            // Xử lý dữ liệu không phân trang
            this.promotions = response.data;
            this.currentPage = 1;
            this.totalPages = 1;
            this.totalItems = this.promotions.length;
            this.itemsPerPage = this.promotions.length;
          }

          console.log('📊 Thông tin khuyến mãi:', {
            currentPage: this.currentPage,
            totalPages: this.totalPages,
            totalItems: this.totalItems,
            itemsPerPage: this.itemsPerPage,
            promotionsCount: this.promotions.length
          });

          setTimeout(() => this.initFancybox(), 100);
        } else {
          console.error('❌ Response lỗi:', response);
          this.hasError = true;
          this.error = response?.message || 'Có lỗi xảy ra khi tải danh sách khuyến mãi';
        }

        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('❌ Lỗi khi tải danh sách khuyến mãi:', error);
        this.hasError = true;
        this.error = 'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.';
        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
      }
    });
  }

  retry() {
    this.loadPromotions();
  }


  clearMessages(): void {
    this.error = null;
  }

  // Tính STT đúng theo trang
  getItemIndex(index: number): number {
    return (this.currentPage - 1) * this.itemsPerPage + index + 1;
  }

  onImageError(event: any) {
    event.target.src = 'assets/img/default-promotion.jpg';
  }

  // Format giá trị khuyến mãi
  formatValue(promotion: Promotion): string {
    if (promotion.unit === '%') {
      return `${promotion.value}%`;
    } else if (promotion.unit === 'vnd') {
      return `${promotion.value.toLocaleString('vi-VN')}₫`;
    }
    return promotion.value.toString();
  }

  // View promotion detail
  viewPromotionDetail(promotionId: number): void {
    const found = this.promotions?.find((promotion: Promotion) => promotion.id === promotionId);
    if (found) {
      this.selectedPromotion = found;
    }
  }
}
