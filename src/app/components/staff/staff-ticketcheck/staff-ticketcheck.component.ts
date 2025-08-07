// staff-ticketcheck.component.ts
import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ZXingScannerModule } from '@zxing/ngx-scanner';
import { BarcodeFormat } from '@zxing/library';
import { StaffService, Ticket, StaffDashboardStats, TicketVerificationResult } from '../../../services/staff.service';
import { catchError, finalize } from 'rxjs/operators';
import { of } from 'rxjs';

@Component({
  selector: 'app-staff-ticketcheck',
  standalone: true,
  imports: [CommonModule, FormsModule, ZXingScannerModule],
  template: `
    <div class="staff-dashboard">
      <!-- Loading overlay -->
      <div *ngIf="isLoading" class="loading-overlay">
        <div class="loading-spinner">
          <div class="spinner"></div>
          <p>Đang tải dữ liệu...</p>
        </div>
      </div>

      <!-- Error message -->
      <div *ngIf="error" class="error-message">
        <div class="error-content">
          <i class="fas fa-exclamation-triangle"></i>
          <p>{{ error }}</p>
          <button (click)="loadDashboardData()" class="retry-btn">Thử lại</button>
        </div>
      </div>

      <div class="dashboard-header">
        <h1 class="text-2xl font-bold text-white mb-4">Soát vé</h1>
        <p class="text-gray-300">Quét mã QR hoặc nhập mã vé để soát vé cho khách hàng</p>
      </div>

      <div class="dashboard-content" *ngIf="!isLoading && !error">
        <!-- Form soát vé - Ưu tiên cao nhất -->
        <div class="ticket-verification">
          <div class="verification-form-container">
            <h2 class="section-title">
              {{ isQrMode ? 'Quét mã QR vé FILMGO' : 'Soát vé thủ công' }}
            </h2>

             <!-- Chuyển đổi chế độ -->
             <form class="mode-selection-form">
               <div class="mode-switch">
                 <button
                   type="button"
                   (click)="switchToQrMode()"
                   class="mode-btn"
                   [class.active]="isQrMode"
                 >
                   <i class="fa-solid fa-qrcode"></i>
                   <span>Quét QR Code</span>
                 </button>
                 <button
                   type="button"
                   (click)="switchToManualMode()"
                   class="mode-btn"
                   [class.active]="!isQrMode"
                 >
                   <i class="fa-solid fa-keyboard"></i>
                   <span>Nhập tay</span>
                 </button>
               </div>
             </form>

             <!-- Chế độ quét QR -->
             <div *ngIf="isQrMode" class="qr-scan-section">
               <div class="qr-scanner-container">
                 <div class="qr-content-wrapper">
                   <!-- QR Scanner thực tế -->
                   <div *ngIf="isQrActive" class="qr-scanner-wrapper">
                     <div class="scanner-container">
                       <zxing-scanner
                         #scanner
                         [device]="selectedDevice"
                         [formats]="allowedFormats"
                         [enable]="isQrActive"
                         (scanSuccess)="onQrCodeResult($event)"
                         (scanError)="onQrScanError($event)"
                         (hasDevices)="onCameraDevicesFound($event)"
                         (permissionResponse)="onCameraPermissionResponse($event)"
                         class="qr-scanner">
                       </zxing-scanner>

                       <div class="scanner-overlay">
                         <div class="qr-frame"></div>
                         <div class="qr-instructions">
                           Đặt mã QR vào khung hình
                         </div>
                       </div>
                     </div>
                     <div class="scanner-controls">
                       <button (click)="stopQrScanner()" class="stop-qr-btn">
                         <i class="fa-solid fa-stop"></i>
                         Dừng quét
                       </button>
                     </div>
                   </div>

                   <!-- Chọn camera -->
                   <div *ngIf="!isQrActive && hasDevices" class="camera-selection">
                     <h3>
                       <i class="fa-solid fa-camera"></i>
                       Chọn camera
                     </h3>
                     <div class="camera-list">
                       <button
                         *ngFor="let device of availableDevices"
                         (click)="selectDevice(device)"
                         class="camera-btn"
                         [class.active]="selectedDevice?.deviceId === device.deviceId"
                       >
                         <i class="fa-solid fa-video"></i>
                         {{ device.label || 'Camera ' + (availableDevices.indexOf(device) + 1) }}
                       </button>
                     </div>
                     <button (click)="startQrScanner()" class="start-qr-btn">
                       <i class="fa-solid fa-play"></i>
                       Bắt đầu quét
                     </button>
                   </div>

                   <!-- Không có camera -->
                   <div *ngIf="!isQrActive && !hasDevices" class="qr-not-supported">
                     <div class="qr-not-supported-icon">
                       <i class="fa-solid fa-camera-slash"></i>
                     </div>
                     <h3>Không tìm thấy camera</h3>
                     <p>Vui lòng kiểm tra quyền truy cập camera hoặc chuyển sang chế độ nhập tay</p>
                     <div class="not-supported-actions">
                       <button (click)="switchToManualMode()" class="switch-mode-btn">
                         <i class="fa-solid fa-keyboard"></i>
                         Chuyển sang nhập tay
                       </button>
                       <button (click)="refreshDevices()" class="refresh-btn">
                         <i class="fa-solid fa-refresh"></i>
                         Làm mới danh sách camera
                       </button>
                     </div>
                   </div>
                 </div>
               </div>

               <!-- Kết quả quét QR -->
               <div *ngIf="qrResult" class="qr-result">
                 <div class="qr-result-content">
                   <div class="qr-result-icon">🎯</div>
                   <div class="qr-result-text">
                     <strong>Mã QR đã quét:</strong>
                     <span class="qr-code">{{ qrResult }}</span>
                   </div>
                   <button (click)="verifyQrTicket()" class="verify-qr-btn" [disabled]="isVerifying">
                     {{ isVerifying ? 'Đang xác thực...' : 'Xác thực vé' }}
                   </button>
                 </div>
               </div>

               <!-- Thông báo lỗi quét -->
               <div *ngIf="qrScanError" class="qr-error">
                 <div class="qr-error-content">
                   <div class="qr-error-icon">⚠️</div>
                   <p>{{ qrScanError }}</p>
                   <button (click)="clearQrError()" class="clear-error-btn">
                     Xóa lỗi
                   </button>
                 </div>
               </div>
             </div>

             <!-- Chế độ nhập tay -->
             <div *ngIf="!isQrMode" class="manual-verification">
               <div class="manual-input-container">
                 <div class="manual-content-wrapper">
                   <h3>
                     <i class="fa-solid fa-keyboard"></i>
                     Nhập mã vé thủ công
                   </h3>
                   <div class="manual-input-form">
                     <div class="input-field">
                       <input
                         type="text"
                         [(ngModel)]="ticketCode"
                         placeholder="Nhập mã vé FILMGO#... cần soát"
                         class="manual-ticket-input"
                         (keyup.enter)="verifyTicket()"
                         [disabled]="isVerifying"
                       >
                     </div>
                     <button
                       (click)="verifyTicket()"
                       class="manual-verify-btn"
                       [disabled]="!ticketCode.trim() || isVerifying"
                     >
                       <i class="fa-solid fa-check"></i>
                       <span *ngIf="!isVerifying">Soát vé</span>
                       <span *ngIf="isVerifying">Đang soát...</span>
                     </button>
                   </div>
                 </div>
               </div>
             </div>

             <!-- Kết quả soát vé -->
             <div *ngIf="verificationResult" class="verification-result">
               <div [class]="'result-card ' + (verificationResult.isValid ? 'valid' : 'invalid')">
                 <div class="result-icon">
                   {{ verificationResult.isValid ? '✅' : '❌' }}
                 </div>
                 <div class="result-info">
                   <h3>{{ verificationResult.message }}</h3>

                   <!-- Hiển thị thông tin thu gọn khi thành công -->
                   <div *ngIf="verificationResult.isValid && verificationResult.ticket" class="ticket-details-compact">
                     <p><strong>{{ verificationResult.ticket.customerName }}</strong> - {{ verificationResult.ticket.movieName }}</p>
                     <div class="compact-info">
                       <span class="info-item">🎫 {{ verificationResult.ticket.ticketCode || getCurrentTicketCode() }}</span>
                       <span class="info-item">⏰ {{ getCurrentTime() }}</span>
                     </div>
                   </div>

                   <!-- Thông tin lỗi chi tiết -->
                   <div *ngIf="!verificationResult.isValid" class="error-details">
                     <p class="error-message">{{ verificationResult.error || 'Vé không hợp lệ hoặc đã được sử dụng' }}</p>
                   </div>
                 </div>
               </div>
             </div>
           </div>
         </div>

        <!-- Thống kê nhanh - Chuyển xuống dưới -->
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon">🎫</div>
            <div class="stat-info">
              <h3 class="stat-title">Vé chờ soát</h3>
              <p class="stat-number">{{ dashboardStats?.pendingTicketsCount || pendingTickets.length }}</p>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-icon">✅</div>
            <div class="stat-info">
              <h3 class="stat-title">Vé đã soát</h3>
              <p class="stat-number">{{ dashboardStats?.verifiedTicketsCount || verifiedTickets.length }}</p>
            </div>
          </div>
        </div>

        <!-- Danh sách vé gần đây -->
        <div class="recent-tickets">
          <h2 class="section-title">Danh sách tất cả vé</h2>
          <div class="tickets-table">
            <div class="table-header">
              <span class="column-stt">STT</span>
              <span class="column-customer">Khách hàng</span>
              <span class="column-movie">Phim</span>
              <span class="column-showtime">Suất chiếu</span>
              <span class="column-status">Trạng thái</span>
            </div>
            <div
              *ngFor="let ticket of recentTickets; let i = index"
              class="table-row"
              [class.verified]="ticket.status === 'verified'"
              [class.pending]="ticket.status === 'pending'"
            >
              <span class="column-stt">{{ i + 1 }}</span>
              <span class="column-customer">{{ ticket.customerName }}</span>
              <span class="column-movie">{{ ticket.movieName }}</span>
              <span class="column-showtime">
                <span class="date-display">{{ getShowtimeDate(ticket.showtime) }}</span>
                <span class="time-display">Thời gian: {{ getShowtimeTime(ticket.showtime) }}</span>
              </span>
              <span class="column-status status-badge" [class]="ticket.status">
                {{ getStatusText(ticket.status) }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .staff-dashboard {
      padding: 2rem;
      background-color: #141414;
      min-height: 100vh;
      color: white;
      position: relative;
    }

    .loading-overlay {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(20, 20, 20, 0.9);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }

    .loading-spinner {
      text-align: center;
      color: white;
    }

    .spinner {
      width: 40px;
      height: 40px;
      border: 4px solid #FF0033;
      border-top: 4px solid transparent;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin: 0 auto 1rem;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    .error-message {
      background: rgba(255, 0, 51, 0.1);
      border: 2px solid #FF0033;
      border-radius: 8px;
      padding: 1rem;
      margin-bottom: 1rem;
    }

    .error-content {
      display: flex;
      align-items: center;
      gap: 1rem;
      color: #FF0033;
    }

    .retry-btn {
      background: #B71C1C;
      color: white;
      border: 2px solid #FF0033;
      padding: 0.5rem 1rem;
      border-radius: 4px;
      cursor: pointer;
      font-size: 0.875rem;
      transition: all 0.3s ease;
    }

    .retry-btn:hover {
      background: #D32F2F;
      border-color: #FF0033;
    }

    .dashboard-header {
      margin-bottom: 2rem;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 1.5rem;
      margin-bottom: 2rem;
    }

    .stat-card {
      background: linear-gradient(135deg, #1e293b, #334155);
      padding: 1.5rem;
      border-radius: 12px;
      display: flex;
      align-items: center;
      gap: 1rem;
      border: 1px solid #475569;
    }

    .stat-icon {
      font-size: 2rem;
      width: 60px;
      height: 60px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(255, 255, 255, 0.1);
      border-radius: 50%;
    }

    .stat-title {
      font-size: 0.875rem;
      color: #94a3b8;
      margin-bottom: 0.5rem;
    }

    .stat-number {
      font-size: 1.5rem;
      font-weight: bold;
      color: #f1f5f9;
    }

    /* Verification Form Container */
    .verification-form-container {
      background: #1e293b;
      border-radius: 12px;
      padding: 1.5rem;
      border: 1px solid #475569;
    }

    .mode-selection-form {
      margin-bottom: 1.5rem;
    }

    /* Mode Switch */
    .mode-switch {
      display: flex;
      gap: 1rem;
      justify-content: center;
      background: #334155;
      padding: 0.5rem;
      border-radius: 12px;
      border: 1px solid #475569;
    }

    .mode-btn {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem 1.5rem;
      background: transparent;
      color: #94a3b8;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.3s ease;
      font-weight: 500;
      flex: 1;
      justify-content: center;
    }

    .mode-btn i {
      font-size: 1.1rem;
    }

    .mode-btn:hover {
      background: #475569;
      color: white;
    }

    .mode-btn.active {
      background: #B71C1C;
      color: white;
      border: 2px solid #FF0033;
      box-shadow: 0 2px 8px rgba(255, 0, 51, 0.3);
    }

    .section-title {
      font-size: 1.25rem;
      font-weight: bold;
      margin-bottom: 1rem;
      color: #f1f5f9;
    }

    .ticket-verification {
      margin-bottom: 2rem;
    }

    /* QR Scanner Styles */
    .qr-scan-section {
      text-align: center;
    }

    .qr-scanner-container {
      margin-bottom: 1.5rem;
      min-height: 300px;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    .qr-content-wrapper {
      background: #334155;
      border-radius: 12px;
      padding: 2rem;
      border: 2px dashed #475569;
      min-height: 300px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
    }

    .qr-scanner-wrapper {
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      width: 100%;
    }

    .scanner-container {
      position: relative;
      width: 100%;
      max-width: 400px;
      height: 300px;
      margin: 0 auto;
      border-radius: 12px;
      overflow: hidden;
      background: #000;
    }

    .qr-scanner {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .scanner-overlay {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      pointer-events: none;
    }

    .scanner-controls {
      display: flex;
      gap: 1rem;
      justify-content: center;
      margin-top: 1rem;
    }

    .qr-frame {
      width: 200px;
      height: 200px;
      border: 4px solid #FF0033;
      border-radius: 12px;
      position: relative;
    }

    .qr-frame::before {
      content: '';
      position: absolute;
      top: -4px;
      left: -4px;
      right: -4px;
      bottom: -4px;
      border: 2px solid rgba(255, 0, 51, 0.3);
      border-radius: 12px;
      animation: pulse 2s infinite;
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }

    .qr-instructions {
      position: absolute;
      bottom: -40px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(0, 0, 0, 0.8);
      color: white;
      padding: 0.5rem 1rem;
      border-radius: 20px;
      font-size: 0.875rem;
      white-space: nowrap;
    }

    .stop-qr-btn {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      background: #B71C1C;
      color: white;
      border: 2px solid #FF0033;
      padding: 0.75rem 1.5rem;
      border-radius: 8px;
      cursor: pointer;
      font-weight: 600;
      transition: all 0.3s ease;
    }

    .stop-qr-btn:hover {
      background: #D32F2F;
      border-color: #FF0033;
    }


    /* Camera Selection */
    .camera-selection {
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      width: 100%;
    }

    .camera-selection h3 {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 1.25rem;
      margin-bottom: 1rem;
      color: #f1f5f9;
    }

    .camera-list {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin-bottom: 1.5rem;
    }

    .camera-btn {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      background: #475569;
      color: #f1f5f9;
      border: 2px solid #64748b;
      border-radius: 8px;
      padding: 0.75rem 1rem;
      cursor: pointer;
      transition: all 0.3s ease;
      text-align: left;
    }

    .camera-btn:hover {
      background: #64748b;
    }

    .camera-btn.active {
      background: #B71C1C;
      border: 2px solid #FF0033;
      color: white;
    }

    .qr-not-supported {
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      width: 100%;
    }

    .qr-not-supported-icon {
      font-size: 3rem;
      margin-bottom: 1rem;
      color: #FF0033;
    }

    .not-supported-actions {
      display: flex;
      gap: 1rem;
      justify-content: center;
      flex-wrap: wrap;
    }

    .qr-not-supported h3 {
      font-size: 1.25rem;
      margin-bottom: 0.5rem;
      color: #f1f5f9;
    }

    .qr-not-supported p {
      color: #94a3b8;
      margin-bottom: 1.5rem;
    }

    .switch-mode-btn, .start-qr-btn, .refresh-btn {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      background: #B71C1C;
      color: white;
      border: 2px solid #FF0033;
      padding: 0.75rem 1.5rem;
      border-radius: 8px;
      cursor: pointer;
      font-weight: 600;
      transition: all 0.3s ease;
      margin: 0.25rem;
    }

    .switch-mode-btn:hover, .start-qr-btn:hover, .refresh-btn:hover {
      background: #D32F2F;
      border-color: #FF0033;
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(255, 0, 51, 0.3);
    }

    .qr-result {
      background: #334155;
      border-radius: 12px;
      padding: 1.5rem;
      margin-top: 1rem;
    }

    .qr-result-content {
      display: flex;
      align-items: center;
      gap: 1rem;
      flex-wrap: wrap;
    }

    .qr-result-icon {
      font-size: 2rem;
    }

    .qr-result-text {
      flex: 1;
      text-align: left;
    }

    .qr-code {
      display: block;
      font-family: monospace;
      background: #1e293b;
      padding: 0.5rem;
      border-radius: 4px;
      margin-top: 0.5rem;
      word-break: break-all;
    }

    .verify-qr-btn {
      background: #22c55e;
      color: white;
      border: none;
      padding: 0.75rem 1.5rem;
      border-radius: 8px;
      cursor: pointer;
      font-weight: 600;
      transition: all 0.3s ease;
    }

    .verify-qr-btn:hover:not(:disabled) {
      background: #16a34a;
    }

    .verify-qr-btn:disabled {
      background: #6b7280;
      cursor: not-allowed;
    }

    /* QR Error */
    .qr-error {
      background: rgba(255, 0, 51, 0.1);
      border: 2px solid #FF0033;
      border-radius: 12px;
      padding: 1rem;
      margin-top: 1rem;
    }

    .qr-error-content {
      display: flex;
      align-items: center;
      gap: 1rem;
      color: #FF0033;
    }

    .qr-error-icon {
      font-size: 1.5rem;
    }

    .clear-error-btn {
      background: #B71C1C;
      color: white;
      border: 2px solid #FF0033;
      padding: 0.5rem 1rem;
      border-radius: 4px;
      cursor: pointer;
      font-size: 0.875rem;
      transition: all 0.3s ease;
    }

    .clear-error-btn:hover {
      background: #D32F2F;
      border-color: #FF0033;
    }

    /* Manual Verification - Redesigned to match QR form */
    .manual-verification {
      margin-bottom: 1rem;
    }

    .manual-input-section {
      text-align: center;
    }

    .qr-scan-section {
      text-align: center;
    }

    .manual-input-container {
      margin-bottom: 1.5rem;
      min-height: 300px;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    .manual-content-wrapper {
      background: #334155;
      border-radius: 12px;
      padding: 2rem;
      border: 2px dashed #475569;
      min-height: 300px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
    }

    .manual-content-wrapper h3 {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 1.25rem;
      margin-bottom: 1.5rem;
      color: #f1f5f9;
      justify-content: center;
    }

    .manual-input-form {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      align-items: center;
    }

    .input-field {
      width: 100%;
      max-width: 400px;
    }

    .manual-ticket-input {
      width: 100%;
      padding: 1rem 1.5rem;
      background: #475569;
      border: 2px solid #64748b;
      border-radius: 8px;
      color: white;
      font-size: 1rem;
      text-align: center;
      transition: all 0.3s ease;
    }

    .manual-ticket-input:focus {
      outline: none;
      border-color: #FF0033;
      box-shadow: 0 0 0 2px rgba(255, 0, 51, 0.2);
      background: #64748b;
    }

    .manual-ticket-input::placeholder {
      color: #94a3b8;
    }

    .manual-verify-btn {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      background: #B71C1C;
      color: white;
      border: 2px solid #FF0033;
      padding: 1rem 2rem;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
      font-size: 1rem;
      min-width: 150px;
      justify-content: center;
    }

    .manual-verify-btn:hover:not(:disabled) {
      background: #D32F2F;
      border-color: #FF0033;
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(255, 0, 51, 0.3);
    }

    .manual-verify-btn:disabled {
      background: #6b7280;
      cursor: not-allowed;
      transform: none;
      box-shadow: none;
    }

    .manual-verify-btn i {
      font-size: 1.1rem;
    }

    .verification-result {
      margin-top: 1.5rem;
    }

    .result-card {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 1.5rem;
      border-radius: 8px;
    }

    .result-card.valid {
      background: rgba(34, 197, 94, 0.1);
      border: 2px solid #22c55e;
    }

    .result-card.invalid {
      background: rgba(255, 0, 51, 0.1);
      border: 2px solid #FF0033;
    }

    .result-icon {
      font-size: 2rem;
    }

    .result-info h3 {
      font-size: 1.25rem;
      font-weight: bold;
      margin-bottom: 0.5rem;
    }

    .success-details {
      margin-top: 1rem;
      font-size: 0.875rem;
      color: #94a3b8;
    }

    /* Chi tiết vé thu gọn */
    .ticket-details-compact {
      margin: 0.75rem 0;
      padding: 0.75rem;
      background: rgba(34, 197, 94, 0.1);
      border-radius: 6px;
      border: 2px solid rgba(34, 197, 94, 0.3);
    }

    .ticket-details-compact p {
      margin: 0 0 0.5rem 0;
      color: #f1f5f9;
      font-size: 0.9rem;
    }

    .compact-info {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.8rem;
    }

    .info-item {
      color: #22c55e;
      font-weight: 500;
    }

    /* Chi tiết lỗi */
    .error-details {
      margin-top: 1rem;
      padding: 1rem;
      background: rgba(255, 0, 51, 0.05);
      border-radius: 8px;
      border: 2px solid rgba(255, 0, 51, 0.2);
    }

    .error-message {
      color: #FF0033;
      font-weight: 500;
      margin: 0;
    }

    .recent-tickets {
      background: #1e293b;
      border-radius: 12px;
      padding: 1.5rem;
      border: 1px solid #475569;
    }

    .tickets-table {
      width: 100%;
      border-radius: 8px;
      overflow: hidden;
    }

    .table-header {
      display: grid;
      grid-template-columns: 100px 1.5fr 2fr 1.5fr 1fr;
      padding: 1rem;
      background: #334155;
      font-weight: bold;
      color: #f1f5f9;
      text-align: center;
      gap: 15px;
    }

    .table-row {
      display: grid;
      grid-template-columns: 100px 1.5fr 2fr 1.5fr 1fr;
      padding: 1rem;
      border-bottom: 1px solid #475569;
      align-items: center;
      gap: 15px;
    }

    .table-row:nth-child(odd) {
      background: #293548;
    }

    .table-row:last-child {
      border-bottom: none;
    }

    .column-stt {
      font-weight: bold;
      text-align: center;
      color: #ffffff;
      padding-left: 10px;
    }

    .column-customer {
      text-align: left;
      padding-left: 10px;
    }

    .column-movie {
      text-align: left;
    }

    .column-showtime {
      text-align: center;
      position: relative;
    }

    .column-showtime .date-display {
      cursor: pointer;
    }

    .column-showtime .time-display {
      position: absolute;
      top: -30px;
      left: 50%;
      transform: translateX(-50%);
      background: #334155;
      color: #fff;
      padding: 5px 10px;
      border-radius: 4px;
      box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
      font-size: 0.875rem;
      opacity: 0;
      visibility: hidden;
      transition: all 0.2s ease;
      white-space: nowrap;
      z-index: 10;
    }

    .column-showtime .time-display::after {
      content: '';
      position: absolute;
      top: 100%;
      left: 50%;
      margin-left: -5px;
      border-width: 5px;
      border-style: solid;
      border-color: #334155 transparent transparent transparent;
    }

    .column-showtime:hover .time-display {
      opacity: 1;
      visibility: visible;
      top: -35px;
    }

    .column-status {
      text-align: center;
    }

    .status-badge {
      display: inline-block;
      padding: 0.25rem 0.5rem;
      border-radius: 9999px;
      font-size: 0.75rem;
      font-weight: 600;
      text-align: center;
    }

    .status-badge.verified {
      background: rgba(34, 197, 94, 0.2);
      color: #22c55e;
      border: 2px solid #22c55e;
    }

    .status-badge.pending {
      background: rgba(234, 179, 8, 0.2);
      color: #eab308;
      border: 2px solid #eab308;
    }

    .status-badge.cancelled {
      background: rgba(255, 0, 51, 0.2);
      color: #FF0033;
      border: 2px solid #FF0033;
    }

    /* Enhanced Responsive Design */
    
    /* Extra small devices (320px - 475px) */
    @media (max-width: 475px) {
      .staff-dashboard {
        padding: 0.75rem;
        background-color: #141414;
      }

      .dashboard-header {
        margin-bottom: 1.5rem;
        text-align: center;
      }

      .dashboard-header h1 {
        font-size: 1.5rem !important;
        margin-bottom: 0.5rem !important;
      }

      .dashboard-header p {
        font-size: 0.875rem;
        padding: 0 0.5rem;
      }

      .verification-form-container {
        padding: 1rem;
        margin-bottom: 1.5rem;
      }

      .section-title {
        font-size: 1.1rem;
        margin-bottom: 1rem;
        text-align: center;
      }

      .mode-switch {
        flex-direction: column;
        gap: 0.5rem;
        padding: 0.75rem;
      }

      .mode-btn {
        padding: 0.75rem 1rem;
        font-size: 0.875rem;
        justify-content: center;
      }

      .mode-btn i {
        font-size: 1rem;
      }

      /* QR Scanner responsive */
      .qr-content-wrapper,
      .manual-content-wrapper {
        padding: 1.5rem 1rem;
        min-height: 250px;
      }

      .scanner-container {
        max-width: 280px;
        height: 200px;
      }

      .qr-frame {
        width: 150px;
        height: 150px;
        border-width: 3px;
      }

      .qr-instructions {
        font-size: 0.75rem;
        bottom: -30px;
      }

      /* Manual input responsive */
      .manual-content-wrapper h3 {
        font-size: 1rem;
        flex-direction: column;
        gap: 0.25rem;
        margin-bottom: 1rem;
      }

      .manual-ticket-input {
        padding: 0.875rem;
        font-size: 0.875rem;
      }

      .manual-verify-btn {
        padding: 0.875rem 1.5rem;
        font-size: 0.875rem;
        min-width: 140px;
      }

      /* Camera selection */
      .camera-selection h3 {
        font-size: 1rem;
        margin-bottom: 0.75rem;
      }

      .camera-btn {
        padding: 0.625rem 0.875rem;
        font-size: 0.875rem;
      }

      .start-qr-btn,
      .switch-mode-btn,
      .refresh-btn {
        padding: 0.75rem 1.25rem;
        font-size: 0.875rem;
        margin: 0.125rem;
      }

      .stop-qr-btn {
        padding: 0.625rem 1.25rem;
        font-size: 0.875rem;
      }

      /* Results */
      .qr-result-content {
        flex-direction: column;
        text-align: center;
        gap: 0.75rem;
      }

      .verify-qr-btn {
        padding: 0.75rem 1.5rem;
        font-size: 0.875rem;
        width: 100%;
        max-width: 200px;
      }

      .result-card {
        padding: 1rem;
        flex-direction: column;
        text-align: center;
        gap: 0.75rem;
      }

      .ticket-details-compact {
        margin: 0.5rem 0;
        padding: 0.625rem;
      }

      .compact-info {
        flex-direction: column;
        align-items: center;
        gap: 0.25rem;
      }

      /* Stats grid */
      .stats-grid {
        grid-template-columns: 1fr;
        gap: 1rem;
        margin-bottom: 1.5rem;
      }

      .stat-card {
        padding: 1rem;
        flex-direction: row;
        align-items: center;
      }

      .stat-icon {
        font-size: 1.5rem;
        width: 50px;
        height: 50px;
      }

      .stat-title {
        font-size: 0.8rem;
      }

      .stat-number {
        font-size: 1.25rem;
      }

      /* Table responsive */
      .table-header, .table-row {
        grid-template-columns: 60px 1fr 100px;
        gap: 8px;
        padding: 0.75rem 0.5rem;
        font-size: 0.875rem;
      }

      .column-movie,
      .column-showtime {
        display: none;
      }

      .column-stt {
        padding-left: 5px;
        font-size: 0.8rem;
      }

      .status-badge {
        font-size: 0.7rem;
        padding: 0.2rem 0.4rem;
      }

      /* Error messages */
      .error-message {
        padding: 0.75rem;
        margin-bottom: 0.75rem;
      }

      .error-content {
        flex-direction: column;
        text-align: center;
        gap: 0.75rem;
      }

      .retry-btn {
        font-size: 0.8rem;
        padding: 0.5rem 1rem;
      }
    }

    /* Small devices (476px - 767px) */
    @media (min-width: 476px) and (max-width: 767px) {
      .staff-dashboard {
        padding: 1rem;
      }

      .dashboard-header h1 {
        font-size: 1.75rem !important;
      }

      .verification-form-container {
        padding: 1.25rem;
      }

      .mode-switch {
        flex-direction: row;
        gap: 0.75rem;
      }

      .qr-content-wrapper,
      .manual-content-wrapper {
        padding: 1.75rem;
        min-height: 280px;
      }

      .scanner-container {
        max-width: 350px;
        height: 250px;
      }

      .qr-frame {
        width: 180px;
        height: 180px;
      }

      .stats-grid {
        grid-template-columns: repeat(2, 1fr);
        gap: 1.25rem;
      }

      .table-header, .table-row {
        grid-template-columns: 80px 1.2fr 1.2fr 120px;
        gap: 12px;
      }

      .column-movie {
        display: block;
      }

      .column-showtime {
        display: none;
      }
    }

    /* Medium devices (768px - 1023px) */
    @media (min-width: 768px) and (max-width: 1023px) {
      .staff-dashboard {
        padding: 1.5rem;
      }

      .stats-grid {
        grid-template-columns: repeat(2, 1fr);
        gap: 1.5rem;
      }

      .verification-form-container {
        padding: 1.5rem;
      }

      .qr-content-wrapper,
      .manual-content-wrapper {
        padding: 2rem;
      }

      .table-header, .table-row {
        grid-template-columns: 80px 1.2fr 1.5fr 1.2fr 120px;
        gap: 15px;
      }
    }

    /* Large devices (1024px and up) */
    @media (min-width: 1024px) {
      .stats-grid {
        grid-template-columns: repeat(2, 1fr);
        gap: 2rem;
      }

      .verification-form-container {
        max-width: 800px;
        margin: 0 auto;
      }

      .table-header, .table-row {
        grid-template-columns: 100px 1.5fr 2fr 1.5fr 1fr;
        gap: 15px;
      }
    }

    /* Accessibility improvements */
    @media (prefers-reduced-motion: reduce) {
      .spinner,
      .qr-frame::before,
      .mode-btn,
      .manual-verify-btn,
      .stop-qr-btn,
      .start-qr-btn,
      .switch-mode-btn,
      .refresh-btn {
        animation: none;
        transition: none;
      }
    }

    /* High contrast support */
    @media (prefers-contrast: high) {
      .mode-btn.active {
        background: #B71C1C;
        border: 2px solid #FF0033;
      }

      .manual-verify-btn {
        background: #B71C1C;
        border: 2px solid #FF0033;
      }

      .qr-frame {
        border-color: #FF0033;
        border-width: 5px;
      }

      .stop-qr-btn,
      .start-qr-btn,
      .switch-mode-btn,
      .refresh-btn {
        background: #B71C1C;
        border: 2px solid #FF0033;
      }
    }

    /* Touch device optimizations */
    @media (hover: none) and (pointer: coarse) {
      .mode-btn,
      .manual-verify-btn,
      .camera-btn,
      .start-qr-btn,
      .stop-qr-btn,
      .switch-mode-btn,
      .refresh-btn,
      .verify-qr-btn,
      .retry-btn,
      .clear-error-btn {
        min-height: 44px;
        padding: 0.75rem 1rem;
        touch-action: manipulation;
      }

      .manual-ticket-input {
        min-height: 44px;
        padding: 0.75rem 1rem;
      }
    }
    `]
})
export class StaffTicketCheckComponent implements OnInit, OnDestroy {
  @ViewChild('scanner') scanner: any;

