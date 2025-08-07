import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { HttpClientModule, HttpClient, HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-verityotp',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    HttpClientModule
  ],
  templateUrl: './verityotp.component.html',
  styleUrls: ['./verityotp.component.css']
})
export class VerityotpComponent {
  loginData = {
    email: '',
    otp: ''
  };
  errorMessage = '';
  successMessage = '';
  showSuccessModal = false;

  constructor(
    private router: Router,
    private http: HttpClient,
    private routes: ActivatedRoute
  ) {
    this.loginData.email = this.routes.snapshot.queryParamMap.get('email') as string;
  }

  onLogin(): void {
    this.errorMessage = '';
    this.successMessage = '';

    const { email, otp } = this.loginData;
    if (!/^\d{6}$/.test(otp)) {
      this.errorMessage = 'Mã OTP phải gồm đúng 6 chữ số.';
      return;
    }
    
    this.http
      .post<{ error: boolean; message: string; token?: string }>(
        'http://localhost:8000/api/users/verify-otp',
        { email, otp }
      ) 
      .subscribe({
        next: (res) => {
          
          
          if (res.error) {
            this.errorMessage = res.message;
          } else {
            
            if (res.token) {
              localStorage.setItem('auth_token', res.token);
            }console.log(res);
            this.successMessage = res.message;
            this.showSuccessModal = true;
            this.router.navigate(['/resetpass'], {queryParams:{email: this.loginData.email}});
          }
        },
        error: (err: HttpErrorResponse) => {
          const body = err.error as { message?: string };
          this.errorMessage =
            body?.message ||
            `Lỗi ${err.status}: Không thể xác thực OTP.`;
        }
      });
  }

  onBack(): void {
    this.router.navigate(['/forgotpw']);
  }

  closeSuccessModal(): void {
    this.showSuccessModal = false;
    
  }
}
