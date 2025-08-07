import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SpinnerComponent } from './spinner.component';

@Component({
  selector: 'app-loading-screen',
  standalone: true,
  imports: [CommonModule, SpinnerComponent],
  template: `
    <div class="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black bg-opacity-90">
      <app-spinner type="bar"></app-spinner>
      <img src="/assets/img/lgo-ngang-chữ.png" alt="FilmGo logo" class="mt-8 w-48 max-w-xs object-contain" style="filter: drop-shadow(0 2px 12px #FF0033);" />
    </div>
  `
})
export class LoadingScreenComponent {
  @Input() show: boolean = true;
}