  // ZXing Scanner configuration
  allowedFormats = [BarcodeFormat.QR_CODE];
  hasDevices = false;
  hasPermission = false;

  ticketCode: string = '';
  verificationResult: TicketVerificationResult | null = null;
  dashboardStats: StaffDashboardStats | null = null;
  pendingTickets: Ticket[] = [];
  verifiedTickets: Ticket[] = [];
  recentTickets: Ticket[] = [];

  // QR Scanner properties
  isQrMode = false;
  isQrActive = false;
  qrResult: string | null = null;
  qrScanError: string | null = null;
  availableDevices: MediaDeviceInfo[] = [];
  selectedDevice: MediaDeviceInfo | undefined = undefined;

  isLoading = false;
  isVerifying = false;
  error: string | null = null;

  private cdr = inject(ChangeDetectorRef);

  constructor(private staffService: StaffService) { }

  ngOnInit() {
    this.clearScannerState(); // Clear any cached state on init
    this.loadAvailableDevices();
    this.loadDashboardData();
  }

  ngOnDestroy() {
    this.stopQrScanner();
  }



  // Lấy danh sách camera từ browser
  async loadAvailableDevices() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      this.availableDevices = devices.filter(device => device.kind === 'videoinput');
      this.hasDevices = this.availableDevices.length > 0;

