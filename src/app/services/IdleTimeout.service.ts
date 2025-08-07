import { Injectable, NgZone, Inject, PLATFORM_ID } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { AlertService } from './alert.service'; 
import { AuthService } from './auth.service';   

@Injectable({
  providedIn: 'root'
})
export class IdleTimeoutService {
  private timeout: any;
  private readonly idleTime = 24 * 60 * 1000; 

  constructor(
    private http: HttpClient,
    private router: Router,
    private ngZone: NgZone,
    private authService: AuthService,
    private alertService: AlertService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  startWatching(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.resetTimer();
    const events = ['mousemove', 'keydown', 'click', 'scroll'];
    events.forEach(event =>
      window.addEventListener(event, () => this.resetTimer())
    );
  }

  private resetTimer(): void {
    if (this.timeout) clearTimeout(this.timeout);

    this.timeout = setTimeout(() => {
      this.handleLogout();
    }, this.idleTime);
  }

  private handleLogout(): void {
    this.authService.logout().subscribe({
      next: () => {
        localStorage.clear();
        sessionStorage.clear();

        this.alertService.showSuccess(
          'Bạn đã bị đăng xuất',
           'Vì không hoạt động quá lâu'
        );

        this.ngZone.run(() => {
          this.router.navigate(['/login']).then(() => {
            if (isPlatformBrowser(this.platformId)) {
              window.history.replaceState(null, '', '/login');
              window.location.reload();
            }
          });
        });
      },
      error: () => {
        // Vẫn logout frontend nếu gọi API thất bại
        localStorage.clear();
        sessionStorage.clear();

        this.alertService.showSuccess(
          'Bạn đã bị đăng xuất',
          'Vì không hoạt động quá lâu',
          8000
        );

        this.ngZone.run(() => {
          this.router.navigate(['/login']).then(() => {
            if (isPlatformBrowser(this.platformId)) {
              window.location.reload();
            }
          });
        });
      }
    });
  }
}
