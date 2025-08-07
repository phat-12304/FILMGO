import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BehaviorSubject, Observable } from 'rxjs';

export type Theme = 'light' | 'dark';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly THEME_STORAGE_KEY = 'admin-theme';
  private currentThemeSubject = new BehaviorSubject<Theme>('dark');
  
  public currentTheme$ = this.currentThemeSubject.asObservable();

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {
    this.initializeTheme();
  }

  private initializeTheme(): void {
    if (isPlatformBrowser(this.platformId)) {
      const savedTheme = localStorage.getItem(this.THEME_STORAGE_KEY) as Theme;
      const initialTheme = savedTheme || 'dark';
      this.setTheme(initialTheme);
    } else {
      // Server-side rendering: use default theme
      this.currentThemeSubject.next('dark');
    }
  }

  public setTheme(theme: Theme): void {
    this.currentThemeSubject.next(theme);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem(this.THEME_STORAGE_KEY, theme);
    }
    this.applyThemeToDocument(theme);
  }

  public toggleTheme(): void {
    const currentTheme = this.currentThemeSubject.value;
    const newTheme: Theme = currentTheme === 'dark' ? 'light' : 'dark';
    this.setTheme(newTheme);
  }

  public getCurrentTheme(): Theme {
    return this.currentThemeSubject.value;
  }

  public isDarkMode(): boolean {
    return this.currentThemeSubject.value === 'dark';
  }

  private applyThemeToDocument(theme: Theme): void {
    if (!isPlatformBrowser(this.platformId)) {
      return; // Skip DOM manipulation on server
    }
    
    const root = document.documentElement;
    
    // Remove existing theme classes
    root.classList.remove('light-theme', 'dark-theme');
    
    // Add new theme class
    root.classList.add(`${theme}-theme`);
    
    // Set CSS custom properties
    if (theme === 'dark') {
      root.style.setProperty('--bg-primary', '#141414');
      root.style.setProperty('--bg-secondary', '#20212B');
      root.style.setProperty('--bg-tertiary', '#24263A');
      root.style.setProperty('--bg-card', '#20212B');
      root.style.setProperty('--text-primary', '#ffffff');
      root.style.setProperty('--text-secondary', '#9CA3AF');
      root.style.setProperty('--text-muted', '#6B7280');
      root.style.setProperty('--border-color', '#374151');
      root.style.setProperty('--border-input', '#4B5563');
      root.style.setProperty('--accent-color', '#FF0033');
      root.style.setProperty('--accent-hover', '#CC0029');
      root.style.setProperty('--success-color', '#10B981');
      root.style.setProperty('--error-color', '#EF4444');
      root.style.setProperty('--warning-color', '#F59E0B');
    } else {
      root.style.setProperty('--bg-primary', '#ffffff');
      root.style.setProperty('--bg-secondary', '#f8f9fa');
      root.style.setProperty('--bg-tertiary', '#e9ecef');
      root.style.setProperty('--bg-card', '#ffffff');
      root.style.setProperty('--text-primary', '#000000');
      root.style.setProperty('--text-secondary', '#6c757d');
      root.style.setProperty('--text-muted', '#9ca3af');
      root.style.setProperty('--border-color', '#dee2e6');
      root.style.setProperty('--border-input', '#ced4da');
      root.style.setProperty('--accent-color', '#FF0033');
      root.style.setProperty('--accent-hover', '#CC0029');
      root.style.setProperty('--success-color', '#10B981');
      root.style.setProperty('--error-color', '#EF4444');
      root.style.setProperty('--warning-color', '#F59E0B');
    }
  }
}