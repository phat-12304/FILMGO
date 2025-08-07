import {
  AfterViewInit,
  Component,
  OnInit,
  OnDestroy,
  ElementRef,
  Inject,
  PLATFORM_ID,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { AlertService } from '../../services/alert.service';
import { DeleteConfirmationComponent } from '../shared/delete-confirmation/delete-confirmation.component';
import { MUserData } from '../../models/MUserData';
import { Subscription } from 'rxjs';
import { NavigationEnd } from '@angular/router';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DeleteConfirmationComponent],
})
export class HeaderComponent implements OnInit, AfterViewInit, OnDestroy {
  showUserMenu: boolean = false;
  showSearch: boolean = false;
  searchQuery: string = '';
  user: any = { name: null, email: null, image: null, role: null };
  showMobileMenu: boolean = false;
  showLogoutConfirm: boolean = false;
  isLoggingOut: boolean = false;
  userSubscription?: Subscription;

  constructor(
    private router: Router,
    private authService: AuthService,
    private alertService: AlertService,
    private elementRef: ElementRef,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngAfterViewInit(): void {
    this.loadUserData();
  }

  ngOnInit(): void {
    // Only add document event listener in browser environment
    if (isPlatformBrowser(this.platformId)) {
      // Thêm sự kiện click toàn cục để đóng dropdown
      document.addEventListener(
        'click',
        this.closeUserMenuOnClickOutside.bind(this)
      );

      // Subscribe to router events to close mobile menu on navigation
      this.router.events.subscribe((event) => {
        if (event instanceof NavigationEnd) {
          // Close mobile menu when navigating to a new page
          this.showMobileMenu = false;
        }
      });
    }

    // Subscribe to user data changes
    this.userSubscription = this.authService.userDataChanged.subscribe(() => {
      console.log(
        'HeaderComponent: Received userDataChanged event, reloading user data...'
      );
      this.loadUserData();
    });
  }

  ngOnDestroy(): void {
    // Only remove document event listener in browser environment
    if (isPlatformBrowser(this.platformId)) {
      // Xóa sự kiện khi component bị hủy
      document.removeEventListener(
        'click',
        this.closeUserMenuOnClickOutside.bind(this)
      );
    }

    // Unsubscribe to prevent memory leaks
    if (this.userSubscription) {
      this.userSubscription.unsubscribe();
    }
  }

  // Đóng mobile menu khi click vào navigation link
  closeMobileMenu(): void {
    this.showMobileMenu = false;
  }

  // Đóng dropdown menu khi click ra ngoài
  closeUserMenuOnClickOutside(event: MouseEvent): void {
    // Kiểm tra xem dropdown có đang mở hay không
    if (!this.showUserMenu) return;

    // Lấy phần tử được click
    const clickedElement = event.target as HTMLElement;

    // Kiểm tra xem click có nằm trong dropdown hay button mở dropdown không
    const isClickInsideDropdown = this.elementRef.nativeElement
      .querySelector('.user-dropdown-menu')
      ?.contains(clickedElement);
    const isClickOnButton = this.elementRef.nativeElement
      .querySelector('.user-menu-button')
      ?.contains(clickedElement);

    // Nếu click không phải trong dropdown hoặc trên button, đóng dropdown
    if (!isClickInsideDropdown && !isClickOnButton) {
      this.showUserMenu = false;
    }
  }

  // Xử lý sự kiện click vào dropdown toggle
  toggleUserMenu(event: Event): void {
    event.stopPropagation(); // Ngăn sự kiện lan ra document
    this.showUserMenu = !this.showUserMenu;
  }

  loadUserData(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return; // Skip localStorage access on server
    }

    const userData = localStorage.getItem('user');
    if (userData) {
      try {
        this.user = JSON.parse(userData);
        console.log('Loaded user data from localStorage:', this.user.name);
        console.log('type:', typeof this.user);

        if (
          !this.user.image ||
          this.user.image === '' ||
          this.user.image === null
        ) {
          this.user.image = 'assets/img/user_default.jpg';
        }

        if (!this.user.email || !this.user.name) {
          console.log('Missing user info, calling getMe API...');
          this.authService.getMe().subscribe({
            next: (response) => {
              if (response && response.data) {
                this.user = response.data;
                console.log('Loaded user data from localStorage 2:', this.user);
                // CHỈ LƯU NẾU ĐANG Ở TRANG KHÔNG PHẢI LOGIN
                if (this.router.url !== '/login') {
                  localStorage.setItem('user', JSON.stringify(this.user));
                }
              }
            },
            error: (error) => {
              console.error('Không thể lấy thông tin người dùng', error);
            },
          });
        }
      } catch (error) {
        console.error('Lỗi xử lý dữ liệu người dùng:', error);
        this.user = { name: null, email: null, image: null, role: null };
      }
    } else {
      // Không có localStorage user, thử gọi getMe
      if (this.router.url !== '/login') {
        this.authService.getMe().subscribe({
          next: (response) => {
            if (response && response.data) {
              this.user = response.data;
              localStorage.setItem('user', JSON.stringify(this.user));
            }
          },
          error: (error) => {
            console.error('Không thể lấy thông tin người dùng từ API', error);
            this.user = { name: null, email: null, image: null, role: null };
          },
        });
      }
    }
  }

