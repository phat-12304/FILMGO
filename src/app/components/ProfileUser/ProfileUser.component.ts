import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { MUserData } from '../../models/MUserData';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AlertService } from '../../services/alert.service';
import { AlertContainerComponent } from '../shared/alert-container/alert-container.component';
import { DeleteConfirmationComponent } from '../shared/delete-confirmation/delete-confirmation.component';
import { SpinnerComponent } from '../shared/spinner/spinner.component';
import { LoadingScreenComponent } from '../shared/spinner/loading-screen.component';
import { UserMilestoneService, UserMilestoneData } from '../../services/user-milestone.service';
import { MilestonesService } from '../../services/milestones.service';
import { Milestone } from '../../models/milestone';
import { UserSidebarComponent } from '../shared/user-sidebar/user-sidebar.component';

@Component({
  selector: 'app-ProfileUser',
  templateUrl: './ProfileUser.component.html',
  styleUrls: ['./ProfileUser.component.css'],
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    ReactiveFormsModule,
    LoadingScreenComponent,
    UserSidebarComponent,
    AlertContainerComponent,
    DeleteConfirmationComponent
  ]
})
export class ProfileUserComponent implements OnInit {
  getUserData: MUserData | null = null;
  isLoading: boolean = true;
  error: string | null = null;

  // Form groups
  profileForm!: FormGroup;
  passwordForm!: FormGroup;

  // Loading states
  isUpdatingProfile: boolean = false;
  isChangingPassword: boolean = false;

  // Success messages
  profileUpdateSuccess: string | null = null;
  passwordChangeSuccess: string | null = null;
  avatarUpdateSuccess: string | null = null;

  // Avatar upload
  selectedFile: File | null = null;
  previewUrl: string | null = null;
  isUploadingAvatar: boolean = false;

  // Add new properties for logout confirmation
  showLogoutConfirm: boolean = false;
  isLoggingOut: boolean = false;

  // Milestone data
  milestoneData: UserMilestoneData | null = null;
  milestones: Milestone[] = [];

  constructor(
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private formBuilder: FormBuilder,
    private alertService: AlertService,
    private userMilestoneService: UserMilestoneService,
    private milestonesService: MilestonesService
  ) {
    this.initializeForms();
  }

  ngOnInit(): void {
    this.loadUserData();
    this.loadMilestones();
  }

  /**
   * Load all milestones from API
   */
  loadMilestones(): void {
    this.milestonesService.getAllMilestones().subscribe({
      next: (milestones) => {
        this.milestones = milestones.sort((a, b) => Number(a.number) - Number(b.number));
        console.log('Milestones loaded:', this.milestones);
      },
      error: (error) => {
        console.error('Error loading milestones:', error);
        this.milestones = [];
      }
    });
  }

  /**
   * Load milestone data cho user hiện tại
   */
  loadMilestoneData(): void {
    if (!this.getUserData?.point) {
      return;
    }

    this.userMilestoneService.getUserMilestoneData(this.getUserData.point).subscribe({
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
          progressPercentage: Math.min((this.getUserData?.point || 0) / 1000 * 100, 100),
          pointsToNext: Math.max(1000 - (this.getUserData?.point || 0), 0)
        };
      }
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
    const sortedMilestones = [...this.milestones].sort((a, b) => Number(a.number) - Number(b.number));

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
      const progressToFirstMilestone = (userPoints / nextMilestone.number) * firstMilestonePosition;
      return progressToFirstMilestone;
    }

