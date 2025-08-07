import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';

@Component({
  selector: 'app-forgotpw',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule
  ],
  templateUrl: './forgotpw.component.html',
  styleUrls: ['./forgotpw.component.css']
})
export class ForgotpwComponent {
  loginData = { email: '' };
  errorMessage = '';
  successMessage = '';
  showSuccessModal = false;
  isLoading: boolean = false; // Thêm biến loading state

  constructor(private router: Router) { }

  async onLogin() {
    const email = this.loginData.email?.trim();
    if (!email) {
      this.errorMessage = 'Vui lòng nhập email';
      return;
    }

    // Bắt đầu loading
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = `Mã xác minh đã được gửi tới ${email}`;

    try {
      let res = await fetch("http://localhost:8000/api/users/send-otp", {
        method: "POST",
        body: JSON.stringify({ email }),
        headers: {
          'Content-Type': 'application/json'
        }
      }).then(res => res.json());

      if (res.error) {
        this.errorMessage = res.message;
        this.showSuccessModal = false;
      } else {
        this.showSuccessModal = true;
      }
    } catch (error) {
      this.errorMessage = 'Có lỗi xảy ra, vui lòng thử lại sau';
    } finally {
      // Kết thúc loading sau 2 giây
      setTimeout(() => {
        this.isLoading = false;
      }, 2000);
    }
  }

  // đóng popup, chuyển hướng
  closeSuccessModal(): void {
    this.showSuccessModal = false;
    this.router.navigate(['/verityotp'], {queryParams: {email: this.loginData.email}});
  }
}
