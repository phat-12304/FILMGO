import { Routes } from '@angular/router';
import { UserLayoutComponent } from './components/layouts/user-layout.component';
import { AdminLayoutComponent } from './components/layouts/admin-layout.component';

export const routes: Routes = [
  {
    path: '',
    component: UserLayoutComponent,
    children: [
      { path: '', loadComponent: () => import('./components/home/home.component').then(m => m.HomeComponent) },
      { path: 'login', loadComponent: () => import('./components/login/login.component').then(m => m.LoginComponent) },
      // Thêm các routes khác cho user interface
    ]
  },
  {
    path: 'admin',
    component: AdminLayoutComponent,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', loadComponent: () => import('./components/admin/Dashboard/Dashboard.component').then(m => m.DashboardComponent) },
      { path: 'categoryfood-list', loadComponent: () => import('./components/admin/CategoryFood-list/CategoryFood-list.component').then(m => m.CategoryFoodListComponent) },
      // Thêm các routes khác cho admin interface
    ]
  }
];
