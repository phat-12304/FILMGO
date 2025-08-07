import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ThemeService, Theme } from '../../../services/theme.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.css']
})
export class SettingsComponent implements OnInit, OnDestroy {

  // Theme Settings
  isDarkMode: boolean = true;
  selectedLanguage: string = 'vi';
  
  // Notification Settings
  emailNotifications: boolean = true;
  pushNotifications: boolean = true;
  smsNotifications: boolean = false;
  
  // Toast notifications
  successMessage: string | null = null;
  errorMessage: string | null = null;

  // Subscriptions
  private themeSubscription: Subscription = new Subscription();

  constructor(private themeService: ThemeService) { }

  ngOnInit() {
    this.loadSettings();
    this.initializeTheme();
  }

  ngOnDestroy() {
    this.themeSubscription.unsubscribe();
  }

  initializeTheme() {
    // Subscribe to theme changes
    this.themeSubscription = this.themeService.currentTheme$.subscribe((theme: Theme) => {
      this.isDarkMode = theme === 'dark';
    });
  }

  loadSettings() {
    // Load settings from localStorage or service
    const savedSettings = localStorage.getItem('adminSettings');
    if (savedSettings) {
      const settings = JSON.parse(savedSettings);
      this.selectedLanguage = settings.selectedLanguage || 'vi';
      this.emailNotifications = settings.emailNotifications ?? true;
      this.pushNotifications = settings.pushNotifications ?? true;
      this.smsNotifications = settings.smsNotifications ?? false;
      
      // Theme is handled by ThemeService, but sync with saved preference
      if (settings.isDarkMode !== undefined) {
        const theme: Theme = settings.isDarkMode ? 'dark' : 'light';
        this.themeService.setTheme(theme);
      }
    }
  }

  saveSettings() {
    const settings = {
      isDarkMode: this.isDarkMode,
      selectedLanguage: this.selectedLanguage,
      emailNotifications: this.emailNotifications,
      pushNotifications: this.pushNotifications,
      smsNotifications: this.smsNotifications
    };

    localStorage.setItem('adminSettings', JSON.stringify(settings));
    this.showSuccessMessage('Cài đặt đã được lưu thành công!');
  }

  resetSettings() {
    if (confirm('Bạn có chắc muốn reset tất cả cài đặt về mặc định?')) {
      localStorage.removeItem('adminSettings');
      this.ngOnInit();
      this.showSuccessMessage('Đã reset cài đặt về mặc định!');
    }
  }

  toggleDarkMode() {
    this.themeService.toggleTheme();
    this.saveSettings();
    
    const themeName = this.isDarkMode ? 'tối' : 'sáng';
    this.showSuccessMessage(`Đã chuyển sang chế độ ${themeName}!`);
  }

  exportSettings() {
    const settings = localStorage.getItem('adminSettings');
    if (settings) {
      const blob = new Blob([settings], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'admin-settings.json';
      a.click();
      URL.revokeObjectURL(url);
      this.showSuccessMessage('Đã xuất cài đặt thành công!');
    }
  }

  importSettings(event: any) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const settings = JSON.parse(e.target?.result as string);
          localStorage.setItem('adminSettings', JSON.stringify(settings));
          this.loadSettings();
          this.showSuccessMessage('Đã import cài đặt thành công!');
        } catch (error) {
          this.showErrorMessage('File không hợp lệ!');
        }
      };
      reader.readAsText(file);
    }
  }

  showSuccessMessage(message: string) {
    this.successMessage = message;
    setTimeout(() => {
      this.successMessage = null;
    }, 3000);
  }

  showErrorMessage(message: string) {
    this.errorMessage = message;
    setTimeout(() => {
      this.errorMessage = null;
    }, 3000);
  }
}
