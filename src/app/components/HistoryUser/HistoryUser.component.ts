import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { MUserData } from '../../models/MUserData';
import {
  MTicketHistory,
  MTicketHistoryResponse,
  PaginationData,
  PaginationLink,
} from '../../models/MTicketHistory';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  UserMilestoneService,
  UserMilestoneData,
} from '../../services/user-milestone.service';
import { MilestonesService } from '../../services/milestones.service';
import { Milestone } from '../../models/milestone';
import { UserSidebarComponent } from '../shared/user-sidebar/user-sidebar.component';

@Component({
  selector: 'app-HistoryUser',
  templateUrl: './HistoryUser.component.html',
  styleUrls: ['./HistoryUser.component.css'],
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    UserSidebarComponent
  ]
})
export class HistoryUserComponent implements OnInit {
  getUserData: MUserData | null = null;
  isLoading: boolean = true;
  error: string | null = null;

  // Success messages
  avatarUpdateSuccess: string | null = null;

  // Avatar upload
  selectedFile: File | null = null;
  previewUrl: string | null = null;
  isUploadingAvatar: boolean = false;

  // Ticket history
  ticketHistory: MTicketHistory[] = [];
  isLoadingTickets: boolean = true;
  ticketError: string | null = null;

  // Pagination
  currentPage: number = 1;
  totalPages: number = 1;
  totalItems: number = 0;
  itemsPerPage: number = 5;
  paginationLinks: PaginationLink[] = [];
  isLoadingPagination: boolean = false;

  // Math object for template
  Math = Math;

  selectedTicket: any = null;
  showPopup: boolean = false;
  isLoadingPopup: boolean = false;
  popupError: string | null = null;
  ticketDetail: any = null;

  // Biến cho form đánh giá
  ratingValue: number = 0;
  ratingContent: string = '';
  isSubmittingRating: boolean = false;
  ratingError: string | null = null;
  ratingSuccess: string | null = null;
  submittedRating: number = 0; // Lưu số sao đã đánh giá thành công
  isRated: boolean = false; // Biến lưu trạng thái đã đánh giá hay chưa
  hoverRating: number = 0; // Số sao khi hover để preview

  // Lưu trữ đánh giá theo id vé
  ratedTickets: { [key: number]: { rating: number; content: string } } = {};

  // Tooltip text cho từng sao
  starTooltips: string[] = [
    'Rất tệ - Không hài lòng',
    'Tệ - Cần cải thiện nhiều',
    'Bình thường - Có thể chấp nhận',
    'Tốt - Hài lòng',
    'Tuyệt vời - Rất hài lòng',
  ];

  // Biến để track số lần retry
  retryCount: number = 0;

  // Milestone data
  milestoneData: UserMilestoneData | null = null;
  milestones: Milestone[] = [];

  // Đặt điểm đánh giá
  setRating(star: number): void {
    // Chỉ cho phép đặt rating khi chưa đánh giá
    if (!this.isRated) {
      this.ratingValue = star;
      this.saveDraft(); // Lưu draft khi thay đổi rating
    }
  }

  parseInt(value: any): number {
    // Đảm bảo giá trị không phải là null/undefined trước khi xử lý
    if (value === null || typeof value === 'undefined') {
      return 0; // Hoặc giá trị mặc định khác tùy theo logic của bạn
    }

    // Chuyển đổi sang chuỗi và loại bỏ các ký tự không phải số
    // Nếu formatCurrency đã trả về một chuỗi, bạn có thể áp dụng trực tiếp lên đó.
    // Ví dụ: formatCurrency(ticketDetail?.pre_total) -> "$123,456.00"
    // Sau đó loại bỏ $, , . để có "12345600" hoặc "123456" nếu bạn muốn bỏ phần thập phân.

    // Giả sử ticketDetail?.pre_total là một số hoặc một chuỗi số
    // Nếu nó đã là số, parseInt sẽ hoạt động tốt.
    // Nếu nó là chuỗi có định dạng tiền tệ, bạn cần làm sạch nó:
    const cleanedString = String(value).replace(/[^\d]/g, ''); // Loại bỏ tất cả các ký tự không phải số
    // (ví dụ: $, ., , )

    return parseInt(cleanedString);
  }

  // Preview sao khi hover
  onStarHover(star: number): void {
    if (!this.isRated) {
      this.hoverRating = star;
    }
  }

  // Reset hover khi rời chuột
  onStarLeave(): void {
    this.hoverRating = 0;
  }

  // Auto-save draft vào localStorage
  saveDraft(): void {
    if (this.ticketDetail?.id_ticket) {
      const draft = {
        rating: this.ratingValue,
        content: this.ratingContent,
        timestamp: Date.now(),
      };
      localStorage.setItem(
        `rating_draft_${this.ticketDetail.id_ticket}`,
        JSON.stringify(draft)
      );
    }
  }

  // Load draft từ localStorage
  loadDraft(): void {
    if (this.ticketDetail?.id_ticket && !this.isRated) {
      const draftKey = `rating_draft_${this.ticketDetail.id_ticket}`;
      const draft = localStorage.getItem(draftKey);
      if (draft) {
        try {
          const draftData = JSON.parse(draft);
          // Chỉ load draft nếu không quá 24 giờ
          const isExpired =
            Date.now() - draftData.timestamp > 24 * 60 * 60 * 1000;
          if (!isExpired) {
            this.ratingValue = draftData.rating || 0;
            this.ratingContent = draftData.content || '';
          } else {
            localStorage.removeItem(draftKey);
          }
        } catch (e) {
          console.error('Error loading draft:', e);
        }
      }
    }
  }

