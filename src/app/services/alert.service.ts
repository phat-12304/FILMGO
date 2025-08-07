import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export interface AlertConfig {
  type: 'success' | 'error';
  title: string;
  message: string;
  duration?: number;
}

@Injectable({
  providedIn: 'root'
})
export class AlertService {
  private alertSubject = new Subject<AlertConfig>();
  alert$ = this.alertSubject.asObservable();

  constructor() { }

  showSuccess(title: string, message: string, duration: number = 3000) {
    this.alertSubject.next({
      type: 'success',
      title,
      message,
      duration
    });
  }

  showError(title: string, message: string, duration: number = 3000) {
    this.alertSubject.next({
      type: 'error',
      title,
      message,
      duration
    });
  }
}
