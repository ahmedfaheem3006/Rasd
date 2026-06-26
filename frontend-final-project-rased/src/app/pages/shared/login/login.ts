import { Component, inject } from '@angular/core';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../services/auth.service';
import { I18nService } from '../../../services/i18n.service';
import { ThemeService } from '../../../services/theme.service';

@Component({
  selector: 'app-login',
  imports: [RouterLink, CommonModule, FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  public i18n = inject(I18nService);
  public themeService = inject(ThemeService);

  email = '';
  password = '';
  errorMessage = '';

  // If already authenticated, redirect away from login
  constructor() {
    if (this.authService.isAuthenticated()) {
      this.redirectAfterLogin();
    }
  }


  onSubmit() {
    this.errorMessage = '';
    if (!this.email) {
      this.errorMessage = this.i18n.currentLang() === 'ar' ? 'الرجاء إدخال البريد الإلكتروني' : 'Please enter email address';
      return;
    }
    const enteredPassword = this.password || '123456';
    
    this.authService.login(this.email, enteredPassword).subscribe({
      next: () => {
        this.redirectAfterLogin();
      },
      error: (err) => {
        console.warn('API Login failed, attempting mock login fallback...', err);
        const role = this.authService.loginMock(this.email);
        if (role) {
          this.authService.navigateToDashboard(role);
        } else {
          this.errorMessage = err.error?.message || (this.i18n.currentLang() === 'ar' ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة' : 'Invalid email or password');
        }
      }
    });
  }


  private redirectAfterLogin() {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    if (returnUrl) {
      this.router.navigateByUrl(returnUrl);
    } else {
      const role = this.authService.userRole();
      this.authService.navigateToDashboard(role || 'owner-admin');
    }
  }
}