  // Clear draft sau khi gửi thành công
  clearDraft(): void {
    if (this.ticketDetail?.id_ticket) {
      localStorage.removeItem(`rating_draft_${this.ticketDetail.id_ticket}`);
    }
  }

  // Gửi đánh giá qua API
  submitRating(): void {
    // Nếu đã đánh giá rồi thì không cho đánh giá nữa
    if (this.isRated) {
      return;
    }

    this.ratingError = null;
    this.ratingSuccess = null;

    // Validate dữ liệu đầu vào
    if (!this.ratingValue) {
      this.ratingError = 'Vui lòng chọn số sao!';
      return;
    }
    if (!this.ratingContent.trim()) {
      this.ratingError = 'Vui lòng nhập nội dung đánh giá!';
      return;
    }

    this.isSubmittingRating = true;

    // Chuẩn bị dữ liệu gửi đi
    const ratingData = {
      id_ticket: this.ticketDetail?.id_ticket,
      score: this.ratingValue,
      content: this.ratingContent.trim(),
    };

    // Gọi API đánh giá
    this.authService.submitRating(ratingData).subscribe({
      next: (response) => {
        console.log('Rating response:', response);
        if (response.error === false) {
          this.ratingSuccess =
            response.message ||
            'Cảm ơn bạn đã đánh giá! Điểm thưởng đã được cộng vào tài khoản của bạn.';
          // Lưu lại giá trị đánh giá đã gửi thành công
          this.submittedRating = this.ratingValue;
          // Đánh dấu là đã đánh giá
          this.isRated = true;

          // Lưu trữ đánh giá theo id vé để giữ lại khi mở lại popup
          if (this.ticketDetail?.id_ticket) {
            this.ratedTickets[this.ticketDetail.id_ticket] = {
              rating: this.ratingValue,
              content: this.ratingContent.trim(),
            };
          }

          // Cập nhật trạng thái vé trong ticketHistory
          if (this.selectedTicket && this.ticketHistory) {
            const ticketIndex = this.ticketHistory.findIndex(
              (t) => t.id === this.selectedTicket.id
            );
            if (ticketIndex !== -1) {
              this.ticketHistory[ticketIndex].status = 'Đã đánh giá';
              // Cập nhật trạng thái của vé hiện tại
              if (this.ticketDetail) {
                this.ticketDetail.status = 'Đã đánh giá';
              }
            }
          }

          // Clear draft sau khi gửi thành công
          this.clearDraft();
        } else {
          this.ratingError = response.message || 'Gửi đánh giá thất bại!';
        }
        this.isSubmittingRating = false;
      },
      error: (error) => {
        console.error('Error submitting rating:', error);
        this.ratingError =
          error.error?.message || 'Có lỗi xảy ra khi gửi đánh giá!';
        this.isSubmittingRating = false;
      },
    });
  }

  constructor(
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private formBuilder: FormBuilder,
    private userMilestoneService: UserMilestoneService,
    private milestonesService: MilestonesService
  ) { }

  ngOnInit(): void {
    this.loadUserData();
    this.loadTicketHistory(1);
    this.loadMilestones();
  }

  /**
   * Load all milestones from API
   */
  loadMilestones(): void {
    this.milestonesService.getAllMilestones().subscribe({
      next: (milestones) => {
        this.milestones = milestones.sort((a, b) => a.number - b.number);
        console.log('Milestones loaded:', this.milestones);
      },
      error: (error) => {
        console.error('Error loading milestones:', error);
        this.milestones = [];
      },
    });
  }

  /**
   * Load milestone data cho user hiện tại
   */
  loadMilestoneData(): void {
    if (!this.getUserData?.point) {
      return;
    }

    this.userMilestoneService
      .getUserMilestoneData(this.getUserData.point)
      .subscribe({
        next: (data) => {
          this.milestoneData = data;
          console.log('Milestone data loaded:', data);
        },
        error: (error) => {
          console.error('Error loading milestone data:', error);
          // Fallback về system cũ
          this.milestoneData = {
            currentMilestone: null,
            nextMilestone: null,
            currentLevel: 'Thành viên',
            progressPercentage: Math.min(
              ((this.getUserData?.point || 0) / 1000) * 100,
              100
            ),
            pointsToNext: Math.max(1000 - (this.getUserData?.point || 0), 0),
          };
        },
      });
  }

