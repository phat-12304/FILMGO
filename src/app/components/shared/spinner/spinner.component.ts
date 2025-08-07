import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-spinner',
  standalone: true,
  imports: [CommonModule],
  template: `
    <ng-container *ngIf="type === 'spinner'; else barLoading">
      <div class="flex flex-col items-center justify-center" [ngStyle]="{'height': height}">
        <div class="custom-spinner">
          <div class="relative" [ngStyle]="{'width': size, 'height': size}">
            <!-- Spinner chính -->
            <div class="rounded-full border-4 border-solid border-t-transparent animate-spin"
                 [ngStyle]="{
                   'width': size,
                   'height': size,
                   'border-color': color + ' transparent transparent transparent'
                 }"></div>

            <!-- Vòng tròn mờ bên ngoài -->
            <div class="absolute top-0 left-0 rounded-full border-4 border-solid opacity-30"
                 [ngStyle]="{
                   'width': size,
                   'height': size,
                   'border-color': color
                 }"></div>
          </div>
          <div *ngIf="text" class="mt-4 text-center" [ngStyle]="{'color': textColor || color}">{{text}}</div>
        </div>
      </div>
    </ng-container>
    <ng-template #barLoading>
      <div class="rl-loading-container">
        <div class="rl-loading-thumb rl-loading-thumb-1"></div>
        <div class="rl-loading-thumb rl-loading-thumb-2"></div>
        <div class="rl-loading-thumb rl-loading-thumb-3"></div>
      </div>
    </ng-template>
  `,
  styles: [`
    .custom-spinner {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
    .animate-spin {
      animation: spin 0.8s linear infinite;
    }
    /* Bar loading style */
    .rl-loading-container {
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 10px;
    }
    .rl-loading-thumb {
      width: 10px;
      height: 40px;
      background-color: #FF0033;
      margin: 4px;
      box-shadow: 0 0 12px 3px #FF0033;
      animation: rl-loading 1.5s ease-in-out infinite;
    }
    .rl-loading-thumb-1 {
      animation-delay: 0s;
    }
    .rl-loading-thumb-2 {
      animation-delay: 0.5s;
    }
    .rl-loading-thumb-3 {
      animation-delay: 1s;
    }
    @keyframes rl-loading {
      0% {}
      20% {
        background: white;
        transform: scale(1.5);
      }
      40% {
        background: #FF0033;
        transform: scale(1);
      }
    }
  `]
})
export class SpinnerComponent {
  @Input() size: string = '2rem';
  @Input() text: string = '';
  @Input() height: string = 'auto';
  @Input() color: string = '#FF0033';
  @Input() textColor: string = '';
  @Input() type: 'spinner' | 'bar' = 'spinner'; // Thêm input chọn kiểu loading
}
