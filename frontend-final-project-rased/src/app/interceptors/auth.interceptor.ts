import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('rasd_jwt_token');

  const publicUrls = ['/api/auth/login', '/api/auth/forgot-password', '/api/auth/verify-otp', '/api/auth/reset-password'];
  const isPublic = publicUrls.some(url => req.url.toLowerCase().includes(url.toLowerCase()));

  if (token && !isPublic) {
    const authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
    return next(authReq);
  }

  return next(req);
};