  isAdmin(): boolean {
    return this.user && this.user.role === 'admin';
  }

  onSearch() {
    if (this.searchQuery && this.searchQuery.trim() !== '') {
      const query = this.searchQuery.trim();
      // Clear search query
      this.searchQuery = '';
      // Close mobile menu if open
      this.showMobileMenu = false;
      // Navigate to search page
      this.router.navigate(['/search'], {
        queryParams: { query: query },
      });
    }
  }

  onSearchKeyPress(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      event.preventDefault();
      // Use mobile search if mobile menu is open, otherwise use desktop search
      if (this.showMobileMenu) {
        this.onMobileSearch();
      } else {
        this.onSearch();
      }
    }
  }

  // Mobile search method
  onMobileSearch() {
    if (this.searchQuery && this.searchQuery.trim() !== '') {
      const query = this.searchQuery.trim();
      // Clear search query
      this.searchQuery = '';
      // Close mobile menu
      this.showMobileMenu = false;
      // Navigate to search page
      this.router.navigate(['/search'], {
        queryParams: { query: query },
      });
    }
  }

  onLogout(): void {
    // Hiển thị confirm dialog tùy chỉnh
    this.showLogoutConfirm = true;
  }

  onLogoutConfirm(): void {
    this.isLoggingOut = true;
    this.showLogoutConfirm = false;

    // Gọi API logout
    this.authService.logout().subscribe({
      next: () => {
        // Xóa toàn bộ dữ liệu trong localStorage
        localStorage.clear();

        // Reset user data trong component
        this.user = { name: null, email: null, image: null, role: null };
        this.showUserMenu = false;

        // Hiển thị thông báo thành công
        this.alertService.showSuccess(
          'Đăng xuất thành công',
          'Hẹn gặp lại bạn!'
        );

        // Chuyển hướng về trang login và replace history để không thể quay lại
        this.router.navigate(['/login']).then(() => {
          // Clear history để không thể quay lại trang trước bằng nút back
          window.history.replaceState(null, '', '/login');

          // Reload trang để đảm bảo state được reset hoàn toàn
          window.location.reload();
        });
      },
      error: (error) => {
        console.error('Đăng xuất thất bại', error);
        this.isLoggingOut = false;
        // Vẫn xóa dữ liệu local và redirect ngay cả khi API lỗi
        localStorage.clear();
        this.user = { name: null, email: null, image: null, role: null };
        this.showUserMenu = false;
        this.alertService.showError(
          'Đã xảy ra lỗi khi đăng xuất',
          'Nhưng bạn vẫn được đăng xuất an toàn'
        );
        this.router.navigate(['/login']).then(() => {
          window.history.replaceState(null, '', '/login');
          window.location.reload();
        });
      },
    });
  }

  onLogoutCancel(): void {
    this.showLogoutConfirm = false;
    this.isLoggingOut = false;
  }
}
