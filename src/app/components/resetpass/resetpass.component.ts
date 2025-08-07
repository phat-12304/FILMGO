import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule, NgForm } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { CommonModule } from '@angular/common';


@Component({
  selector: 'app-forgot-password',
  templateUrl: './resetpass.component.html',
  imports:[FormsModule, CommonModule],
  styleUrls: ['./resetpass.component.css']  
})
export class ResetpassComponent implements OnInit {
  // Lấy token từ query param ?token=...
  token: string | null = null;
  email: string;
  // Đối tượng binding với form
  data = {
    newPassword: '',
    confirmPassword: ''
  };

  // Điều khiển show/hide mật khẩu
  showPassword = false;
  showConfirm  = false;

  // Thông báo lỗi (nếu có)
  errorMessage = '';

  constructor(
    private route: ActivatedRoute,
    private auth: AuthService,
    private router: Router
  ) {
    this.email = this.route.snapshot.queryParamMap.get('email') as string;
  }

  ngOnInit(): void {
    // đọc token từ URL
    this.token = this.route.snapshot.queryParamMap.get('token');
    if (!this.token) {
      // nếu không có token, chuyển về trang login hoặc show lỗi
      this.errorMessage = 'Liên kết không hợp lệ.';
    }
  }

  onReset(form: NgForm) {
    if (form.invalid) {
      this.errorMessage = 'Vui lòng điền đầy đủ thông tin.';
      return;
    }

    if (this.data.newPassword !== this.data.confirmPassword) {
      this.errorMessage = 'Mật khẩu xác nhận không khớp.';
      return;
    }

    // Gọi service để submit lên backend
    this.auth.resetPassword( this.email, this.data.newPassword, this.data.confirmPassword)
      .subscribe({
        next: () => {
          // thành công: chuyển về login
          this.router.navigate(['/login'], {
            queryParams: { reset: 'success' }
          });
        },
        error: err => {
          // xử lý lỗi trả về từ server
          this.errorMessage = err.error?.message || 'Đã có lỗi xảy ra.';
        }
      });
  }

  // Toggle show/hide
  toggle(field: 'pw' | 'cf') {
    if (field === 'pw') {
      this.showPassword = !this.showPassword;
    } else {
      this.showConfirm = !this.showConfirm;
    }
  }
}
