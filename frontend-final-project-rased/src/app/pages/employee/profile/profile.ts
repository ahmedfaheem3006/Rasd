import { Component, OnInit, ChangeDetectorRef, ViewEncapsulation } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, AbstractControl, ValidationErrors } from '@angular/forms';
import { ProfileService } from '../../../services/profile.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
  encapsulation: ViewEncapsulation.None
})
export class Profile implements OnInit {
  profileData: any = null;
  passwordForm!: FormGroup;
  starArray: number[] = [1, 2, 3, 4, 5];
  calculatedRating: number = 0;
  successMessage: string = '';
  errorMessage: string = '';

  constructor(
    private profileService: ProfileService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.initPasswordForm();
    this.fetchProfile();
  }

  fetchProfile() {
    this.profileService.getProfile().subscribe({
      next: (res: any) => {
        if (res) {
          this.profileData = res;
          this.calculateEmployeeRating();
          this.cdr.detectChanges();
        }
      }
    });
  }

  calculateEmployeeRating() {
    if (this.profileData && this.profileData.totalTasks > 0) {
      const ratio = this.profileData.completedTasks / this.profileData.totalTasks;
      this.calculatedRating = Math.round(ratio * 5);
    }
  }

  initPasswordForm() {
    this.passwordForm = this.fb.group({
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });
  }

  passwordMatchValidator(g: AbstractControl): ValidationErrors | null {
    const newPw = g.get('newPassword')?.value;
    const confirmPw = g.get('confirmPassword')?.value;
    return newPw === confirmPw ? null : { mismatch: true };
  }

  onSubmitPassword() {
    this.successMessage = '';
    this.errorMessage = '';
    this.cdr.detectChanges();

    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.profileService.changePassword(this.passwordForm.value).subscribe({
      next: () => {
        this.successMessage = 'تم تحديث كلمة المرور بنجاح.';
        this.errorMessage = '';
        this.passwordForm.reset();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorMessage = (err.error?.message as string) || 'كلمة المرور الحالية غير صحيحة، يرجى المحاولة مرة أخرى.';
        this.successMessage = '';
        this.cdr.detectChanges();
      }
    });
  }
}
