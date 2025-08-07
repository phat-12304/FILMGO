import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class GoogleScriptLoaderService {
  private scriptLoaded = false;
  private scriptLoadingPromise: Promise<void> | null = null;

  loadScript(): Promise<void> {
    // Kiểm tra xem có đang chạy trên browser không
    if (typeof window === 'undefined') {
      return Promise.resolve();
    }

    if (this.scriptLoaded) {
      return Promise.resolve();
    }
    if (this.scriptLoadingPromise) {
      return this.scriptLoadingPromise;
    }
    this.scriptLoadingPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => {
        this.scriptLoaded = true;
        resolve();
      };
      script.onerror = reject;
      document.body.appendChild(script);
    });
    return this.scriptLoadingPromise;
  }
}