      if (this.availableDevices.length > 0) {
        this.selectedDevice = this.availableDevices[0];
      } else {
        this.selectedDevice = undefined;
      }

      this.cdr.detectChanges();
    } catch (error) {
      console.error('Error loading devices:', error);
      this.hasDevices = false;
    }
  }

  refreshDevices() {
    this.loadAvailableDevices();
  }

  selectDevice(device: MediaDeviceInfo) {
    this.selectedDevice = device;
    this.cdr.detectChanges();
  }

  switchToQrMode() {
    this.isQrMode = true;
    // Clear all states to prevent caching
    this.qrResult = null;
    this.verificationResult = null;
    this.qrScanError = null;
    this.ticketCode = '';
    this.cdr.detectChanges();
    console.log('Switched to QR mode, state cleared');
  }

  switchToManualMode() {
    this.isQrMode = false;
    this.stopQrScanner();
    // Clear all states to prevent caching
    this.qrResult = null;
    this.verificationResult = null;
    this.qrScanError = null;
    this.ticketCode = '';
    this.cdr.detectChanges();
    console.log('Switched to manual mode, state cleared');
  }


  startQrScanner() {
    if (!this.selectedDevice) {
      this.qrScanError = 'Vui lòng chọn camera trước khi bắt đầu quét';
      return;
    }

    // Clear all previous states to prevent caching
    this.clearScannerState();
    this.isQrActive = true;
    this.cdr.detectChanges();

    console.log('QR Scanner started, state cleared');

    // Force scanner restart if it exists
    if (this.scanner) {
      try {
        setTimeout(() => {
          if (this.scanner) {
            this.scanner.restart();
          }
        }, 100);
      } catch (error) {
        console.warn('Could not restart scanner:', error);
      }
    }
  }

  stopQrScanner() {
    this.isQrActive = false;
    this.cdr.detectChanges();
    console.log('QR Scanner stopped');
  }

  // Method to clear all scanner state
  private clearScannerState() {
    this.qrResult = null;
    this.qrScanError = null;
    this.verificationResult = null;
    this.isVerifying = false;
    console.log('Scanner state cleared');
  }

  simulateQrDetection() {
    // Mô phỏng quét QR thành công với định dạng FILMGO đúng
    const randomNumber = Math.floor(Math.random() * 999) + 1;
    const mockQrCode = `FILMGO#${randomNumber}`;
    console.log('Simulating QR detection with code:', mockQrCode);
    this.onQrCodeResult(mockQrCode);
  }

  onQrCodeResult(result: string) {
    console.log('QR Code detected:', result);

    // Clear any previous results to prevent caching
    this.qrResult = null;
    this.qrScanError = null;
    this.verificationResult = null;
    this.cdr.detectChanges();

    // Validate QR format before processing
    if (!this.isValidTicketQR(result)) {
      this.qrScanError = 'Mã QR này không phải là vé phim của rạp chúng tôi';
      this.qrResult = null;
      this.playErrorSound(); // Phát âm thanh lỗi
      this.cdr.detectChanges();

      // Continue scanning for valid QR
      setTimeout(() => {
        this.qrScanError = null;
        this.cdr.detectChanges();
      }, 3000);
      return;
    }

    // Ensure we're setting the exact result from the QR scan
    this.qrResult = result.trim();
    this.qrScanError = null;
    this.stopQrScanner(); // Dừng quét sau khi phát hiện QR hợp lệ
    this.cdr.detectChanges();

    console.log('Final QR result set:', this.qrResult);

    // Auto-verify after 1 second
    setTimeout(() => {
      this.verifyQrTicket();
    }, 1000);
  }

  onQrScanError(error: any) {
    console.error('QR Scan error:', error);
    this.qrScanError = 'Lỗi khi quét mã QR: ' + (error.message || 'Không xác định');
    this.cdr.detectChanges();
  }

  clearQrError() {
    this.qrScanError = null;
    this.cdr.detectChanges();
  }

  onCameraDevicesFound(hasDevices: boolean) {
    this.hasDevices = hasDevices;
    if (!hasDevices) {
      this.qrScanError = 'Không tìm thấy camera nào khả dụng.';
    }
    this.cdr.detectChanges();
  }

  onCameraPermissionResponse(hasPermission: boolean) {
    this.hasPermission = hasPermission;
    if (!hasPermission) {
      this.qrScanError = 'Không có quyền truy cập camera. Vui lòng cấp quyền và thử lại.';
    }
    this.cdr.detectChanges();
  }

  // Validate QR code format
  private isValidTicketQR(qrData: string): boolean {
    // Check if it's FILMGO format
    const filmgoPattern = /^FILMGO#\d+$/i;
    return filmgoPattern.test(qrData);
  }

  verifyQrTicket() {
    if (!this.qrResult || this.isVerifying) return;

    const currentQrCode = this.qrResult.trim();
    console.log('Verifying QR ticket with code:', currentQrCode);

    this.isVerifying = true;
    this.verificationResult = null;

    // Sử dụng API thật để verify vé
    this.staffService.verifyTicket(currentQrCode).pipe(
      catchError(error => {
        console.error('Error verifying ticket:', error);
        return of({
          isValid: false,
          message: 'Lỗi khi kiểm tra vé. Vui lòng thử lại.',
          error: error.message || 'Không thể kết nối đến server'
        });
      }),
      finalize(() => {
        this.isVerifying = false;
        this.cdr.detectChanges();
      })
    ).subscribe(response => {
      console.log('QR Verify API response:', response);

      // Kiểm tra response từ API
      const apiResponse = response as any;
      const isSuccess = apiResponse.error === false;

      this.verificationResult = {
        isValid: isSuccess,
        message: apiResponse.message || (isSuccess ? 'Vé hợp lệ!' : 'Vé không hợp lệ!'),
        ticket: apiResponse.ticket || undefined
      };

      if (isSuccess) {
        this.updateRecentTickets(); // Cập nhật danh sách vé
        this.playSuccessSound(); // Âm thanh thành công
      } else {
        this.playErrorSound(); // Âm thanh thất bại
      }

      // Reset QR result after verification
      setTimeout(() => {
        this.qrResult = null;
        this.cdr.detectChanges();
      }, 3000);

      this.cdr.detectChanges();
    });
  }

  // Audio System - Simple File-based
  private playSuccessSound() {
    try {
      const audio = new Audio('/assets/sounds/scanner-success.mp3');
      audio.volume = 0.3; // Volume 30%
      audio.play().catch(error => {
        console.warn('Không thể phát âm thanh thành công:', error);
      });
      console.log('✅ Phát âm báo thành công');
    } catch (error) {
      console.warn('Lỗi âm thanh thành công:', error);
    }
  }

  private playErrorSound() {
    try {
      const audio = new Audio('/assets/sounds/scanner-error.mp3');
      audio.volume = 0.4; // Volume 40% (to hơn để cảnh báo)
      audio.play().catch(error => {
        console.warn('Không thể phát âm thanh lỗi:', error);
      });
      console.log('❌ Phát âm báo lỗi');
    } catch (error) {
      console.warn('Lỗi âm thanh thất bại:', error);
    }
  }

  getCurrentTime(): string {
    return new Date().toLocaleString('vi-VN');
  }

  getStaffName(): string {
    // Get staff name from service or localStorage
    return 'Nhân viên soát vé';
  }

  getCurrentTicketCode(): string {
    // Return current QR result or manual input
    return this.qrResult || this.ticketCode || '';
  }

  loadDashboardData() {
    this.isLoading = true;
    this.error = null;

    // Lấy thống kê - Không hiển thị lỗi từ API
    this.staffService.getDashboardStats().pipe(
      catchError(error => {
        // Chỉ ghi log lỗi nhưng không hiển thị lỗi cho người dùng
        console.error('Error loading dashboard stats:', error);
        return of({
          pendingTicketsCount: 0,
          verifiedTicketsCount: 0,
          onlineStaffCount: 1,
          todayRevenue: 0
        });
      })
    ).subscribe(stats => {
      if (stats) {
        this.dashboardStats = stats;
      }
    });

    // Lấy danh sách vé chờ soát
    this.staffService.getPendingTickets().pipe(
      catchError(error => {
        console.error('Error loading pending tickets:', error);
        return of([]);
      })
    ).subscribe(tickets => {
      this.pendingTickets = tickets;
    });

    // Lấy danh sách vé đã soát
    this.staffService.getVerifiedTickets().pipe(
      catchError(error => {
        console.error('Error loading verified tickets:', error);
        return of([]);
      })
    ).subscribe(tickets => {
      this.verifiedTickets = tickets;
    });

    // Lấy danh sách vé gần đây
    this.updateRecentTickets();

    // Kết thúc loading
    setTimeout(() => {
      this.isLoading = false;
    }, 500);
  }

  updateRecentTickets() {
    this.staffService.getAllTickets().pipe(
      catchError(error => {
        console.error('Error loading tickets from get-tickets API:', error);
        // Return empty data on error
        return of({
          tickets: [],
          pending: 0,
          checked: 0
        });
      })
    ).subscribe(response => {
      this.recentTickets = response.tickets;

      // Update dashboard stats with real data
      if (this.dashboardStats) {
        this.dashboardStats.pendingTicketsCount = response.pending;
        this.dashboardStats.verifiedTicketsCount = response.checked;
      } else {
        this.dashboardStats = {
          pendingTicketsCount: response.pending,
          verifiedTicketsCount: response.checked,
          onlineStaffCount: 1,
          todayRevenue: 0
        };
      }
    });
  }

  verifyTicket() {
    if (!this.ticketCode.trim() || this.isVerifying) return;

    // Validate format trước khi verify
    if (!this.isValidTicketQR(this.ticketCode.trim())) {
      this.verificationResult = {
        isValid: false,
        message: 'Mã vé không đúng định dạng FILMGO#123. Vui lòng kiểm tra lại.'
      };
      this.playErrorSound();
      return;
    }

    this.isVerifying = true;
    this.verificationResult = null;

    // Sử dụng API thật để verify vé
    this.staffService.verifyTicket(this.ticketCode.trim()).pipe(
      catchError(error => {
        console.error('Error verifying ticket:', error);
        return of({
          isValid: false,
          message: 'Lỗi khi kiểm tra vé. Vui lòng thử lại.',
          error: error.message || 'Không thể kết nối đến server'
        });
      }),
      finalize(() => {
        this.isVerifying = false;
        this.cdr.detectChanges();
      })
    ).subscribe(response => {
      console.log('Manual Verify API response:', response);

      // Kiểm tra response từ API
      const apiResponse = response as any;
      const isSuccess = apiResponse.error === false;

      this.verificationResult = {
        isValid: isSuccess,
        message: apiResponse.message || (isSuccess ? 'Vé hợp lệ!' : 'Vé không hợp lệ!'),
        ticket: apiResponse.ticket || undefined
      };

      if (isSuccess) {
        this.ticketCode = '';
        this.updateRecentTickets(); // Cập nhật danh sách vé
        this.playSuccessSound();
      } else {
        this.playErrorSound();
      }

      this.cdr.detectChanges();
    });
  }

  getStatusText(status: string): string {
    switch (status) {
      case 'verified': return 'Đã soát';
      case 'pending': return 'Chờ soát';
      case 'cancelled': return 'Đã hủy';
      default: return status;
    }
  }

  // Thêm phương thức mới để xử lý showtime
  getShowtimeDate(showtime: string): string {
    if (!showtime) return '';
    // Giả sử định dạng là "HH:MM:SS DD/MM/YYYY"
    const parts = showtime.split(' ');
    if (parts.length >= 2) {
      return parts[1]; // Trả về phần ngày
    }
    return showtime;
  }

  getShowtimeTime(showtime: string): string {
    if (!showtime) return '';
    // Giả sử định dạng là "HH:MM:SS DD/MM/YYYY"
    const parts = showtime.split(' ');
    if (parts.length >= 1) {
      return parts[0]; // Trả về phần giờ
    }
    return '';
  }
}