  /**
   * Get progress percentage for progress bar
   */
  getProgressPercentage(): number {
    // Lấy điểm người dùng
    const userPoints = Number(this.getUserData?.point) || 0;

    // Nếu không có milestones, sử dụng thang đo cố định 2000 điểm
    if (!this.milestones || this.milestones.length === 0) {
      return Math.min((userPoints / 2000) * 100, 100);
    }

    // Sắp xếp milestones theo thứ tự tăng dần của điểm
    const sortedMilestones = [...this.milestones].sort(
      (a, b) => a.number - b.number
    );

    // Tìm milestone hiện tại và milestone tiếp theo
    let currentMilestone: Milestone | null = null;
    let nextMilestone: Milestone | null = null;
    let currentIndex = -1;
    let nextIndex = -1;

    for (let i = 0; i < sortedMilestones.length; i++) {
      const milestone = sortedMilestones[i];
      if (userPoints >= Number(milestone.number)) {
        currentMilestone = milestone;
        currentIndex = i;
      } else {
        nextMilestone = milestone;
        nextIndex = i;
        break;
      }
    }

    // Nếu đã đạt milestone cao nhất
    if (currentMilestone && !nextMilestone) {
      return 100;
    }

    // Nếu chưa đạt milestone nào
    if (!currentMilestone && nextMilestone) {
      // Tính phần trăm từ 0 đến milestone đầu tiên
      // Vị trí milestone đầu tiên trên thanh progress
      const firstMilestonePosition = (1 / sortedMilestones.length) * 100;
      const progressToFirstMilestone =
        (userPoints / nextMilestone.number) * firstMilestonePosition;
      return progressToFirstMilestone;
    }

    // Nếu đang ở giữa hai milestone
    if (currentMilestone && nextMilestone) {
      const basePoints = currentMilestone.number;
      const targetPoints = nextMilestone.number;
      const progressInSegment = userPoints - basePoints;
      const segmentSize = targetPoints - basePoints;

      // Tính vị trí của milestone hiện tại và milestone tiếp theo trên thanh progress
      const currentMilestonePosition =
        ((currentIndex + 1) / sortedMilestones.length) * 100;
      const nextMilestonePosition =
        ((nextIndex + 1) / sortedMilestones.length) * 100;
      const segmentWidth = nextMilestonePosition - currentMilestonePosition;

      // Tính phần trăm trong đoạn hiện tại
      const percentInSegment = progressInSegment / segmentSize;
      const progressInSegmentPosition = percentInSegment * segmentWidth;

      return currentMilestonePosition + progressInSegmentPosition;
    }

    // Fallback cuối cùng
    return (userPoints / 2000) * 100;
  }

  /**
   * Get current level name
   */
  getCurrentLevel(): string {
    return this.milestoneData?.currentLevel || 'Thành viên';
  }

  /**
   * Get next milestone points
   */
  getNextMilestonePoints(): number {
    if (this.milestoneData?.nextMilestone) {
      return this.milestoneData.nextMilestone.number;
    }

    // Fallback: use loaded milestones to find next milestone
    if (this.milestones.length > 0 && this.getUserData?.point !== undefined) {
      const userPoints = Number(this.getUserData.point);
      const nextMilestone = this.milestones.find((m) => m.number > userPoints);
      if (nextMilestone) {
        return nextMilestone.number;
      }
      // If user has reached all milestones, return the highest one
      return this.milestones[this.milestones.length - 1].number;
    }

    return 1000; // Final fallback to old system
  }

  /**
   * Get current milestone points (starting point for progress)
   */
  getCurrentMilestonePoints(): number {
    if (this.milestoneData?.currentMilestone) {
      return this.milestoneData.currentMilestone.number;
    }

    // Fallback: use loaded milestones to find current milestone
    if (this.milestones.length > 0 && this.getUserData?.point !== undefined) {
      const userPoints = Number(this.getUserData.point);
      // Find the highest milestone that the user has reached
      let currentMilestone: Milestone | null = null;
      for (const milestone of this.milestones) {
        if (userPoints >= Number(milestone.number)) {
          currentMilestone = milestone;
        } else {
          break;
        }
      }
      return currentMilestone ? currentMilestone.number : 0;
    }

    return 0; // Default to 0 if no milestone reached
  }

  /**
   * Get all milestones for display on progress bar
   */
  getAllMilestonesForDisplay(): Milestone[] {
    return this.milestones || [];
  }

  /**
   * Tính toán vị trí phần trăm cho từng milestone trên thanh progress
   * @param index Vị trí của milestone trong mảng
   * @returns Giá trị phần trăm từ 0-100
   */
  getMilestonePosition(index: number): number {
    if (!this.milestones || this.milestones.length === 0) return 0;

    // Nếu chỉ có một milestone, đặt nó ở vị trí 100%
    if (this.milestones.length === 1) return 100;

    // Sử dụng vị trí tuyến tính để hiển thị các milestone đều nhau
    // Điều này đảm bảo các milestone hiển thị đúng trên thanh progress
    // Ví dụ: 0%, 33%, 66%, 100% cho 3 milestone
    return ((index + 1) / this.milestones.length) * 100;
  }

  /**
   * Check if user has reached a specific milestone
   */
  hasReachedMilestone(milestonePoints: number): boolean {
    const userPoints = Number(this.getUserData?.point) || 0;
    return userPoints >= milestonePoints;
  }

  /**
   * Get the current user's level based on milestones
   */
  getCurrentMilestoneLevel(): string {
    if (this.milestoneData?.currentLevel) {
      return this.milestoneData.currentLevel;
    }

    const userPoints = Number(this.getUserData?.point) || 0;
    if (this.milestones.length > 0) {
      let currentMilestone: Milestone | null = null;
      for (const milestone of this.milestones) {
        if (userPoints >= Number(milestone.number)) {
          currentMilestone = milestone;
        } else {
          break;
        }
      }
      return currentMilestone ? currentMilestone.name : 'Thành viên mới';
    }

    return 'Thành viên';
  }

  /**
   * Trả về class CSS tương ứng với từng loại milestone
   * @param milestoneName Tên của milestone
   * @returns Class CSS tương ứng
   */
  getMilestoneTextClass(milestoneName?: string): string {
    if (!milestoneName) {
      milestoneName = this.getCurrentMilestoneLevel();
    }

    if (milestoneName.includes('Bạc')) {
      return 'font-bold text-silver-400 drop-shadow-lg';
    } else if (milestoneName.includes('Vàng')) {
      return 'font-bold text-amber-300 drop-shadow-lg';
    } else if (milestoneName.includes('Kim Cương')) {
      return 'font-bold text-cyan-400 drop-shadow-lg';
    } else if (milestoneName.includes('VIP')) {
      return 'font-bold text-purple-400 drop-shadow-lg';
    }

    // Default style
    return 'font-bold text-white';
  }

