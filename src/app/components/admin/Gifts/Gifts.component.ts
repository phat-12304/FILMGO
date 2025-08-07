import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { GiftsService } from '../../../services/gifts.service';
import { PromotionsService } from '../../../services/promotions.service';
import { MilestonesService } from '../../../services/milestones.service';
import { Gift, CreateGiftRequest } from '../../../models/gift';
import { Promotion } from '../../../models/promotions';
import { Milestone } from '../../../models/milestone';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { AdminLoadingScreenComponent } from '../../shared/spinner/admin-loading-screen.component';

@Component({
  selector: 'app-gifts',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    AdminLoadingScreenComponent
  ],
  templateUrl: './Gifts.component.html',
  styleUrls: ['./Gifts.component.css']
})
export class GiftsComponent implements OnInit, OnDestroy {
  gifts: Gift[] = [];
  promotions: Promotion[] = [];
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

  // Popup thêm mới Gift
  showAddPopup = false;
  newGiftPromotionId = 0;
  newGiftMilestoneId = 0;
  isAdding = false;
  selectedPromotionImage: string | null = null;

  // Popup edit Gift
  showEditPopup = false;
  isEditing = false;
  editingGift: Gift | null = null;
  editGiftPromotionId = 0;
  editGiftMilestoneId = 0;
  selectedEditPromotionImage: string | null = null;

  // Toast notification states
  addSuccess: string | null = null;
  editSuccess: string | null = null;
  error: string | null = null;

  // Services
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private giftsService = inject(GiftsService);
  private promotionsService = inject(PromotionsService);
  private milestonesService = inject(MilestonesService);

  constructor() { }

  ngOnInit() {
    this.loadGifts();
    this.loadPromotions();
    this.loadMilestones();
  }

  ngOnDestroy() {
    // Cleanup if needed
  }

  // Hiển thị thông tin phân trang
  getDisplayInfo(): string {
    if (this.totalItems === 0) {
      return 'Không có quà tặng nào';
    }
    return `Hiển thị ${this.gifts.length} quà tặng trong tổng số ${this.totalItems} quà tặng (Trang ${this.currentPage}/${this.totalPages})`;
  }

