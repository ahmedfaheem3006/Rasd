import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { I18nService } from '../../../services/i18n.service';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-emp-manager-settings',
  imports: [CommonModule, FormsModule],
  templateUrl: './settings.html',
  styleUrl: './settings.css'
})
export class EmployeeManagerSettings {
  i18n = inject(I18nService);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);

  activeTab = signal<'profile' | 'security'>('profile');

  currentUser = computed(() => this.authService.currentUser());

  // Profile info (read from currentUser)
  profileName = computed(() => this.currentUser()?.name || '');
  profileEmail = computed(() => this.currentUser()?.email || '');
  profileRole = computed(() => this.currentUser()?.roleLabel || '');
  profileAvatar = computed(() => this.currentUser()?.avatarInitials || '');

  // Security Form
  currentPassword = '';
  newPassword = '';
  confirmPassword = '';

  isChangingPassword = signal(false);

  get passwordsMatch(): boolean {
    return this.newPassword === this.confirmPassword;
  }

  get isPasswordFormValid(): boolean {
    return !!this.currentPassword && !!this.newPassword && this.newPassword.length >= 6 && this.passwordsMatch;
  }

  setTab(tab: 'profile' | 'security') {
    this.activeTab.set(tab);
  }

  onChangePassword() {
    if (!this.isPasswordFormValid) return;

    this.isChangingPassword.set(true);

    this.authService.changePassword(this.currentPassword, this.newPassword).subscribe({
      next: (res) => {
        this.isChangingPassword.set(false);
        if (res?.success) {
          this.toastService.success(
            this.i18n.currentLang() === 'ar'
              ? 'تم تغيير كلمة المرور الخاصة بك بنجاح.'
              : 'Your password has been changed successfully.',
            this.i18n.currentLang() === 'ar' ? 'تحديث كلمة المرور' : 'Password Updated'
          );
          this.currentPassword = '';
          this.newPassword = '';
          this.confirmPassword = '';
        } else {
          this.toastService.error(
            res?.message || (
              this.i18n.currentLang() === 'ar'
                ? 'فشل تغيير كلمة المرور. تأكد من صحة البيانات.'
                : 'Failed to change password. Please check your input.'
            )
          );
        }
      },
      error: (err) => {
        this.isChangingPassword.set(false);
        const msg = err.error?.message || (
          this.i18n.currentLang() === 'ar'
            ? 'فشل تغيير كلمة المرور. تأكد من صحة البيانات.'
            : 'Failed to change password. Please check your input.'
        );
        this.toastService.error(msg);
      }
    });
  }
}