  getMemberStatusBoxClass(): string {
    const currentLevel = this.getCurrentMilestoneLevel();

    if (currentLevel.includes('Bạc')) {
      return 'bg-gradient-to-r from-gray-400 to-gray-500 border-gray-300';
    } else if (currentLevel.includes('Vàng')) {
      return 'bg-gradient-to-r from-amber-400 to-yellow-500 border-amber-300';
    } else if (currentLevel.includes('Kim Cương')) {
      return 'bg-gradient-to-r from-cyan-400 to-blue-500 border-cyan-300';
    } else if (currentLevel.includes('VIP')) {
      return 'bg-gradient-to-r from-purple-400 to-pink-500 border-purple-300';
    }

    // Default style
    return 'bg-gradient-to-r from-gray-500 to-gray-600 border-gray-400';
  }

  loadUserData(): void {
    this.isLoading = true;
    this.error = null;

    // Sử dụng phương thức getMe() để lấy thông tin người dùng đã đăng nhập
    this.authService.getMe().subscribe({
      next: (response) => {
        console.log('API Response:', response);

        if (response && response.data) {
          this.getUserData = response.data as MUserData;

          // Lưu thông tin người dùng vào localStorage nếu chưa có
          localStorage.setItem('user', JSON.stringify(response.data));

          // Load milestone data after user data is loaded
          this.loadMilestoneData();

          console.log('User data loaded:', this.getUserData);
        } else {
          this.error = 'Không thể tải dữ liệu người dùng';

          // Chuyển hướng người dùng đến trang đăng nhập
          setTimeout(() => {
            this.router.navigate(['/login']);
          }, 2000);
        }

        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading user data:', error);
        this.error = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
        this.isLoading = false;

        // Chuyển hướng người dùng đến trang đăng nhập
        setTimeout(() => {
          this.router.navigate(['/login']);
        }, 2000);
      },
    });
  }

  loadTicketHistory(page: number = 1): void {
    this.isLoadingTickets = true;
    this.isLoadingPagination = true;
    this.ticketError = null;
    this.currentPage = page;

    // Lấy ID người dùng từ localStorage
    const userJson = localStorage.getItem('user');
    let userId: number | null = null;

    if (userJson) {
      try {
        const userData = JSON.parse(userJson);
        userId = userData.id;
      } catch (e) {
        console.error('Error parsing user data from localStorage:', e);
      }
    }

    // Nếu không có ID người dùng, hiển thị lỗi
    if (!userId) {
      this.ticketError =
        'Không thể xác định người dùng. Vui lòng đăng nhập lại.';
      this.isLoadingTickets = false;
      this.isLoadingPagination = false;
      return;
    }

    console.log('🔄 Đang tải lịch sử giao dịch trang:', page);

    this.authService.getTicketHistory(userId, page).subscribe({
      next: (response) => {
        console.log('✅ Response từ BE:', response);

        if (response.error === false && response.data) {
          // Xử lý dữ liệu phân trang
          const paginationData = response.data;
          this.ticketHistory = paginationData.data || [];
          this.currentPage = paginationData.current_page || 1;
          this.totalPages = paginationData.last_page || 1;
          this.totalItems = paginationData.total || 0;
          this.itemsPerPage = paginationData.per_page || 5;
          this.paginationLinks = paginationData.links || [];

          console.log('📊 Thông tin phân trang:', {
            currentPage: this.currentPage,
            totalPages: this.totalPages,
            totalItems: this.totalItems,
            itemsPerPage: this.itemsPerPage,
            ticketsCount: this.ticketHistory.length,
            linksCount: this.paginationLinks.length,
          });
        } else {
          console.error('❌ Response lỗi:', response);
          this.ticketError = response.message || 'Không thể tải lịch sử mua vé';
        }

        this.isLoadingTickets = false;
        this.isLoadingPagination = false;
      },
      error: (error) => {
        console.error('❌ Lỗi khi tải lịch sử giao dịch:', error);
        this.ticketError = 'Có lỗi xảy ra khi tải lịch sử mua vé';
        this.isLoadingTickets = false;
        this.isLoadingPagination = false;
      },
    });
  }

  // Add logout method
  logout(): void {
    this.authService.logout().subscribe({
      next: () => {
        // Xóa dữ liệu người dùng khỏi localStorage
        localStorage.removeItem('user');

        // Hiển thị thông báo thành công
        alert('Đăng xuất thành công');

        // Chuyển hướng về trang chủ
        this.router.navigate(['/']).then(() => {
          window.location.reload(); // Reload trang để cập nhật trạng thái UI
        });
      },
      error: (error) => {
        console.error('Logout error:', error);
        // Vẫn xóa dữ liệu người dùng và chuyển hướng dù lỗi
        localStorage.removeItem('user');
        alert(
          'Đã xảy ra lỗi trong quá trình đăng xuất, nhưng bạn vẫn được đăng xuất.'
        );
        this.router.navigate(['/']).then(() => {
          window.location.reload();
        });
      },
    });
  }

