import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { NgIf, NgClass } from '@angular/common';
import { jwtDecode } from 'jwt-decode';
import { AlertService } from '../../services/alert.service';
import { environment } from '../../../environments/environment';
@Component({
  selector: 'app-register',
  standalone: true,
  imports: [NgIf, NgClass, FormsModule, RouterModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent implements OnInit {
  loginData = {
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  };

  showSuccessModal = false;
  message = '';
  messageType: 'error' | 'success' = 'success';

  showRegPassword = false;
  showRegConfirm = false;
  isRegistering = false;

  constructor(private router: Router) {}
  private alertService: AlertService = new AlertService();
  ngOnInit(): void {
    // @ts-ignore
    google.accounts.id.initialize({
      client_id: '66700095657-csdje5otg17mj261tmquugce9ar29f7t.apps.googleusercontent.com',
      callback: (response: any) => this.handleGoogleSignup(response)
    });

    // @ts-ignore
    google.accounts.id.renderButton(
      document.getElementById('googleBtn'),
      { theme: 'outline', size: 'large' }
    );
  }

  toggleRegPassword() {
    this.showRegPassword = !this.showRegPassword;
  }

  toggleRegConfirm() {
    this.showRegConfirm = !this.showRegConfirm;
  }

  showMessage(msg: string, type: 'error' | 'success' = 'error') {
    this.message = msg;
    this.messageType = type;
    setTimeout(() => (this.message = ''), 3000);
  }

  async onLogin() {
    this.isRegistering = true;
    try {
      const response = await fetch(`${environment.apiUrl}/api/users`, {
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
        body: JSON.stringify({
          name: this.loginData.username,
          email: this.loginData.email,
          password: this.loginData.password,
          confirm_password: this.loginData.confirmPassword
        })
      });

      const res = await response.json();

      if (res.error) {
        this.showMessage(res.message, 'error');
        return;
      }

      this.showMessage(res.message, 'success');
      this.showSuccessModal = true;
      setTimeout(() => this.closeSuccessModal(), 2000);
    } catch (err) {
      this.showMessage('Có lỗi xảy ra, vui lòng thử lại', 'error');
    } finally {
      this.isRegistering = false;
    }
  }

  closeSuccessModal() {
    this.showSuccessModal = false;
    this.router.navigate(['/login']);
  }

  async handleGoogleSignup(response: any) {
    try {
      const decodedToken: any = jwtDecode(response.credential);
      const name = decodedToken.name;
      const email = decodedToken.email;
      const image = decodedToken.picture;

      const fetchResponse = await fetch(`${environment.apiUrl}/api/google`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json', // Yêu cầu server trả về JSON
        },
        body: JSON.stringify({ name, email, image }),
        credentials: 'include', // <--- THÊM DÒNG NÀY
      });

      if (!fetchResponse.ok) {
        const errorData = await fetchResponse.json();
        throw new Error(errorData.message || 'Lỗi từ server');
      }

      const responseApi = await fetchResponse.json();

      console.log(responseApi);


      if (responseApi.error) {
        this.alertService.showError(
          'Có lỗi xảy ra khi xác thực!',
          'Không thể xác thực!'
        );
      } else {
        localStorage.setItem('user', JSON.stringify(responseApi.data));
        this.alertService.showSuccess(
          'Đăng nhập Google thành công',
          `Xin chào ${name}`
        );

        setTimeout(() => {
          this.router.navigate(['/']).then(() => {
            window.location.reload();
          });
        }, 3000); // chờ 3s
      }
    } catch (error) {
      console.error('Lỗi khi giải mã token Google:', error);
      this.alertService.showError(
        'Lỗi đăng nhập',
        'Không thể xử lý thông tin đăng nhập Google.'
      );
    }
  }
}