import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { NgIf } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { AlertService } from '../../services/alert.service';
import { SpinnerComponent } from '../shared/spinner/spinner.component';
import { jwtDecode } from 'jwt-decode';
import { environment } from '../../../environments/environment';
import { GoogleScriptLoaderService } from '../../services/google-script-loader.service';

// Declare google object for TypeScript
declare const google: any;

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [NgIf, FormsModule, RouterModule, SpinnerComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent implements OnInit {
  loginData = {
    email: '',
    password: '',
    rememberMe: false,
  };
  isLoading = false;
  showLoginPassword = false;

  constructor(
    private router: Router,
    private authService: AuthService,
    private googleScriptLoader: GoogleScriptLoaderService,
    private alertService: AlertService
  ) { }

  async ngOnInit(): Promise<void> {
  //   tự động điền lại khi logout
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    const rememberedPassword = localStorage.getItem('rememberedPassword');
    if (rememberedEmail && rememberedPassword) {
      this.loginData.email = rememberedEmail;
      this.loginData.password = rememberedPassword;
      this.loginData.rememberMe = true;
    }
    //  load google script
    await this.googleScriptLoader.loadScript();
    // @ts-ignore
    google.accounts.id.initialize({
      client_id: '66700095657-csdje5otg17mj261tmquugce9ar29f7t.apps.googleusercontent.com',
      // client_secrect: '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',
      callback: (response: any) => this.handleLoginByGoogle(response)
    });
    // Chỉ chạy trên browser
    if (typeof window !== 'undefined') {
      await this.googleScriptLoader.loadScript();

      // Kiểm tra xem Google script đã được load thành công chưa
      if (typeof google !== 'undefined' && google.accounts && google.accounts.id) {
        // @ts-ignore
        google.accounts.id.initialize({
          client_id: '66700095657-csdje5otg17mj261tmquugce9ar29f7t.apps.googleusercontent.com',
          // client_secrect: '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',
          callback: (response: any) => this.handleLoginByGoogle(response)
        });

        // @ts-ignore
        google.accounts.id.renderButton(
          document.getElementById('googleBtn'),
          { theme: 'outline', size: 'large' }
        );
      }

      //   tự động điền lại khi logout
      const rememberedEmail = localStorage.getItem('rememberedEmail');
      const rememberedPassword = localStorage.getItem('rememberedPassword');
      if (rememberedEmail && rememberedPassword) {
        this.loginData.email = rememberedEmail;
        this.loginData.password = rememberedPassword;
        this.loginData.rememberMe = true;
      }
    }
  }

  async handleLoginByGoogle(response: any) {
    try {
      const decodedToken: any = jwtDecode(response.credential);

      const name = decodedToken.name;
      const email = decodedToken.email;
      const image = decodedToken.picture;

      const fetchResponse = await fetch(`${environment.apiUrl}/api/google`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ name, email, image }),
        credentials: 'include',
      });

      if (!fetchResponse.ok) {
        const errorData = await fetchResponse.json();
        throw new Error(errorData.message || 'Lỗi từ server');
      }

      const responseApi = await fetchResponse.json();

      if (responseApi.error) {
        this.alertService.showError(
          'Có lỗi xảy ra khi xác thực!',
          'Không thể xác thực!'
        );
      } else {
        localStorage.setItem('user', JSON.stringify(responseApi.data));

        // Trigger event để header component cập nhật
        this.authService.triggerUserDataChange();

        this.alertService.showSuccess(
          'Đăng nhập Google thành công',
          `Xin chào ${name}`
        );

        // Thêm delay ngắn để đảm bảo header được cập nhật
        setTimeout(() => {
          this.router.navigate(['/']);
        }, 1000); // Giảm từ 3000ms xuống 1000ms
      }
    } catch (error) {
      console.error('Lỗi khi giải mã token Google:', error);
      this.alertService.showError(
        'Lỗi đăng nhập',
        'Không thể xử lý thông tin đăng nhập Google.'
      );
    }
  }


  toggleLoginPassword() {
    this.showLoginPassword = !this.showLoginPassword;
  }

  async onLogin() {
    if (!this.loginData.email || !this.loginData.password) {
      this.alertService.showError('Lỗi đăng nhập', 'Vui lòng nhập đầy đủ email và mật khẩu');
      return;
    }

    this.isLoading = true;

    try {
      this.authService.login(this.loginData.email, this.loginData.password).subscribe({
        next: (response) => {
          if (!response.error) {
            this.authService.getMe().subscribe({
              next: (userData) => {
                if (userData) {
                  // Lưu user
                  localStorage.setItem('user', JSON.stringify(userData.data));

                  // Trigger event để header component cập nhật
                  this.authService.triggerUserDataChange();

                  //  ghi nhớ tài khoản
                  if (this.loginData.rememberMe) {
                    localStorage.setItem('rememberedEmail', this.loginData.email);
                    localStorage.setItem('rememberedPassword', this.loginData.password);
                  } else {
                    localStorage.removeItem('rememberedEmail');
                    localStorage.removeItem('rememberedPassword');
                  }

                  this.alertService.showSuccess('Đăng nhập thành công', 'Chào mừng bạn đã quay trở lại!');

                  // Thêm delay ngắn để đảm bảo header được cập nhật
                  setTimeout(() => {
                    const role = userData.data.role;

                    if (role === 'admin') {
                      this.router.navigate(['/admin/dashboard']);
                    } else if (role === 'staff') {
                      this.router.navigate(['/staff']);
                    } else {
                      this.router.navigate(['/']);
                    }
                  }, 500); // Giảm từ 1000ms xuống 500ms

                } else {
                  this.alertService.showError('Lỗi đăng nhập', 'Không thể lấy thông tin người dùng. Vui lòng thử lại.');
                }
                this.isLoading = false;
              },
              error: (error) => {
                console.error('Error fetching user data:', error);
                const msg = error.error?.message || 'Đã xảy ra lỗi khi lấy thông tin người dùng.';
                this.alertService.showError('Lỗi đăng nhập', msg);
                this.isLoading = false;
              }
            });
          } else {
            let errorMessage = 'Đăng nhập thất bại.';
            if (response.errors) {
              const errors = response.errors;
              if (errors.email?.length > 0) errorMessage = errors.email[0];
              else if (errors.password?.length > 0) errorMessage = errors.password[0];
            } else if (response.message) {
              errorMessage = response.message;
            }
            this.alertService.showError('Lỗi đăng nhập', errorMessage);
            this.isLoading = false;
          }
        },
        error: (error) => {
          console.error('Login error:', error);
          let errorMessage = 'Sai email hoặc mật khẩu.';
          if (error.error) {
            const errors = error.error.errors;
            if (errors?.email?.length > 0) errorMessage = errors.email[0];
            else if (errors?.password?.length > 0) errorMessage = errors.password[0];
            else if (error.error.message) errorMessage = error.error.message;
          }
          this.alertService.showError('Lỗi đăng nhập', errorMessage);
          this.isLoading = false;
        }
      });
    } catch (error) {
      console.error('Login error:', error);
      this.alertService.showError('Lỗi hệ thống', 'Đã xảy ra lỗi không mong muốn. Vui lòng thử lại sau.');
      this.isLoading = false;
    }
  }
}
