import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SpinnerComponent } from './spinner.component';

@Component({
  selector: 'app-admin-loading-screen',
  standalone: true,
  imports: [CommonModule, SpinnerComponent],
  template: `
    <ng-container *ngIf="show">
      <div class="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#141414] bg-opacity-90">
        <app-spinner type="bar"></app-spinner>
        <div class="mt-8 flex flex-col items-center">
          <img src="/assets/img/lgo-ngang-chữ.png" alt="FilmGo logo" class="mt-8 w-48 max-w-xs object-contain" style="filter: drop-shadow(0 2px 12px #FF0033);" />
        </div>
      </div>
    </ng-container>
  `
})
export class AdminLoadingScreenComponent {
  @Input() show: boolean = true;
}
