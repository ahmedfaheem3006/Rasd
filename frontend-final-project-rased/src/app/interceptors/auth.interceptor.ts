import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { catchError, throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = localStorage.getItem('rasd_jwt_token');

  const publicUrls = ['/api/auth/login', '/api/auth/forgot-password', '/api/auth/verify-otp', '/api/auth/reset-password'];
  const isPublic = publicUrls.some(url => req.url.toLowerCase().includes(url.toLowerCase()));

  let authReq = req;
  if (token && !isPublic) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        // Automatically logout and redirect to login if token is expired or unauthorized
        authService.logout();
      }
      return throwError(() => error);
    })
  );
};
