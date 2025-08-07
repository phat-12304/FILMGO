import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription, timer } from 'rxjs';

@Component({
  selector: 'app-seat-timer',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="countdown-timer">
      <div class="text-white text-sm">Thời gian giữ vé:</div>
      <div class="text-white text-xl font-bold text-center">
        {{ formattedTime }}
      </div>
    </div>
  `,
  styles: [`
    .countdown-timer {
      border: 2px solid #ff0033;
      padding: 0.5rem 1rem;
      border-radius: 0.25rem;
    }
  `]
})
export class SeatTimerComponent implements OnInit, OnDestroy {
  @Input() countdownSeconds: number = 120;
  @Input() isActive: boolean = false;

  private timerSubscription?: Subscription;
  formattedTime: string = '05:00';

  ngOnInit() {
    if (this.isActive && this.countdownSeconds > 0) {
      this.startTimer();
    }
  }

  ngOnDestroy() {
    if (this.timerSubscription) {
      this.timerSubscription.unsubscribe();
    }
  }

  private startTimer() {
    this.timerSubscription = timer(0, 1000).subscribe(() => {
      if (this.countdownSeconds > 0) {
        this.countdownSeconds--;
        this.updateFormattedTime();
      } else {
        this.timerSubscription?.unsubscribe();
      }
    });
  }

  private updateFormattedTime() {
    const minutes = Math.floor(this.countdownSeconds / 60);
    const seconds = this.countdownSeconds % 60;
    this.formattedTime = `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
}
