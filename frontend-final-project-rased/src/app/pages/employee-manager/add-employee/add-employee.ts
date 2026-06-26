import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { I18nService } from '../../../services/i18n.service';
import { EmployeeService } from '../../../services/employee.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-add-employee',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './add-employee.html',
  styleUrl: './add-employee.css'
})
export class AddEmployee {
  i18n = inject(I18nService);
  private employeeService = inject(EmployeeService);
  private toastService = inject(ToastService);
  private fb = inject(FormBuilder);

  step = signal(1);
  isSubmitting = signal(false);
  isSubmitted = signal(false);

  employeeForm: FormGroup = this.fb.group({
    fullName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', Validators.required],
    jobTitle: ['', Validators.required],
    department: ['', Validators.required],
    baseSalary: [null, [Validators.required, Validators.min(0)]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', Validators.required]
  });

  get canProceedToStep2(): boolean {
    const { fullName, email, phone } = this.employeeForm.value;
    return !!fullName && !!email && !!phone;
  }

  get canSubmit(): boolean {
    const { jobTitle, department, baseSalary, password, confirmPassword } = this.employeeForm.value;
    return !!jobTitle && !!department && baseSalary !== null && baseSalary > 0
      && !!password && password.length >= 6 && password === confirmPassword;
  }

  nextStep() {
    if (this.step() === 1 && !this.canProceedToStep2) {
      this.toastService.warning(
        this.i18n.currentLang() === 'ar' ? 'يرجى ملء جميع الحقول المطلوبة في هذه الخطوة.' : 'Please fill all required fields in this step.'
      );
      return;
    }
    this.step.update(s => s + 1);
  }

  prevStep() {
    this.step.update(s => s - 1);
  }

  onSubmit() {
    if (!this.canSubmit) return;

    this.isSubmitting.set(true);
    const fv = this.employeeForm.value;

    this.employeeService.submitEmployeeRequest({
      fullName: fv.fullName,
      email: fv.email,
      department: fv.department,
      jobTitle: fv.jobTitle,
      baseSalary: fv.baseSalary,
      password: fv.password
    }).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        if (res?.success) {
          this.isSubmitted.set(true);
          this.toastService.success(
            this.i18n.currentLang() === 'ar'
              ? `تم إرسال طلب إضافة "${fv.fullName}" إلى المالك للموافقة.`
              : `Request to add "${fv.fullName}" has been sent to the owner for approval.`,
            this.i18n.currentLang() === 'ar' ? 'بانتظار الموافقة' : 'Pending Approval'
          );
        } else {
          this.toastService.error(
            res?.message || (
              this.i18n.currentLang() === 'ar'
                ? 'فشل إرسال الطلب. يرجى المحاولة مرة أخرى.'
                : 'Failed to send request. Please try again.'
            )
          );
        }
      },
      error: (err) => {
        this.isSubmitting.set(false);
        const msg = err.error?.message || (
          this.i18n.currentLang() === 'ar'
            ? 'فشل إرسال الطلب. يرجى المحاولة مرة أخرى.'
            : 'Failed to send request. Please try again.'
        );
        this.toastService.error(msg);
      }
    });
  }

  resetForm() {
    this.employeeForm.reset();
    this.step.set(1);
    this.isSubmitted.set(false);
  }
}
