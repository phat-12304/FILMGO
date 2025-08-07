// header.component.ts
import { Component, OnInit, OnDestroy, ElementRef, HostListener } from '@angular/core';
import { Router, NavigationEnd, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../services/auth.service';
import { AlertService } from '../../../services/alert.service';
import { DeleteConfirmationComponent } from '../../shared/delete-confirmation/delete-confirmation.component';
import { Subscription } from 'rxjs';
import { filter, map } from 'rxjs/operators';
import { RouterModule } from '@angular/router';
import { NotificationService, NotificationDto } from '../../../services/notification.service';
import { AdminLoadingScreenComponent } from '../../shared/spinner/admin-loading-screen.component';
import { ThemeService } from '../../../services/theme.service';

// Thêm interface cho notification
interface Notification {
  userName: string;
  avatar: string;
  message: string;
  time: string;
  exactTime: string;
  read: boolean;
}

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, DeleteConfirmationComponent, RouterModule, AdminLoadingScreenComponent],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})
// header.component.ts cần có ng-content

export class HeaderComponent implements OnInit, OnDestroy {
  isCategoryMenuOpen = false;
  isFoodMenuOpen = false;
  isGiftMenuOpen = false; // Thêm biến mới cho menu quà tặng
  isCinemaMenuOpen = false;
  isStaffMenuOpen = false;
  isProfileOpen = false;
  isSidebarOpen = true;
  user: any = null;
  isSmallScreen = false;
  isStaffRoute = false;
  private userSubscription: Subscription | null = null;

  // Biến cho confirm dialog
  showLogoutConfirm = false;
  isLoggingOut = false;

  // Notification system
  isNotificationOpen: boolean = false;
  activeTab: 'latest' | 'all' = 'latest';
  unreadNotifications: number = 0;
  notifications: Notification[] = [];

  pageTitle: string = '';
  pageIcon: string = 'fa-film';
  isShowLoadingScreen = false;

  constructor(
    private router: Router,
    private authService: AuthService,
    private alertService: AlertService,
    private elementRef: ElementRef,
    private activatedRoute: ActivatedRoute,
    private notificationService: NotificationService, // Thêm service vào constructor
    private themeService: ThemeService
  ) {
    this.checkScreenSize();
  }

  @HostListener('window:resize')
  onResize() {
    this.checkScreenSize();
  }

  private checkScreenSize() {
    this.isSmallScreen = window.innerWidth <= 1024;
    if (this.isSmallScreen) {
      this.isSidebarOpen = false;
    } else {
      this.isSidebarOpen = true;
    }
  }

