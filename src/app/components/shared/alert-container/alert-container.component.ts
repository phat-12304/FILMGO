import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AlertMessageComponent } from '../alert-message/alert-message.component';
import { AlertService } from '../../../services/alert.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-alert-container',
  templateUrl: './alert-container.component.html',
  styleUrls: ['./alert-container.component.css'],
  standalone: true,
  imports: [CommonModule, AlertMessageComponent]
})
export class AlertContainerComponent implements OnInit, OnDestroy {
  alerts: {
    type: 'success' | 'error';
    title: string;
    message: string;
    id: number;
  }[] = [];

  private nextId = 0;
  private subscription: Subscription;

  constructor(private alertService: AlertService) {
    this.subscription = this.alertService.alert$.subscribe(config => {
      this.showAlert(config.type, config.title, config.message, config.duration);
    });
  }

  ngOnInit() {}

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  private showAlert(type: 'success' | 'error', title: string, message: string, duration: number = 3000) {
    const id = this.nextId++;
    this.alerts.push({ type, title, message, id });

    if (duration > 0) {
      setTimeout(() => {
        this.removeAlert(id);
      }, duration);
    }
  }

  removeAlert(id: number) {
    this.alerts = this.alerts.filter(alert => alert.id !== id);
  }
}