    // Nếu đang ở giữa hai milestone
    if (currentMilestone && nextMilestone) {
      const basePoints = currentMilestone.number;
      const targetPoints = nextMilestone.number;
      const progressInSegment = userPoints - basePoints;
      const segmentSize = targetPoints - basePoints;

      // Tính vị trí của milestone hiện tại và milestone tiếp theo trên thanh progress
      const currentMilestonePosition = ((currentIndex + 1) / sortedMilestones.length) * 100;
      const nextMilestonePosition = ((nextIndex + 1) / sortedMilestones.length) * 100;
      const segmentWidth = nextMilestonePosition - currentMilestonePosition;

      // Tính phần trăm trong đoạn hiện tại
      const percentInSegment = (progressInSegment / segmentSize);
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
   * Trả về class CSS tương ứng với từng loại milestone
   * @param milestoneName Tên của milestone
   * @returns Class CSS tương ứng
   */
  getMilestoneTextClass(milestoneName?: string): string {
    if (!milestoneName) {
      milestoneName = this.getCurrentLevel();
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
    const currentLevel = this.getCurrentLevel();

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
      const nextMilestone = this.milestones.find(m => m.number > userPoints);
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

  initializeForms(): void {
    // Form cập nhật thông tin cá nhân
    this.profileForm = this.formBuilder.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^[0-9]{10,11}$/)]],
      birthday: ['', Validators.required]
    });

    // Form đổi mật khẩu
    this.passwordForm = this.formBuilder.group({
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required]
    }, { validators: this.passwordMatchValidator });
  }

  // Custom validator để check confirm password
  passwordMatchValidator(form: FormGroup) {
    const newPassword = form.get('newPassword');
    const confirmPassword = form.get('confirmPassword');

    if (newPassword && confirmPassword && newPassword.value !== confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }
    return null;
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

          // Trigger event để header component cập nhật
          this.authService.triggerUserDataChange();

          this.populateProfileForm();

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
      }
    });
  }

  populateProfileForm(): void {
    if (this.getUserData) {
      const birthdayValue = this.getBirthdayDate();
      console.log('Populating form with birthday:', birthdayValue);

      this.profileForm.patchValue({
        name: this.getUserData.name,
        email: this.getUserData.email,
        phone: this.getUserData.phone,
        birthday: birthdayValue
      });

      // Disable email field để không cho phép chỉnh sửa
      this.profileForm.get('email')?.disable();
    }
  }

  // Cập nhật thông tin cá nhân
  updateProfile(): void {
    if (this.profileForm.valid && this.getUserData) {
      this.isUpdatingProfile = true;
      this.profileUpdateSuccess = null;
      this.error = null;

      const formData = this.profileForm.value;

      // Đảm bảo birthday được gửi dưới dạng string ngày thuần (YYYY-MM-DD) để tránh vấn đề timezone
      if (formData.birthday) {
        console.log('Original birthday from form:', formData.birthday);

        // Nếu birthday là Date object, convert thành string format YYYY-MM-DD
        if (formData.birthday instanceof Date) {
          const year = formData.birthday.getFullYear();
          const month = String(formData.birthday.getMonth() + 1).padStart(2, '0');
          const day = String(formData.birthday.getDate()).padStart(2, '0');
          formData.birthday = `${year}-${month}-${day}`;
        } else if (typeof formData.birthday === 'string') {
          // Nếu đã là string, đảm bảo chỉ lấy phần ngày (YYYY-MM-DD)
          formData.birthday = formData.birthday.split('T')[0];
        }

        console.log('Processed birthday for server:', formData.birthday);
      }

      console.log('Sending form data with birthday:', formData);

      this.authService.updateUserProfile(this.getUserData.id, formData).subscribe({
        next: (response) => {
          console.log('Profile update response:', response);

          if (response.error === false) {
            this.profileUpdateSuccess = 'Cập nhật thông tin thành công!';

            // Sau khi cập nhật thành công, gọi lại getMe() để lấy thông tin mới nhất
            this.authService.getMe().subscribe({
              next: (userData) => {
                if (userData && userData.data) {
                  console.log('Updated user data received:', userData.data);
                  console.log('Updated birthday value:', userData.data.birthday);
                  this.getUserData = userData.data;
                  localStorage.setItem('user', JSON.stringify(userData.data));

                  // Trigger event để header component cập nhật
                  this.authService.triggerUserDataChange();

                  this.populateProfileForm();
                }
                this.isUpdatingProfile = false;
              },
              error: () => {
                // Vẫn hiển thị thành công ngay cả khi không thể tải lại dữ liệu
                this.isUpdatingProfile = false;
              }
            });

            // Hide success message after 4 seconds
            setTimeout(() => {
              this.profileUpdateSuccess = null;
            }, 4000);
          } else {
            this.error = response.message || 'Cập nhật thông tin thất bại';
            this.isUpdatingProfile = false;
          }
        },
        error: (error) => {
          console.error('Error updating profile:', error);

          // Handle email duplicate error
          if (error.error && error.error.errors && error.error.errors.email) {
            this.error = error.error.errors.email[0]; // Get the first email error message
            this.profileForm.get('email')?.setErrors({ 'emailExists': true });
          } else {
            this.error = 'Có lỗi xảy ra khi cập nhật thông tin';
          }

          this.isUpdatingProfile = false;
        }
      });
    } else {
      this.markFormGroupTouched(this.profileForm);
    }
  }

  // Đổi mật khẩu
  changePassword(): void {
    if (this.passwordForm.valid && this.getUserData) {
      this.isChangingPassword = true;
      this.passwordChangeSuccess = null;
      this.error = null;

      // Thay đổi tên các field theo yêu cầu của server
      const passwordData = {
        password: this.passwordForm.value.currentPassword,           // Server cần 'password' (mật khẩu hiện tại)
        new_password: this.passwordForm.value.newPassword,          // Mật khẩu mới
        confirm_password: this.passwordForm.value.confirmPassword   // Server cần 'confirm_password'
      };

      console.log('Sending password change request:', passwordData);

      this.authService.changePassword(this.getUserData.id, passwordData).subscribe({
        next: (response) => {
          console.log('Password change response:', response);

          if (response.error === false) {
            this.passwordChangeSuccess = 'Đổi mật khẩu thành công!';
            this.passwordForm.reset();

            setTimeout(() => {
              this.passwordChangeSuccess = null;
            }, 4000);
          } else {
            this.error = response.message || 'Đổi mật khẩu thất bại';
          }

          this.isChangingPassword = false;
        },
        error: (error) => {
          console.error('Error changing password:', error);

          // Handle detailed validation errors from backend
          if (error.error && error.error.errors) {
            let errorMessages: string[] = [];

            // Loop through each field error
            Object.keys(error.error.errors).forEach(field => {
              const fieldErrors = error.error.errors[field];
              if (Array.isArray(fieldErrors) && fieldErrors.length > 0) {
                errorMessages.push(...fieldErrors);
              }
            });

            // Join all error messages
            if (errorMessages.length > 0) {
              this.error = errorMessages.join('. ');
            } else {
              this.error = error.error.message || 'Dữ liệu không hợp lệ!';
            }
          } else if (error.error && error.error.message) {
            this.error = error.error.message;
          } else if (error.error && typeof error.error === 'string') {
            this.error = error.error;
          } else {
            this.error = 'Có lỗi xảy ra khi đổi mật khẩu';
          }

          this.isChangingPassword = false;
        }
      });
    } else {
      this.markFormGroupTouched(this.passwordForm);
    }
  }

  // Helper method to mark all fields as touched for validation display
  markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();
    });
  }

  // Lấy ngày sinh đúng định dạng cho input
  getBirthdayDate(): string {
    const birthday = this.getUserData?.birthday;
    if (!birthday) {
      return '';
    }

    if (typeof birthday === 'string') {
      // Nếu birthday có format datetime (YYYY-MM-DDTHH:mm:ss.sssZ), chỉ lấy phần ngày
      if (birthday.includes('T')) {
        // Chỉ lấy phần date, không parse qua Date object để tránh timezone issues
        const datePart = birthday.split('T')[0];
        console.log('Extracting date part from datetime:', birthday, '->', datePart);
        return datePart;
      }
      // Nếu birthday có format date (YYYY-MM-DD), return luôn
      if (birthday.match(/^\d{4}-\d{2}-\d{2}$/)) {
        return birthday;
      }
      // Nếu birthday có format khác, cố gắng parse một cách an toàn
      try {
        // Nếu có dấu Z hoặc timezone info, cắt bỏ để tránh timezone conversion
        let cleanBirthday = birthday.replace(/[TZ].*$/, '');
        if (cleanBirthday.match(/^\d{4}-\d{2}-\d{2}$/)) {
          return cleanBirthday;
        }

        // Fallback: parse với Date nhưng sử dụng UTC methods
        const date = new Date(birthday);
        if (!isNaN(date.getTime())) {
          // Sử dụng getUTCFullYear, getUTCMonth, getUTCDate để lấy đúng ngày UTC
          const year = date.getUTCFullYear();
          const month = String(date.getUTCMonth() + 1).padStart(2, '0');
          const day = String(date.getUTCDate()).padStart(2, '0');
          const result = `${year}-${month}-${day}`;
          console.log('UTC date conversion:', birthday, '->', result);
          return result;
        }
      } catch (error) {
        console.warn('Error parsing birthday:', error);
      }
    }

    return birthday.toString();
  }

  // Check if form field has error
  hasError(formGroup: FormGroup, fieldName: string, errorType?: string): boolean {
    const field = formGroup.get(fieldName);
    if (errorType) {
      return !!(field?.hasError(errorType) && (field?.dirty || field?.touched));
    }
    return !!(field?.invalid && (field?.dirty || field?.touched));
  }

  // Get error message for field
  getErrorMessage(formGroup: FormGroup, fieldName: string): string {
    const field = formGroup.get(fieldName);

    if (field?.hasError('required')) {
      return 'Trường này không được để trống';
    }

    if (field?.hasError('email')) {
      return 'Email không hợp lệ';
    }

    if (field?.hasError('emailExists')) {
      return 'Email này đã được sử dụng';
    }

    if (field?.hasError('minlength')) {
      const minLength = field.errors?.['minlength'].requiredLength;
      return `Tối thiểu ${minLength} ký tự`;
    }

    if (field?.hasError('pattern')) {
      if (fieldName === 'phone') {
        return 'Số điện thoại không hợp lệ';
      }
    }

    if (field?.hasError('passwordMismatch')) {
      return 'Mật khẩu xác nhận không khớp';
    }

    return '';
  }

  // Handle file selection for avatar upload
  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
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

  // Upload avatar - sử dụng API update user có sẵn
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
    formData.append('_method', 'PUT'); // Laravel cần này để hiểu đây là PUT request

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
            }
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
      }
    });
  }

  // Reset avatar upload state
  resetAvatarUpload(): void {
    this.selectedFile = null;
    this.previewUrl = null;
    // Reset file input
    const fileInput = document.getElementById('avatarInput') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  }

  // Trigger file input click
  triggerFileInput(): void {
    const fileInput = document.getElementById('avatarInput') as HTMLInputElement;
    if (fileInput) {
      fileInput.click();
    }
  }

  // Clear success and error messages
  clearMessages(): void {
    this.error = null;
    this.profileUpdateSuccess = null;
    this.passwordChangeSuccess = null;
    this.avatarUpdateSuccess = null;
  }

  // Add logout method
  logout(): void {
    this.showLogoutConfirm = true;
  }

  // Add confirmation handlers
  handleLogoutConfirm(): void {
    this.isLoggingOut = true;
    this.authService.logout().subscribe({
      next: () => {
        localStorage.removeItem('user');
        this.alertService.showSuccess('ĐĂNG XUẤT THÀNH CÔNG', 'Bạn đã đăng xuất thành công');
        setTimeout(() => {
          this.router.navigate(['/']).then(() => {
            window.location.reload();
          });
        }, 1000);
      },
      error: (error) => {
        console.error('Logout error:', error);
        localStorage.removeItem('user');
        this.alertService.showError(
          'LỖI ĐĂNG XUẤT',
          'Đã xảy ra lỗi trong quá trình đăng xuất, nhưng bạn vẫn được đăng xuất.'
        );
        setTimeout(() => {
          this.router.navigate(['/']).then(() => {
            window.location.reload();
          });
        }, 1000);
      }
    });
  }

  handleLogoutCancel(): void {
    this.showLogoutConfirm = false;
  }
}
