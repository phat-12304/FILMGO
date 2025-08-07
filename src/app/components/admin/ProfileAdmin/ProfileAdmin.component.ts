import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../../services/auth.service';
import { MUserData } from '../../../models/MUserData';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminLoadingScreenComponent } from '../../shared/spinner/admin-loading-screen.component';

@Component({
  selector: 'app-ProfileAdmin',
  templateUrl: './ProfileAdmin.component.html',
  styleUrls: ['./ProfileAdmin.component.css'],
  imports: [FormsModule, RouterModule, CommonModule, ReactiveFormsModule, AdminLoadingScreenComponent],
  standalone: true,
})
export class ProfileAdminComponent implements OnInit {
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

  constructor(
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private formBuilder: FormBuilder
  ) {
    this.initializeForms();
  }

  ngOnInit(): void {
    this.loadUserData();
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
          // Kiểm tra role của người dùng
          if (response.data.role !== 'admin') {
            this.error = 'Bạn không có quyền truy cập trang này';
            setTimeout(() => {
              this.router.navigate(['/']);
            }, 2000);
            return;
          }

          this.getUserData = response.data as MUserData;

          // Lưu thông tin người dùng vào localStorage nếu chưa có
          localStorage.setItem('user', JSON.stringify(response.data));

          this.populateProfileForm();
          console.log('Admin data loaded:', this.getUserData);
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
        console.error('Error loading admin data:', error);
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
      this.profileForm.patchValue({
        name: this.getUserData.name,
        email: this.getUserData.email,
        phone: this.getUserData.phone,
        birthday: this.getBirthdayDate()
      });
    }
  }

  // Cập nhật thông tin cá nhân
  updateProfile(): void {
    if (this.profileForm.valid && this.getUserData) {
      this.isUpdatingProfile = true;
      this.profileUpdateSuccess = null;
      this.error = null;

      const formData = this.profileForm.value;

      this.authService.updateUserProfile(this.getUserData.id, formData).subscribe({
        next: (response) => {
          console.log('Profile update response:', response);

          if (response.error === false) {
            this.profileUpdateSuccess = 'Cập nhật thông tin thành công!';

            // Hiển thị thông báo và reload sau 1 giây
            setTimeout(() => {
              window.location.reload();
            }, 1000);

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

          if (error.error && error.error.message) {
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
    if (birthday && typeof birthday === 'string' && birthday.includes('T')) {
      return birthday.split('T')[0];
    }
    return birthday || '';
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

    console.log('Uploading avatar for admin:', this.getUserData.id);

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
                console.log('ProfileAdmin: Updated user data:', userData.data);
                localStorage.setItem('user', JSON.stringify(userData.data));

                // Manually trigger event để đảm bảo header cập nhật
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
    // Hiển thị thông báo đang xử lý
    const confirmLogout = confirm("Bạn có chắc muốn đăng xuất không?");

    if (confirmLogout) {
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
          alert('Đã xảy ra lỗi trong quá trình đăng xuất, nhưng bạn vẫn được đăng xuất.');
          this.router.navigate(['/']).then(() => {
            window.location.reload();
          });
        }
      });
    }
  }
}