  ngOnInit(): void {
    this.updatePageHeader();
    this.checkCurrentRoute();
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.updatePageHeader();
      this.checkCurrentRoute();
    });
    this.loadUserData();
    // Thêm sự kiện click toàn cục để đóng dropdown
    document.addEventListener('click', this.closeProfileMenuOnClickOutside.bind(this));
    this.userSubscription = this.authService.userDataChanged.subscribe(() => {
      this.loadUserData();
    });
    this.calculateUnreadCount();
  }

  updatePageHeader(): void {
    this.pageTitle = this.getTitleFromRoute(this.activatedRoute) || this.getTitleFromUrl(this.router.url);
    this.pageIcon = this.getIconFromUrl(this.router.url);
  }

  checkCurrentRoute(): void {
    this.isStaffRoute = this.router.url.startsWith('/staff');
  }

  ngOnDestroy(): void {
    // Xóa sự kiện khi component bị hủy
    document.removeEventListener('click', this.closeProfileMenuOnClickOutside.bind(this));

    // Unsubscribe to prevent memory leaks
    if (this.userSubscription) {
      this.userSubscription.unsubscribe();
    }
  }

  toggleSidebar() {
    this.isSidebarOpen = !this.isSidebarOpen;
  }

  loadUserData(): void {
    // Lấy thông tin user từ localStorage
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        this.user = JSON.parse(userStr);
        console.log('Admin Header: Loaded user data from localStorage:', this.user);

        // Chỉ set ảnh mặc định nếu image là null, undefined hoặc chuỗi rỗng
        if (!this.user.image || this.user.image === '' || this.user.image === null) {
          this.user.avatar = 'assets/img/user_default.jpg';
        } else {
          // Sử dụng image từ user data làm avatar
          this.user.avatar = this.user.image;
        }

        // Nếu không có email hoặc name, gọi API để lấy thông tin đầy đủ
        if (!this.user.email || !this.user.name) {
          console.log('Admin Header: Missing user info, calling getMe API...');
          this.authService.getMe().subscribe({
            next: (response) => {
              if (response && response.data) {
                this.user = response.data;
                // Set avatar từ image field
                if (this.user.image) {
                  this.user.avatar = this.user.image;
                } else {
                  this.user.avatar = 'assets/img/user_default.jpg';
                }
                console.log('Admin Header: Updated user data from API:', this.user);
                localStorage.setItem('user', JSON.stringify(this.user));
              }
            },
            error: (error) => console.error('Không thể lấy thông tin người dùng', error)
          });
        }
      } catch (error) {
        console.error('Lỗi xử lý dữ liệu người dùng:', error);
        this.user = { name: null, email: null, avatar: 'assets/img/user_default.jpg' };
      }
    } else {
      console.log('Admin Header: No user data in localStorage, trying to get from API...');
      // Nếu không có data trong localStorage, thử gọi API
      this.authService.getMe().subscribe({
        next: (response) => {
          if (response && response.data) {
            this.user = response.data;
            // Set avatar từ image field
            if (this.user.image) {
              this.user.avatar = this.user.image;
            } else {
              this.user.avatar = 'assets/img/user_default.jpg';
            }
            console.log('Admin Header: Got user data from API:', this.user);
            localStorage.setItem('user', JSON.stringify(this.user));
          }
        },
        error: (error) => {
          console.error('Không thể lấy thông tin người dùng từ API', error);
          this.user = { name: null, email: null, avatar: 'assets/img/user_default.jpg' };
        }
      });
    }
  }

  closeProfileMenuOnClickOutside(event: MouseEvent): void {
    if (!this.isProfileOpen) return;

    const clickedElement = event.target as HTMLElement;
    const dropdownMenu = this.elementRef.nativeElement.querySelector('.user-dropdown-menu');
    const profileButton = this.elementRef.nativeElement.querySelector('button');

    if (!dropdownMenu?.contains(clickedElement) && !profileButton?.contains(clickedElement)) {
      this.isProfileOpen = false;
    }
  }

  toggleProfile(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.isProfileOpen = !this.isProfileOpen;
  }

  toggleCategoryMenu(event: Event): void {
    event.preventDefault();
    this.isCategoryMenuOpen = !this.isCategoryMenuOpen;
    // Close other menus
    this.isFoodMenuOpen = false;
    this.isGiftMenuOpen = false;
    this.isCinemaMenuOpen = false;
    this.isStaffMenuOpen = false;
  }

  toggleFoodMenu(event: Event): void {
    event.preventDefault();
    this.isFoodMenuOpen = !this.isFoodMenuOpen;
    // Close other menus
    this.isCategoryMenuOpen = false;
    this.isGiftMenuOpen = false;
    this.isCinemaMenuOpen = false;
    this.isStaffMenuOpen = false;
  }

  toggleGiftMenu(event: Event): void {
    event.preventDefault();
    this.isGiftMenuOpen = !this.isGiftMenuOpen;
    // Close other menus
    this.isCategoryMenuOpen = false;
    this.isFoodMenuOpen = false;
    this.isCinemaMenuOpen = false;
    this.isStaffMenuOpen = false;
  }

  toggleCinemaMenu(event: Event): void {
    event.preventDefault();
    this.isCinemaMenuOpen = !this.isCinemaMenuOpen;
    // Close other menus
    this.isCategoryMenuOpen = false;
    this.isFoodMenuOpen = false;
    this.isGiftMenuOpen = false;
    this.isStaffMenuOpen = false;
  }

  toggleStaffMenu(event: Event): void {
    event.preventDefault();
    this.isStaffMenuOpen = !this.isStaffMenuOpen;
    // Close other menus
    this.isCategoryMenuOpen = false;
    this.isFoodMenuOpen = false;
    this.isGiftMenuOpen = false;
    this.isCinemaMenuOpen = false;
  }

  logout(): void {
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
        this.user = null;

        // Hiển thị thông báo thành công
        this.alertService.showSuccess('Đăng xuất thành công', 'Hẹn gặp lại bạn!');

        // Chuyển hướng về trang login và replace history để không thể quay lại
        this.router.navigate(['/login']).then(() => {
          // Clear history để không thể quay lại trang admin bằng nút back
          window.history.replaceState(null, '', '/login');

          // Reload trang để đảm bảo state được reset hoàn toàn
          window.location.reload();
        });
      },
      error: (error) => {
        console.error('Logout error:', error);
        this.isLoggingOut = false;
        // Vẫn xóa dữ liệu local và redirect ngay cả khi API lỗi
        localStorage.clear();
        this.user = null;
        this.alertService.showError('Đã xảy ra lỗi khi đăng xuất', 'Nhưng bạn vẫn được đăng xuất an toàn');
        this.router.navigate(['/login']).then(() => {
          window.history.replaceState(null, '', '/login');
          window.location.reload();
        });
      }
    });
  }

  onLogoutCancel(): void {
    this.showLogoutConfirm = false;
    this.isLoggingOut = false;
  }

  goToHome(): void {
    this.router.navigate(['/home']);
  }

  // Notification logic
  toggleNotifications(event: Event): void {
    event.stopPropagation();
    this.isNotificationOpen = !this.isNotificationOpen;
    if (this.isNotificationOpen) {
      this.fetchNotifications();
    }
  }

  setActiveTab(tab: 'latest' | 'all'): void {
    this.activeTab = tab;
  }

  markAllAsRead(): void {
    this.notifications.forEach(notification => notification.read = true);
    this.unreadNotifications = 0;
  }

  calculateUnreadCount(): void {
    this.unreadNotifications = this.notifications.filter(notification => !notification.read).length;
  }

  fetchNotifications(): void {
    this.notificationService.getNotifications().subscribe({
      next: (response) => {
        if (!response.error && Array.isArray(response.data)) {
          this.notifications = response.data.map((item: NotificationDto) => ({
            userName: item.user_name,
            avatar: item.avatar,
            message: item.message,
            time: item.time,
            exactTime: item.exact_time,
            read: false // Nếu BE chưa trả về trạng thái read
          }));
          this.calculateUnreadCount();
        } else {
          this.notifications = [];
          this.unreadNotifications = 0;
        }
      },
      error: (err) => {
        this.notifications = [];
        this.unreadNotifications = 0;
      }
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    // Đóng dropdown khi click bên ngoài
    if (!this.isNotificationOpen) return;
    const clickTarget = event.target as HTMLElement;
    const notificationElement = this.elementRef.nativeElement.querySelector('.notification-dropdown');
    const bellElement = this.elementRef.nativeElement.querySelector('.fa-bell')?.closest('button');
    if (notificationElement && !notificationElement.contains(clickTarget) && bellElement && !bellElement.contains(clickTarget)) {
      this.isNotificationOpen = false;
    }
  }

  setDynamicPageTitle(): void {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      map(() => {
        let route = this.activatedRoute.firstChild;
        while (route?.firstChild) {
          route = route.firstChild;
        }
        return route?.snapshot.data['title'] || this.getTitleFromUrl(this.router.url);
      })
    ).subscribe(title => {
      this.pageTitle = title;
    });
  }

  getTitleFromUrl(url: string): string {
    // Staff routes
    if (url.includes('/staff/dashboard')) return 'Quản lý suất chiếu';
    if (url.includes('/staff/profile')) return 'Hồ sơ Staff';
    if (url.includes('/staff/verification-history')) return 'Lịch sử soát vé';
    if (url.includes('/staff/statistics')) return 'Thống kê Staff';
    if (url.includes('/staff/change-password')) return 'Đổi mật khẩu';

    // Admin routes
    if (url.includes('dashboard')) return 'Thống kê';
    if (url.includes('profile')) return 'Thông tin cá nhân';
    if (url.includes('customer')) return 'Quản lí khách hàng';
    if (url.includes('staff-list')) return 'Quản lí nhân viên';
    if (url.includes('typestaff-list')) return 'Quản lí thể loại nhân viên';
    if (url.includes('movies-list')) return 'Quản lí phim';
    if (url.includes('movietypes')) return 'Quản lí thể loại phim';
    if (url.includes('actors')) return 'Quản lí diễn viên';
    if (url.includes('directors')) return 'Quản lí đạo diễn';
    if (url.includes('rooms-list')) return 'Quản lí phòng chiếu';
    if (url.includes('showtimes-list')) return 'Quản lí suất chiếu';
    if (url.includes('typesticket-list')) return 'Quản lí loại vé';
    if (url.includes('orderadmin')) return 'Quản lí đơn hàng';
    if (url.includes('food-list')) return 'Danh sách thức ăn';
    if (url.includes('categoryfood-list')) return 'Phân loại thức ăn';
    if (url.includes('promotions-list')) return 'Quản lí khuyến mãi';
    if (url.includes('gift-list')) return 'Quản lí quà tặng';
    if (url.includes('milestones')) return 'Quản lí cột mốc điểm';
    if (url.includes('change-password')) return 'Đổi mật khẩu';

    return this.isStaffRoute ? 'Staff Dashboard' : 'Quản lí Admin';
  }

  getIconFromUrl(url: string): string {
    // Staff routes
    if (url.includes('/staff/dashboard')) return 'fa-clock';
    if (url.includes('/staff/profile')) return 'fa-user-circle';
    if (url.includes('/staff/verification-history')) return 'fa-history';
    if (url.includes('/staff/statistics')) return 'fa-chart-bar';
    if (url.includes('/staff/change-password')) return 'fa-key';

    // Admin routes
    if (url.includes('dashboard')) return 'fa-chart-bar';
    if (url.includes('profile')) return 'fa-user-circle';
    if (url.includes('customer')) return 'fa-users';
    if (url.includes('staff-list')) return 'fa-user-tie';
    if (url.includes('typestaff-list')) return 'fa-user-cog';
    if (url.includes('movies-list')) return 'fa-film';
    if (url.includes('movietypes')) return 'fa-tags';
    if (url.includes('actors')) return 'fa-user-tie';
    if (url.includes('directors')) return 'fa-user-secret';
    if (url.includes('rooms-list')) return 'fa-door-open';
    if (url.includes('showtimes-list')) return 'fa-clock';
    if (url.includes('typesticket-list')) return 'fa-ticket-alt';
    if (url.includes('orderadmin')) return 'fa-shopping-cart';
    if (url.includes('food-list')) return 'fa-utensils';
    if (url.includes('categoryfood-list')) return 'fa-list';
    if (url.includes('promotions-list')) return 'fa-percentage';
    if (url.includes('gift-list')) return 'fa-gift';
    if (url.includes('milestones')) return 'fa-trophy';
    if (url.includes('change-password')) return 'fa-key';

    return this.isStaffRoute ? 'fa-user-tie' : 'fa-cogs';
  }

  // Đệ quy tìm title trong route snapshot
  getTitleFromRoute(route: ActivatedRoute): string | null {
    let child = route.firstChild;
    while (child) {
      if (child.snapshot.data && child.snapshot.data['title']) {
        return child.snapshot.data['title'];
      }
      child = child.firstChild;
    }
    return null;
  }

  goToChangePassword(): void {
    this.isShowLoadingScreen = true;
    this.router.navigate(['/admin/profile-admin']);
    // Lắng nghe sự kiện chuyển route để tắt loading đúng lúc
    const sub = this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd && event.urlAfterRedirects.startsWith('/admin/profile-admin')) {
        this.isShowLoadingScreen = false;
        setTimeout(() => {
          const el = document.getElementById('change-password-section');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 200);
        sub.unsubscribe();
      }
    });
  }
}
