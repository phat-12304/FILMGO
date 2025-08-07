// admin-layout.component.ts
import { Component, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { HeaderComponent } from './components/admin/header/header.component';
import { CommonModule } from '@angular/common';
import { AdminLoadingScreenComponent } from './components/shared/spinner/admin-loading-screen.component';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterModule, HeaderComponent, CommonModule, AdminLoadingScreenComponent],
  template: `
    <app-admin-loading-screen *ngIf="isLoading"></app-admin-loading-screen>

    <app-header>
      <div class="error-container" *ngIf="hasError">
        <div class="text-red-500 text-center p-8">
          <i class="fas fa-exclamation-triangle text-2xl"></i>
          <p class="mt-2">Có lỗi xảy ra khi tải trang!</p>
          <button class="mt-4 bg-red-600 text-white px-4 py-2 rounded" (click)="retry()">
            Thử lại
          </button>
        </div>
      </div>

      <router-outlet *ngIf="!isLoading && !hasError"></router-outlet>
    </app-header>
  `,
  styles: [`
    .loading-container, .error-container {
      background-color: #141414;
      min-height: 200px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
  `]
})
export class AdminLayoutComponent implements OnInit {
  isLoading = true;
  hasError = false;

  ngOnInit() {
    this.loadContent();
  }

  loadContent() {
    this.isLoading = true;
    this.hasError = false;

    // Simulate loading time
    setTimeout(() => {
      try {
        // Có thể thêm logic kiểm tra các dependencies ở đây
        this.isLoading = false;
        console.log('Admin layout loaded successfully');
      } catch (error) {
        console.error('Error loading admin layout:', error);
        this.hasError = true;
        this.isLoading = false;
      }
    }, 1000); // Tăng thời gian để xem loading rõ hơn
  }

  retry() {
    this.loadContent();
  }
}
