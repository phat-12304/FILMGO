// Movies-list.component.ts - Simplified version
import { Component, OnInit, OnDestroy, ChangeDetectorRef, AfterViewInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MoviesService } from '../../../../services/movies.service';
import { Movies } from '../../../../models/movies';
import { TitleCasePipe } from '../../../../pipes/title-case.pipe';
import { AdminLoadingScreenComponent } from '../../../shared/spinner/admin-loading-screen.component';

// Declare Fancybox to avoid TypeScript errors
declare const Fancybox: any;

@Component({
  selector: 'app-movies-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    TitleCasePipe,
    AdminLoadingScreenComponent
  ],
  templateUrl: './Movies-list.component.html',
  styleUrls: ['./Movies-list.component.css']
})
export class MoviesListComponent implements OnInit, OnDestroy, AfterViewInit {
  isLoading = true;
  hasError = false;
  movies: Movies[] = [];
  showScrollButton = false;

  // Thông tin phân trang từ BE
  currentPage = 1;
  totalPages = 1;
  totalItems = 0;
  itemsPerPage = 2;
  paginationLinks: any[] = [];
  isLoadingPagination = false;

  // Toast notification states
  error: string | null = null;

  // Responsive view control
  isMobileView = false;

  // Selected movie for detail view
  selectedMovie: Movies | null = null;

  constructor(
    private cdr: ChangeDetectorRef,
    private router: Router,
    private moviesService: MoviesService,
  ) { }

  @HostListener('window:scroll', ['$event'])
  onWindowScroll() {
    const scrollPosition = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    const screenWidth = window.innerWidth;
    this.showScrollButton = scrollPosition > 100 && screenWidth <= 768;
  }

  @HostListener('window:resize', ['$event'])
  onWindowResize() {
    this.checkScreenSize();
  }

  scrollToBottom() {
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: 'smooth'
    });
  }

  private checkScreenSize() {
    const wasMobileView = this.isMobileView;
    this.isMobileView = window.innerWidth <= 768;

    // Chỉ trigger change detection nếu có thay đổi
    if (wasMobileView !== this.isMobileView) {
      this.cdr.detectChanges();
    }
  }

  ngOnInit() {
    this.checkScreenSize();
    this.loadMovies();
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
      Fancybox.bind('[data-fancybox="movie-images"]', {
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
      return 'Không Có Phim Nào';
    }
    return `Hiển Thị ${this.movies.length} Phim Trong Tổng Số ${this.totalItems} Phim (Trang ${this.currentPage}/${this.totalPages})`;
  }

  // Pagination methods
  goToPage(page: number): void {
    if (page !== this.currentPage && page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadMovies();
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

  private loadMovies() {
    this.isLoading = true;
    this.hasError = false;
    this.error = null;
    this.isLoadingPagination = true;

    console.log('🔄 Đang Tải Danh Sách Phim Trang:', this.currentPage);

    this.moviesService.getMoviesList(this.currentPage).subscribe({
      next: (response) => {
        console.log('✅ Response từ BE:', response);

        if (response && !response.error && response.data) {
          // Lấy data từ response
          this.movies = response.data.data || [];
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
            moviesCount: this.movies.length
          });

          this.isLoading = false;
          this.hasError = false;
          this.isLoadingPagination = false;
          this.cdr.detectChanges();
        } else {
          console.error('❌ Response không hợp lệ:', response);
          this.handleError('Dữ liệu không hợp lệ từ server');
        }
      },
      error: (error) => {
        console.error('❌ Lỗi khi tải danh sách phim:', error);
        this.handleError('Không thể kết nối đến server');
      }
    });
  }

  private handleError(message: string) {
    this.isLoading = false;
    this.hasError = true;
    this.error = message;
    this.isLoadingPagination = false;
    this.cdr.detectChanges();
  }

  retry() {
    this.loadMovies();
  }


  clearMessages(): void {
    this.error = null;
  }

  getItemIndex(index: number): number {
    return (this.currentPage - 1) * this.itemsPerPage + index + 1;
  }

  onImageError(event: any) {
    event.target.src = 'assets/img/default-movie.jpg';
  }

  // View movie detail
  viewMovieDetail(movieId: number): void {
    const found = this.movies?.find((movie: Movies) => movie.id === movieId);
    if (found) {
      this.selectedMovie = found;
    }
  }
}