  // Pagination methods
  goToPage(page: number): void {
    if (page !== this.currentPage && page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadGifts();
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

  private loadGifts() {
    this.isLoading = true;
    this.hasError = false;
    this.error = null;
    this.isLoadingPagination = true;

    console.log('🔄 Đang tải danh sách quà tặng trang:', this.currentPage);

    this.giftsService.getGiftsList(this.currentPage).subscribe({
      next: (response) => {
        console.log('✅ Response từ BE:', response);

        if (response && !response.error && response.data) {
          // Lấy data từ response (API trả về trực tiếp array)
          this.gifts = response.data || [];
          this.totalItems = response.data?.length || 0;
          this.currentPage = 1;
          this.totalPages = 1;
          this.itemsPerPage = this.gifts.length;

          console.log('📊 Thông tin quà tặng:', {
            currentPage: this.currentPage,
            totalPages: this.totalPages,
            totalItems: this.totalItems,
            itemsPerPage: this.itemsPerPage,
            giftsCount: this.gifts.length
          });
        } else {
          console.error('❌ Response lỗi:', response);
          this.hasError = true;
          this.error = response?.message || 'Có lỗi xảy ra khi tải danh sách quà tặng';
        }

        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('❌ Lỗi khi tải danh sách quà tặng:', error);
        this.hasError = true;
        this.error = 'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.';
        this.isLoading = false;
        this.isLoadingPagination = false;
        this.cdr.detectChanges();
      }
    });
  }

  private loadPromotions() {
    this.promotionsService.getAllPromotions().subscribe({
      next: (response) => {
        if (response && !response.error && response.data) {
          this.promotions = response.data;
          console.log('Loaded promotions:', this.promotions); // Debug log
        } else {
          console.error('Error in promotions response:', response);
        }
      },
      error: (error) => {
        console.error('Error loading promotions:', error);
      }
    });
  }

  private loadMilestones() {
    this.milestonesService.getAllMilestones().subscribe({
      next: (milestones) => {
        this.milestones = milestones;
      },
      error: (error) => {
        console.error('Error loading milestones:', error);
      }
    });
  }

  retry() {
    this.loadGifts();
  }

  // Hiển thị popup thêm mới
  openAddPopup() {
    this.showAddPopup = true;
    this.newGiftPromotionId = 0;
    this.newGiftMilestoneId = 0;
    this.selectedPromotionImage = null;

    // Đảm bảo có dữ liệu promotions
    if (this.promotions.length === 0) {
      this.loadPromotions();
    }
  }

  // Đóng popup thêm mới
  closeAddPopup() {
    this.showAddPopup = false;
    this.newGiftPromotionId = 0;
    this.newGiftMilestoneId = 0;
    this.selectedPromotionImage = null;
  }

  // Hiển thị popup chỉnh sửa
  openEditPopup(gift: Gift) {
    this.editingGift = { ...gift };
    this.editGiftPromotionId = gift.promotion.id;
    this.editGiftMilestoneId = gift.milestone.id;
    this.selectedEditPromotionImage = gift.promotion.image;
    this.showEditPopup = true;
  }

  // Đóng popup chỉnh sửa
  closeEditPopup() {
    this.showEditPopup = false;
    this.editingGift = null;
    this.editGiftPromotionId = 0;
    this.editGiftMilestoneId = 0;
    this.selectedEditPromotionImage = null;
  }

  // Xác nhận thêm quà tặng mới
  confirmAdd() {
    if (!this.newGiftPromotionId || !this.newGiftMilestoneId) {
      this.error = 'Vui lòng chọn khuyến mãi và mốc thành viên!';
      return;
    }

    this.isAdding = true;
    this.clearMessages();

    const newGift: CreateGiftRequest = {
      id_promotion: this.newGiftPromotionId,
      id_milestone: this.newGiftMilestoneId
    };

    this.giftsService.addGift(newGift).subscribe({
      next: (response) => {
        if (!response.error) {
          this.addSuccess = `Thêm quà tặng thành công!`;
          this.loadGifts();

          setTimeout(() => {
            this.addSuccess = null;
            this.cdr.detectChanges();
          }, 4000);

          this.showAddPopup = false;
          this.newGiftPromotionId = 0;
          this.newGiftMilestoneId = 0;
        } else {
          this.error = response.message || 'Có lỗi xảy ra khi thêm quà tặng!';
        }

        this.isAdding = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Lỗi khi thêm quà tặng:', error);
        this.isAdding = false;

        let errorMessage = 'Có lỗi xảy ra khi thêm quà tặng!';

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

  // Xác nhận chỉnh sửa quà tặng
  confirmEdit() {
    if (!this.editGiftPromotionId || !this.editGiftMilestoneId || !this.editingGift) {
      this.error = 'Vui lòng chọn khuyến mãi và mốc thành viên!';
      return;
    }

    const giftId = this.editingGift?.id;
    if (!giftId) {
      this.error = 'Không thể xác định quà tặng cần cập nhật!';
      return;
    }

    this.isEditing = true;
    this.clearMessages();

    const updateData = {
      id_promotion: this.editGiftPromotionId,
      id_milestone: this.editGiftMilestoneId
    };

    this.giftsService.updateGift(giftId, updateData).subscribe({
      next: (response) => {
        if (!response.error) {
          this.editSuccess = `Cập nhật quà tặng thành công!`;
          this.loadGifts();

          setTimeout(() => {
            this.editSuccess = null;
            this.cdr.detectChanges();
          }, 4000);

          this.closeEditPopup();
        } else {
          this.error = response.message || 'Có lỗi xảy ra khi cập nhật quà tặng!';
        }

        this.isEditing = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Lỗi khi cập nhật quà tặng:', error);
        this.isEditing = false;

        let errorMessage = 'Có lỗi xảy ra khi cập nhật quà tặng!';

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

  // Helper methods để lấy tên promotion và milestone
  getPromotionName(id: number): string {
    const promotion = this.promotions.find(p => p.id === id);
    return promotion ? promotion.name : 'N/A';
  }

  getMilestoneName(id: number): string {
    const milestone = this.milestones.find(m => m.id === id);
    return milestone ? milestone.name : 'N/A';
  }

  onPromotionChange(event: Event) {
    const select = event.target as HTMLSelectElement;
    const promotionId = Number(select.value);
    console.log('Selected promotion ID:', promotionId); // Debug log
    const promotion = this.promotions.find(p => p.id === promotionId);
    console.log('Found promotion:', promotion); // Debug log
    this.selectedPromotionImage = promotion?.image || null;
  }

  onEditPromotionChange(event: Event) {
    const select = event.target as HTMLSelectElement;
    const promotionId = Number(select.value);
    const promotion = this.promotions.find(p => p.id === promotionId);
    this.selectedEditPromotionImage = promotion?.image || null;
  }
}
