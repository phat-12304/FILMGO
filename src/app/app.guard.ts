import { Injectable } from "@angular/core";
import {
  ActivatedRouteSnapshot,
  CanActivate,
  CanDeactivate,
  Router
} from "@angular/router";
import { Observable } from "rxjs";


// ===================== ROLE GUARD =====================
@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    // Chỉ chạy trên browser
    if (typeof window === 'undefined') {
      return true;
    }

    const userStr = localStorage.getItem('user');
    const requiredRoles = route.data['roles'] as string[] || [];

    // Nếu không có required roles, cho phép truy cập
    if (requiredRoles.length === 0) return true;

    // Nếu không có user data trong localStorage, redirect đến login
    if (!userStr) {
      this.router.navigate(['/login']);
      return false;
    }

    try {
      const user = JSON.parse(userStr);

      // Kiểm tra user có role không
      if (!user || !user.role) {
        this.router.navigate(['/login']);
        return false;
      }

      // Kiểm tra user có role phù hợp không
      const hasRole = requiredRoles.includes(user.role);
      if (hasRole) return true;

      // Nếu user không có quyền, redirect về trang phù hợp
      if (user.role === 'user') {
        this.router.navigate(['/']);
      } else {
        this.router.navigate(['/login']);
      }
      return false;

    } catch (error) {
      // Nếu không parse được user data, xóa localStorage và redirect
      console.error('Error parsing user data:', error);
      localStorage.clear();
      this.router.navigate(['/login']);
      return false;
    }
  }
}


// ===================== UNSAVED CHANGES GUARD =====================
export interface CanComponentDeactivate {
  canDeactivate: () => Observable<boolean> | Promise<boolean> | boolean;
}

@Injectable({ providedIn: 'root' })
export class UnsavedChangesGuard implements CanDeactivate<CanComponentDeactivate> {
  canDeactivate(component: CanComponentDeactivate): Observable<boolean> | Promise<boolean> | boolean {
    return component.canDeactivate ? component.canDeactivate() : true;
  }
}
