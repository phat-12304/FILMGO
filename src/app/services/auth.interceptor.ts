import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // Clone the request to add the withCredentials property.
  const clonedReq = req.clone({
    withCredentials: true,
  });

  // Pass the cloned request instead of the original request to the next handle
  return next(clonedReq);
};