  // Handle file selection for avatar upload
  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      const allowedTypes = [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/gif',
      ];
      if (!allowedTypes.includes(file.type)) {
        this.error = 'Chỉ được phép upload file ảnh (JPG, PNG, GIF)';
        return;
      }

      // Validate file size (max 5MB)
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (file.size > maxSize) {
        this.error = 'Kích thước file không được vượt quá 5MB';
        return;
      }

      this.selectedFile = file;
      this.error = null;

      // Create preview URL
      const reader = new FileReader();
      reader.onload = () => {
        this.previewUrl = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  // Upload avatar
  uploadAvatar(): void {
    if (!this.selectedFile || !this.getUserData) {
      this.error = 'Vui lòng chọn ảnh để upload';
      return;
    }

    this.isUploadingAvatar = true;
    this.avatarUpdateSuccess = null;
    this.error = null;

    const formData = new FormData();
    formData.append('image', this.selectedFile);
    formData.append('_method', 'PUT');

    console.log('Uploading avatar for user:', this.getUserData.id);

    this.authService.uploadAvatar(this.getUserData.id, formData).subscribe({
      next: (response) => {
        console.log('Avatar upload response:', response);

        if (response.error === false) {
          this.avatarUpdateSuccess = 'Cập nhật ảnh đại diện thành công!';

          // Sau khi upload thành công, gọi lại getMe() để lấy thông tin mới nhất
          this.authService.getMe().subscribe({
            next: (userData) => {
              if (userData && userData.data) {
                this.getUserData = userData.data;
                localStorage.setItem('user', JSON.stringify(userData.data));
                // Thông báo cho header component về thay đổi
                this.authService.triggerUserDataChange();
              }
              this.resetAvatarUpload();
              this.isUploadingAvatar = false;
            },
            error: () => {
              // Vẫn hiển thị thành công ngay cả khi không thể tải lại dữ liệu
              this.resetAvatarUpload();
              this.isUploadingAvatar = false;
            },
          });

          // Hide success message after 4 seconds
          setTimeout(() => {
            this.avatarUpdateSuccess = null;
          }, 4000);
        } else {
          this.error = response.message || 'Upload ảnh thất bại';
          this.isUploadingAvatar = false;
        }
      },
      error: (error) => {
        console.error('Error uploading avatar:', error);

        if (error.error && error.error.message) {
          this.error = error.error.message;
        } else {
          this.error = 'Có lỗi xảy ra khi upload ảnh';
        }

        this.isUploadingAvatar = false;
      },
    });
  }

  // Reset avatar upload state
  resetAvatarUpload(): void {
    this.selectedFile = null;
    this.previewUrl = null;
    const fileInput = document.getElementById(
      'avatarInput'
    ) as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  }

  // Trigger file input click
  triggerFileInput(): void {
    const fileInput = document.getElementById(
      'avatarInput'
    ) as HTMLInputElement;
    if (fileInput) {
      fileInput.click();
    }
  }

  // Clear success and error messages
  clearMessages(): void {
    this.error = null;
    this.avatarUpdateSuccess = null;
  }

  // Get type text
  getTypeText(type: string): string {
    const typeMap: { [key: string]: string } = {
      ticket_movie: 'Vé phim',
      ticket_food: 'Đồ ăn',
      combo: 'Combo',
    };
    return typeMap[type] || type;
  }

  // Kiểm tra trạng thái "Đã gửi" của vé
  isTicketSent(ticket: any): boolean {
    return ticket && ticket.status === 'Đã gửi';
  }

  // Lấy tooltip cho nút chi tiết
  getDetailButtonTooltip(ticket: any): string {
    return ticket && ticket.status === 'Đã gửi'
      ? 'Bạn cần đánh giá vé này!'
      : 'Xem chi tiết giao dịch';
  }

  // Get type color classes
  getTypeColorClasses(type: string): string {
    const colorMap: { [key: string]: string } = {
      ticket_movie: 'bg-blue-500 bg-opacity-20 text-white-300', // Xanh dương
      ticket_food: 'bg-yellow-500 bg-opacity-20 text-yellow-300', // Vàng
      combo: 'bg-purple-500 bg-opacity-20 text-purple-300', // Tím cho combo
    };
    return colorMap[type] || 'bg-gray-500 bg-opacity-20 text-gray-300'; // Mặc định xám
  }

  // View ticket detail
  viewTicketDetail(ticket: MTicketHistory): void {
    console.log('Viewing ticket detail:', ticket);
    // TODO: Navigate to ticket detail page or show modal
    // You can implement this based on your routing structure
  }
  // Thêm các method cho popup
  openTicketDetail(ticket: any): void {
    this.selectedTicket = ticket;
    this.showPopup = true;
    this.isLoadingPopup = true;
    this.popupError = null;
    this.ticketDetail = null;
    this.retryCount = 0; // Reset retry count
    document.body.style.overflow = 'hidden'; // Ngăn scroll khi popup mở

    // Reset trạng thái đánh giá
    this.resetRatingState();

    // Gọi API phù hợp dựa trên loại giao dịch
    const ticketId = ticket.id;

    if (ticket.type === 'ticket_movie') {
      // Gọi API chi tiết vé phim
      this.authService.getTicketMovieDetail(ticketId).subscribe({
        next: (response) => {
          console.log('Movie ticket detail response:', response);
          if (response.error === false && response.data) {
            this.ticketDetail = response.data;

            // Kiểm tra nếu vé đã được đánh giá
            this.checkIfTicketRated(ticketId);
          } else {
            this.popupError =
              response.message || 'Không thể tải chi tiết vé phim';
          }
          this.isLoadingPopup = false;
        },
        error: (error) => {
          // Chỉ log lỗi nếu không phải lỗi 500 (để tránh spam console)
          if (error.status !== 500) {
            console.error('Error loading movie ticket detail:', error);
          }

          // Xử lý lỗi 500 cụ thể - tạo fallback data
          if (error.status === 500) {
            // Tạo thông tin vé cơ bản từ data đã có
            this.ticketDetail = {
              id_ticket: ticket.id,
              movie_name: 'Chi tiết không khả dụng',
              datetime: ticket.datetime,
              room_name: 'Thông tin phòng chiếu không khả dụng',
              seats: [],
              total_seat_price: 0,
              foods: [],
              total_food_price: 0,
              pre_total: ticket.total, // Giá gốc
              all_total: ticket.total, // Giá sau giảm
              promotion: { value: 0 }, // Không có khuyến mãi
              status: ticket.status || 'Đã thanh toán',
              qr_code: null,
              rating: null,
            };

            // Hiển thị thông báo cảnh báo thay vì lỗi
            this.popupError = null;
          } else if (error.status === 404) {
            this.popupError = 'Không tìm thấy thông tin vé này.';
          } else if (error.status === 403) {
            this.popupError = 'Bạn không có quyền xem chi tiết vé này.';
          } else {
            this.popupError =
              error.error?.message || 'Có lỗi xảy ra khi tải chi tiết vé phim';
          }

          this.isLoadingPopup = false;
        },
      });
    } else if (ticket.type === 'ticket_food' || ticket.type === 'combo') {
      // Gọi API chi tiết đơn mua đồ ăn
      this.authService.getTicketFoodDetail(ticketId).subscribe({
        next: (response) => {
          console.log('Food ticket detail response:', response);
          if (response.error === false && response.data) {
            this.ticketDetail = response.data;
          } else {
            this.popupError =
              response.message || 'Không thể tải chi tiết đơn mua đồ ăn';
          }
          this.isLoadingPopup = false;
        },
        error: (error) => {
          console.error('Error loading food ticket detail:', error);

          // Xử lý lỗi cụ thể
          if (error.status === 500) {
            this.popupError =
              'Đã xảy ra lỗi khi tải chi tiết đơn hàng. Vui lòng thử lại sau hoặc liên hệ hỗ trợ kỹ thuật.';
          } else if (error.status === 404) {
            this.popupError = 'Không tìm thấy thông tin đơn hàng này.';
          } else if (error.status === 403) {
            this.popupError = 'Bạn không có quyền xem chi tiết đơn hàng này.';
          } else {
            this.popupError =
              error.error?.message ||
              'Có lỗi xảy ra khi tải chi tiết đơn mua đồ ăn';
          }

          this.isLoadingPopup = false;
        },
      });
    } else {
      // Loại giao dịch không xác định
      this.popupError = 'Loại giao dịch không được hỗ trợ';
      this.isLoadingPopup = false;
    }
  }

  // Kiểm tra xem vé đã được đánh giá chưa
  checkIfTicketRated(ticketId: number): void {
    // Kiểm tra trong bộ nhớ local trước
    if (this.ratedTickets[ticketId]) {
      this.isRated = true;
      this.submittedRating = this.ratedTickets[ticketId].rating;
      this.ratingContent = this.ratedTickets[ticketId].content;
      this.ratingSuccess = 'Bạn đã đánh giá vé này trước đó!';
      return;
    }

    // Kiểm tra từ dữ liệu API trả về
    if (this.ticketDetail && this.ticketDetail.rating) {
      // Nếu rating là một mảng có phần tử
      if (
        Array.isArray(this.ticketDetail.rating) &&
        this.ticketDetail.rating.length > 0
      ) {
        const userRating = this.ticketDetail.rating[0]; // Lấy đánh giá đầu tiên
        this.isRated = true;
        this.submittedRating = userRating.score || 0;
        this.ratingContent = userRating.content || '';
        this.ratingSuccess = 'Bạn đã đánh giá vé này trước đó!';

        // Lưu vào bộ nhớ local
        this.ratedTickets[ticketId] = {
          rating: userRating.score || 0,
          content: userRating.content || '',
        };
        return;
      }

      // Nếu rating là một đối tượng (không phải mảng)
      if (
        typeof this.ticketDetail.rating === 'object' &&
        this.ticketDetail.rating !== null &&
        !Array.isArray(this.ticketDetail.rating)
      ) {
        this.isRated = true;
        this.submittedRating = this.ticketDetail.rating.score || 0;
        this.ratingContent = this.ticketDetail.rating.content || '';
        this.ratingSuccess = 'Bạn đã đánh giá vé này trước đó!';

        // Lưu vào bộ nhớ local
        this.ratedTickets[ticketId] = {
          rating: this.ticketDetail.rating.score || 0,
          content: this.ticketDetail.rating.content || '',
        };
        return;
      }
    }

    // Nếu status là "Đã đánh giá" nhưng không có dữ liệu rating
    if (this.ticketDetail && this.ticketDetail.status === 'Đã đánh giá') {
      this.isRated = true;
      this.submittedRating = 5; // Giá trị mặc định
      this.ratingContent = 'Đã đánh giá trước đó';
      this.ratingSuccess = 'Bạn đã đánh giá vé này trước đó!';
    }

    // Load draft nếu chưa đánh giá
    if (!this.isRated) {
      this.loadDraft();
    }
  }

  // Reset trạng thái đánh giá khi mở popup mới
  resetRatingState(): void {
    this.ratingValue = 0;
    this.ratingContent = '';
    this.ratingError = null;
    this.ratingSuccess = null;
    this.submittedRating = 0;
    this.isRated = false;
    this.isSubmittingRating = false;
    this.hoverRating = 0;
  }

  closeTicketPopup(): void {
    this.showPopup = false;
    this.selectedTicket = null;
    this.ticketDetail = null;
    this.isLoadingPopup = false;
    this.popupError = null;
    // Không reset trạng thái đánh giá khi đóng popup
    document.body.style.overflow = 'auto'; // Cho phép scroll lại
  }

  // Đóng popup khi click bên ngoài
  onPopupOverlayClick(event: MouseEvent): void {
    // Chỉ đóng popup khi click vào overlay (không click vào content)
    if (event.target === event.currentTarget) {
      this.closeTicketPopup();
    }
  }

  printTicket(): void {
    if (this.ticketDetail && !this.isLoadingPopup && !this.popupError) {
      // Tạo nội dung HTML để in
      const printContent = this.generatePrintContent();

      // Mở cửa sổ mới để in
      const printWindow = window.open('', '_blank', 'width=800,height=600');
      if (printWindow) {
        printWindow.document.write(printContent);
        printWindow.document.close();
        printWindow.focus();

        // Đợi load xong rồi in
        printWindow.onload = () => {
          printWindow.print();
          printWindow.close();
        };
      }
    }
  }

  // Thêm phương thức để viết hoa chữ cái đầu của mỗi từ
  capitalizeWords(text: string | undefined | null): string {
    if (!text || typeof text !== 'string') return '';
    return text
      .toLowerCase()
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  // Thêm phương thức để format mã vé
  formatTicketId(ticketId: string | number | undefined | null): string {
    if (!ticketId) return '';
    return `FILMGO#${ticketId}`;
  }

  private generatePrintContent(): string {
    const isMovieTicket = this.selectedTicket?.type === 'ticket_movie';
    const ticketData = this.ticketDetail;

    let foodsHtml = '';
    if (ticketData?.foods?.length > 0) {
      foodsHtml = ticketData.foods
        .map(
          (food: any) => `
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #eee;">${this.capitalizeWords(
            food?.food_name
          )}</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: center;">x${food?.quantity || 0
            }</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">${this.formatCurrency(
              food?.unit_price || food?.price
            )}</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right; font-weight: bold;">${this.formatCurrency(
              food?.subtotal
            )}</td>
        </tr>
      `
        )
        .join('');
    }

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title class="align-center">FILMGO</title>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; color: #333; }
          title { text-align: center; }
          .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #FF0033; padding-bottom: 20px; }
          .title { color: #FF0033; font-size: 24px; font-weight: bold; margin: 0; }
          .subtitle { color: #666; font-size: 14px; margin: 5px 0 0 0; }
          .info-section { margin: 20px 0; }
          .info-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
          .label { font-weight: bold; color: #666; }
          .value { color: #333; }
          .foods-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          .foods-table th { background: #f5f5f5; padding: 12px 8px; text-align: left; border-bottom: 2px solid #ddd; }
          .total-section { margin-top: 30px; padding-top: 20px; border-top: 2px solid #FF0033; }
          .total-row { font-size: 18px; font-weight: bold; color: #FF0033; text-align: right; }
          .promotion { color: #28a745; font-weight: bold; }
          @media print {
            body { margin: 0; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1 class="title">CHI TIẾT ${isMovieTicket ? 'VÉ PHIM' : 'ĐƠN MUA ĐỒ ĂN'
      }</h1>
          <p class="subtitle">Mã giao dịch: ${this.formatTicketId(
        ticketData?.id_ticket || ticketData?.id_ticket_food
      )}</p>
        </div>

        <div class="info-section">
          ${isMovieTicket && ticketData?.movie_name
        ? `
            <div class="info-row">
              <span class="label">Tên phim:</span>
              <span class="value">${this.capitalizeWords(
          ticketData.movie_name
        )}</span>
            </div>
          `
        : ''
      }

          <div class="info-row">
            <span class="label">${isMovieTicket ? 'Ngày chiếu' : 'Ngày mua'
      }:</span>
            <span class="value">${new Date(
        ticketData?.datetime
      ).toLocaleDateString('vi-VN')} ${new Date(
        ticketData?.datetime
      ).toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      })}</span>
          </div>

          ${isMovieTicket && ticketData?.room_name
        ? `
            <div class="info-row">
              <span class="label">Phòng chiếu:</span>
              <span class="value">${ticketData.room_name}</span>
            </div>
          `
        : ''
      }

          ${isMovieTicket && ticketData?.seats?.length > 0
        ? `
            <div class="info-row">
              <span class="label">Ghế ngồi (${ticketData.seats.length
        } ghế):</span>
              <span class="value">${ticketData.seats
          .map(
            (seat: any) =>
              `${seat.row_name}${seat.seat_number
              } → ${this.formatCurrency(seat.seat_price)}`
          )
          .join(', ')}</span>
            </div>
            <div class="info-row">
              <span class="label">Tổng tiền ghế:</span>
              <span class="value" style="font-weight: bold;">${this.formatCurrency(
            ticketData.total_seat_price
          )}</span>
            </div>
          `
        : ''
      }
        </div>

        ${ticketData?.foods?.length > 0
        ? `
          <div class="info-section">
            <h3 style="color: #FF0033; margin-bottom: 15px;">Đồ ăn & Thức uống</h3>
            <table class="foods-table">
              <thead>
                <tr>
                  <th>Tên sản phẩm</th>
                  <th style="text-align: center;">Số lượng</th>
                  <th style="text-align: right;">Đơn giá</th>
                  <th style="text-align: right;">Thành tiền</th>
                </tr>
              </thead>
              <tbody>
                ${foodsHtml}
              </tbody>
            </table>
          </div>
        `
        : ''
      }

        <div class="total-section">
          ${isMovieTicket &&
        ticketData?.promotion?.value &&
        ticketData?.promotion?.value > 0
        ? `
            <div class="info-row">
              <span class="label">Tổng tiền gốc:</span>
              <span class="value" style="text-decoration: line-through; color: #999;">${this.formatCurrency(
          ticketData.pre_total
        )}</span>
            </div>
            <div class="info-row">
              <span class="label promotion">Khuyến mãi:</span>
              <span class="value promotion">-${this.formatCurrency(
          ticketData.promotion.value
        )}</span>
            </div>
            <div class="info-row">
              <span class="label promotion">Sau khi giảm:</span>
              <span class="value promotion">${this.formatCurrency(
          ticketData.all_total
        )}</span>
            </div>
          `
        : ''
      }

          ${isMovieTicket && ticketData?.qr_code
        ? `
            <div style="text-align: center; margin: 20px 0;">
              <h3 style="color: #666; margin-bottom: 10px;">Mã QR vé</h3>
              <img src="${ticketData.qr_code}" alt="QR Code" style="width: 150px; height: 150px; margin: 0 auto;">
              <p style="color: #666; font-size: 12px; margin-top: 10px;">Xuất trình mã QR khi đi đến quầy soát vé</p>
            </div>
          `
        : ''
      }

          <div class="info-row total-row">
            <span class="label">TỔNG TIỀN THANH TOÁN:</span>
            <span class="value">${this.formatCurrency(
        ticketData?.all_total
      )}</span>
          </div>
        </div>

        <div style="margin-top: 40px; text-align: center; color: #666; font-size: 12px;">
          <p>Cảm ơn bạn đã sử dụng dịch vụ của chúng tôi!</p>
          <p>In lúc: ${new Date().toLocaleString('vi-VN')}</p>
        </div>
      </body>
      </html>
    `;
  }

  // Method để format ngày tháng nếu cần
  formatDateTime(dateString: string): string {
    const date = new Date(dateString);
    return (
      date.toLocaleDateString('vi-VN') +
      ' - ' +
      date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    );
  }

  // Method để format số tiền
  formatCurrency(amount: number | undefined | null): string {
    // Kiểm tra nếu amount là undefined, null, NaN hoặc không phải số
    if (
      amount === undefined ||
      amount === null ||
      isNaN(amount) ||
      typeof amount !== 'number'
    ) {
      return '0 VNĐ';
    }

    return new Intl.NumberFormat('vi-VN').format(amount) + ' VNĐ';
  }

  // Method để format danh sách ghế
  formatSeats(seats: any[] | undefined | null): string {
    if (!seats || !Array.isArray(seats) || seats.length === 0) return '';
    return seats
      .map((seat) => `${seat.row_name}${seat.seat_number}`)
      .join(', ');
  }

  // Pagination methods
  goToPage(page: number): void {
    if (page !== this.currentPage && page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadTicketHistory(page);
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

  // Helper method để kiểm tra xem có thể chuyển trang không
  canGoToPage(page: number): boolean {
    return page >= 1 && page <= this.totalPages;
  }

  // Helper method để tạo array các trang để hiển thị
  getPageNumbers(): number[] {
    const pages: number[] = [];
    const maxVisiblePages = 5;

    if (this.totalPages <= maxVisiblePages) {
      // Hiển thị tất cả các trang nếu tổng số trang <= 5
      for (let i = 1; i <= this.totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Logic hiển thị trang thông minh
      let startPage = Math.max(
        1,
        this.currentPage - Math.floor(maxVisiblePages / 2)
      );
      let endPage = Math.min(this.totalPages, startPage + maxVisiblePages - 1);

      // Điều chỉnh nếu endPage quá gần cuối
      if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
      }

      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }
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

  // Hiển thị thông tin phân trang
  getDisplayInfo(): string {
    if (this.totalItems === 0) {
      return 'Không có giao dịch nào';
    }
    return `Hiển thị ${this.ticketHistory.length} giao dịch trong tổng số ${this.totalItems} giao dịch (Trang ${this.currentPage}/${this.totalPages})`;
  }

  // Method để tính STT cho từng item
  getItemIndex(index: number): number {
    return (this.currentPage - 1) * this.itemsPerPage + index + 1;
  }

  // Method retry để gọi lại với trang hiện tại
  retry(): void {
    this.loadTicketHistory(this.currentPage);
  }

  // Method retry cho popup chi tiết vé
  retryTicketDetail(): void {
    if (this.selectedTicket) {
      this.openTicketDetail(this.selectedTicket);
    }
  }

  // Tự động thử lại sau một khoảng thời gian khi gặp lỗi 500
  autoRetryAfterError(retryCount: number = 0): void {
    if (retryCount < 2) {
      // Tối đa thử lại 2 lần
      setTimeout(() => {
        console.log(`Tự động thử lại lần ${retryCount + 1}...`);
        this.openTicketDetail(this.selectedTicket);
      }, 2000); // Thử lại sau 2 giây
    }
  }
}
