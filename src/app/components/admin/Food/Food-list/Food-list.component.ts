import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject, AfterViewInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FoodsService } from '../../../../services/foods.service';
import { CategoryFoodService } from '../../../../services/category-food.service';
import { Foods, FoodType } from '../../../../models/foods';
import { HttpErrorResponse } from '@angular/common/http';
import { AlertService } from '../../../../services/alert.service';

import { AdminLoadingScreenComponent } from '../../../shared/spinner/admin-loading-screen.component';

// Declare Fancybox to avoid TypeScript errors
declare const Fancybox: any;

@Component({
  selector: 'app-food-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    AdminLoadingScreenComponent
  ],
  templateUrl: './Food-list.component.html',
  styleUrls: ['./Food-list.component.css']
})
export class FoodListComponent implements OnInit, OnDestroy, AfterViewInit {
  foods: Foods[] = [];
  foodTypes: FoodType[] = [];
  isLoading = false;
  hasError = false;
  showScrollButton = false;

  // Pagination properties
  currentPage: number = 1;
  totalPages: number = 1;
  totalItems: number = 0;
  itemsPerPage: number = 2;
  paginationLinks: any[] = [];
  isLoadingPagination: boolean = false;

  // Toast notification states
  error: string | null = null;

  // Selected food for detail view
  selectedFood: Foods | null = null;

  // Services
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private foodsService = inject(FoodsService);
  private categoryFoodService = inject(CategoryFoodService);
  private alertService = inject(AlertService);

  constructor() { }

  @HostListener('window:scroll', ['$event'])
  onWindowScroll() {
    // Hiển thị nút khi scroll xuống 100px và màn hình nhỏ hơn 768px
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
    this.loadFoods(1);
    this.loadFoodTypes();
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
      const fancyboxConfig = {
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
      };

      Fancybox.bind('[data-fancybox="food-images"]', fancyboxConfig);
      Fancybox.bind('[data-fancybox="food-images-mobile"]', fancyboxConfig);
    }
  }

  private loadFoods(page: number = 1) {
    this.isLoading = true;
    this.hasError = false;
    this.currentPage = page;

    this.foodsService.getFoodsList(page).subscribe({
      next: (response) => {
        if (!response.error) {
          this.foods = response.data.data;
          this.currentPage = response.data.current_page;
          this.totalPages = response.data.last_page;
          this.totalItems = response.data.total;
          this.itemsPerPage = response.data.per_page;
          this.paginationLinks = response.data.links;
        }
        this.isLoading = false;
        this.cdr.detectChanges();

        // Reinit Fancybox after data load
        setTimeout(() => this.initFancybox(), 100);
      },
      error: (error) => {
        console.error('❌ Lỗi khi tải danh sách món ăn:', error);
        this.hasError = true;
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  private loadFoodTypes() {
    this.categoryFoodService.getAllFoodTypes().subscribe({
      next: (foodTypes) => {
        this.foodTypes = foodTypes;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('❌ Lỗi khi tải danh sách loại món ăn:', error);
        this.alertService.showError('LỖI TẢI DỮ LIỆU', 'Không thể tải danh sách loại món ăn');
      }
    });
  }

  retry() {
    this.loadFoods(this.currentPage);
  }


  clearMessages(): void {
    this.error = null;
  }

  formatPrice(price: number): string {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })
      .format(price)
      .replace('₫', 'VND');
  }

  getFoodTypeName(id_type_food: number): string {
    const foodType = this.foodTypes.find(type => type.id === id_type_food);
    return foodType ? foodType.name : 'Không xác định';
  }

  onImageError(event: any) {
    event.target.src = 'assets/img/default-food.png';
  }

  // View food detail
  viewFoodDetail(foodId: number): void {
    const found = this.foods?.find((food: Foods) => food.id === foodId);
    if (found) {
      this.selectedFood = found;
    }
  }

  // Pagination methods
  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages && page !== this.currentPage) {
      this.loadFoods(page);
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
      return 'Không có món ăn nào';
    }
    return `Hiển thị ${this.foods.length} món ăn trong tổng số ${this.totalItems} món ăn (Trang ${this.currentPage}/${this.totalPages})`;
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
