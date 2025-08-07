import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from '../admin/header/header.component';

@Component({
  selector: 'app-admin-layout',
  template: `
    <app-header>
      <router-outlet></router-outlet>
    </app-header>
  `,
  standalone: true,
  imports: [RouterOutlet, HeaderComponent]
})
export class AdminLayoutComponent {}
