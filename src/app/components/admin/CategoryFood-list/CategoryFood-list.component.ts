import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { CategoryFoodService } from '../../../services/category-food.service';
import { FoodType } from '../../../models/foods';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { AlertService } from '../../../services/alert.service';
import { AdminLoadingScreenComponent } from '../../shared/spinner/admin-loading-screen.component';

@Component({
  selector: 'app-category-food-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    AdminLoadingScreenComponent
  ],
  templateUrl: './CategoryFood-list.component.html',
  styleUrls: ['./CategoryFood-list.component.css']
})
export class CategoryFoodListComponent implements OnInit, OnDestroy {
  foodTypes: FoodType[] = [];
  isLoading = false;
  hasError = false;

  // Pagination properties
  currentPage: number = 1;
  totalPages: number = 1;
  totalItems: number = 0;
  itemsPerPage: number = 2;
  paginationLinks: any[] = [];
  isLoadingPagination: boolean = false;

  // Popup thêm mới Food Type
  showAddPopup = false;
  newFoodTypeName = '';
  isAdding = false;

  // Popup edit Food Type
  showEditPopup = false;
  isEditing = false;
  editingFoodType: FoodType | null = null;
  editFoodTypeName = '';

  // Toast notification states
  addSuccess: string | null = null;
  editSuccess: string | null = null;
  error: string | null = null;

  // Services
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private categoryFoodService = inject(CategoryFoodService);
  private alertService = inject(AlertService);

  constructor() { }

  ngOnInit() {
    this.loadFoodTypes(1);
  }

  ngOnDestroy() {
    // Cleanup if needed
  }

  private loadFoodTypes(page: number = 1) {
    this.isLoading = true;
    this.hasError = false;
    this.currentPage = page;

    this.categoryFoodService.getCategoryFoodsList(page).subscribe({
      next: (response) => {
        if (!response.error) {
          this.foodTypes = response.data.data;
          this.currentPage = response.data.current_page;
          this.totalPages = response.data.last_page;
          this.totalItems = response.data.total;
          this.itemsPerPage = response.data.per_page;
          this.paginationLinks = response.data.links;
        }
        this.isLoading = false;
        this.hasError = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Lỗi khi tải danh sách loại món ăn:', error);
        this.hasError = true;
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  retry() {
    this.loadFoodTypes(this.currentPage);
  }

  // Hiển thị popup thêm mới
  openAddPopup() {
    this.showAddPopup = true;
    this.newFoodTypeName = '';
  }

  // Đóng popup thêm mới
  closeAddPopup() {
    this.showAddPopup = false;
    this.newFoodTypeName = '';
  }

  // Hiển thị popup chỉnh sửa
  openEditPopup(type: FoodType) {
    this.editingFoodType = { ...type }; // Tạo bản sao để không ảnh hưởng đến dữ liệu gốc
    this.editFoodTypeName = type.name;
    this.showEditPopup = true;
  }

  // Đóng popup chỉnh sửa
  closeEditPopup() {
    this.showEditPopup = false;
    this.editingFoodType = null;
    this.editFoodTypeName = '';
  }

  // Xác nhận thêm loại món ăn mới
  async confirmAdd() {
    if (!this.newFoodTypeName.trim()) {
      this.error = 'Vui lòng nhập tên loại món ăn!';
      return;
    }

    this.isAdding = true;
    this.clearMessages();

    try {
      const response = await this.categoryFoodService.createFoodType({ name: this.newFoodTypeName.trim() }).toPromise();
      if (!response.error) {
        this.categoryFoodService.clearCache();
        this.addSuccess = `Thêm loại món ăn "${this.newFoodTypeName}" thành công!`;
        this.loadFoodTypes(1);

        setTimeout(() => {
          this.addSuccess = null;
          this.cdr.detectChanges();
        }, 4000);

        this.showAddPopup = false;
        this.newFoodTypeName = '';
        this.alertService.showSuccess(
          'THÊM THÀNH CÔNG!',
          `Đã thêm loại món ăn "${this.newFoodTypeName}" thành công.`
        );
      } else {
        this.error = response.message || 'Có lỗi xảy ra khi thêm loại món ăn!';
      }
    } catch (error) {
      this.alertService.showError(
        'CÓ LỖI XẢY RA!',
        'Không thể thêm loại món ăn. Vui lòng thử lại sau.'
      );
    } finally {
      this.isAdding = false;
      this.cdr.detectChanges();
    }
  }

  // Xác nhận chỉnh sửa loại món ăn
  async confirmEdit() {
    if (!this.editFoodTypeName.trim() || !this.editingFoodType) {
      this.error = 'Vui lòng nhập tên loại món ăn!';
      return;
    }

    this.isEditing = true;
    this.clearMessages();

    try {
      const response = await this.categoryFoodService.updateFoodType(
        this.editingFoodType.id,
        { name: this.editFoodTypeName.trim() }
      ).toPromise();
      if (!response.error) {
        this.categoryFoodService.clearCache();
        this.editSuccess = `Cập nhật loại món ăn thành công!`;

        // Cập nhật lại danh sách loại món ăn
        this.loadFoodTypes(this.currentPage);

        setTimeout(() => {
          this.editSuccess = null;
          this.cdr.detectChanges();
        }, 4000);

        this.closeEditPopup();
        this.alertService.showSuccess(
          'CẬP NHẬT THÀNH CÔNG!',
          `Đã cập nhật loại món ăn thành "${this.editFoodTypeName}" thành công.`
        );
      } else {
        this.error = response.message || 'Có lỗi xảy ra khi cập nhật loại món ăn!';
      }
    } catch (error) {
      this.alertService.showError(
        'CÓ LỖI XẢY RA!',
        'Không thể cập nhật loại món ăn. Vui lòng thử lại sau.'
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

  // Pagination methods
  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages && page !== this.currentPage) {
      this.loadFoodTypes(page);
    }
  }

  goToFirstPage(): void {
    this.goToPage(1);
  }

  goToLastPage(): void {
    this.goToPage(this.totalPages);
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

  getDisplayedPages(): number[] {
    const delta = 2;
    const range = [];
    const rangeWithDots = [];

    for (let i = Math.max(2, this.currentPage - delta);
      i <= Math.min(this.totalPages - 1, this.currentPage + delta);
      i++) {
      range.push(i);
    }

    if (this.currentPage - delta > 2) {
      rangeWithDots.push(1, -1);
    } else {
      rangeWithDots.push(1);
    }

    rangeWithDots.push(...range);

    if (this.currentPage + delta < this.totalPages - 1) {
      rangeWithDots.push(-1, this.totalPages);
    } else {
      rangeWithDots.push(this.totalPages);
    }

    return rangeWithDots.filter((item, index, array) => array.indexOf(item) === index && item <= this.totalPages);
  }

  getItemIndex(index: number): number {
    return (this.currentPage - 1) * this.itemsPerPage + index + 1;
  }

  getMaxDisplayedItem(): number {
    return Math.min(this.currentPage * this.itemsPerPage, this.totalItems);
  }

  // Hiển thị thông tin phân trang
  getDisplayInfo(): string {
    if (this.totalItems === 0) {
      return 'Không có loại món ăn nào';
    }
    return `Hiển thị ${this.foodTypes.length} loại món ăn trong tổng số ${this.totalItems} loại món ăn (Trang ${this.currentPage}/${this.totalPages})`;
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
}
