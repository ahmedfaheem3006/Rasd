import { Component, signal, computed, inject, OnInit, AfterViewInit, OnDestroy, HostBinding, HostListener, ViewChild, ElementRef, effect, Renderer2 } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';
import { ThemeService } from '../../../services/theme.service';
import { I18nService } from '../../../services/i18n.service';

interface PremiumStatCard {
  label: string;
  value: number;
  displayValue: number;
  color: string;
  icon: string;
  trendLabel: string;
  trendUp: boolean;
}

interface RoleCard {
  id: number;
  name: string;
  label: string;
  icon: string;
  description: string;
}

@Component({
  selector: 'app-user-management',
  imports: [CommonModule, FormsModule],
  templateUrl: './user-management.html',
  styleUrl: './user-management.css'
})
export class UserManagement implements OnInit, AfterViewInit, OnDestroy {
  public i18n = inject(I18nService);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);
  private themeService = inject(ThemeService);
  private renderer = inject(Renderer2);

  premiumStats = signal<PremiumStatCard[]>([]);
  loadingStats = signal(true);
  animFrameId: number | null = null;

  @ViewChild('premiumModal') premiumModalRef!: ElementRef;
  @ViewChild('modalOverlay') overlayRef!: ElementRef; 
  private overlayMoved = false;

  @HostBinding('class.light-theme') get isLightTheme() {
    return this.themeService.currentTheme() === 'light';
  }

  constructor() {
    effect(() => {
      if (this.showAddModal()) {
        if (!this.overlayMoved && this.overlayRef?.nativeElement) {
          this.renderer.appendChild(document.body, this.overlayRef.nativeElement);
          this.overlayMoved = true;
        }
        document.body.style.overflow = 'hidden';
        setTimeout(() => this.focusFirstElement(), 120);
      } else {
        document.body.style.overflow = '';
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.showAddModal()) {
      this.closeAddModal();
    }
  }

  private focusFirstElement() {
    if (!this.premiumModalRef?.nativeElement) return;
    const el: HTMLElement = this.premiumModalRef.nativeElement;
    const focusable = el.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (focusable.length > 0) {
      (focusable[0] as HTMLElement).focus();
    }
  }

  users = signal<any[]>([]);

  // List of roles for select menus (Role ID + Label)
  filterRoleId = signal<number | null>(null);

  filteredUsers = computed(() => {
    const roleId = this.filterRoleId();
    const all = this.users();
    if (!roleId) return all;
    return all.filter(u => u.roleId === roleId);
  });

  availableRoles = signal([
    { id: 1, name: 'SystemAdmin', label: 'مدير النظام' },
    { id: 2, name: 'Owner', label: 'مالك' },
    { id: 3, name: 'Accountant', label: 'محاسب' },
    { id: 4, name: 'SalesManager', label: 'مدير مبيعات' },
    { id: 5, name: 'Sales', label: 'مندوب مبيعات' },
    { id: 6, name: 'EmployeeManager', label: 'مدير الموظفين (HR)' },
    { id: 7, name: 'Employee', label: 'موظف' }
  ]);

  roleCards: RoleCard[] = [
    { id: 3, name: 'Accountant', label: 'محاسب', icon: 'fa-calculator', description: 'إدارة الفواتير والسجلات المالية والتقارير المحاسبية' },
    { id: 4, name: 'SalesManager', label: 'مدير مبيعات', icon: 'fa-chart-line', description: 'إدارة فريق المبيعات وتحليل الأداء وإقفال الصفقات' },
    { id: 5, name: 'Sales', label: 'مندوب مبيعات', icon: 'fa-handshake', description: 'متابعة العملاء وإدارة صفقات المبيعات اليومية' },
    { id: 6, name: 'EmployeeManager', label: 'مدير الموظفين', icon: 'fa-users-gear', description: 'إدارة شؤون الموظفين والإجازات والمهام' },
    { id: 7, name: 'Employee', label: 'موظف', icon: 'fa-user-tie', description: 'متابعة المهام الشخصية وسجل الحضور والإجازات' },
  ];

  selectableRoles = computed(() => this.availableRoles().filter(r => r.id !== 1 && r.id !== 2));

  // Modals visibility
  showAddModal = signal(false);
  showEditModal = signal(false);

  // Premium Modal States
  isSubmitting = signal(false);
  showSuccess = signal(false);
  showPassword = signal(false);
  passwordStrength = signal(0);
  passwordStrengthLabel = signal('');
  showPermissions = signal(false);

  // Form Fields - New User
  newFullName = '';
  newEmail = '';
  newPhone = '';
  newPassword = '';
  confirmPassword = '';
  newRoleId = 7;
  selectedRoleCard = 7;

  permissions: Record<string, boolean> = {
    crm: true,
    users: true,
    invoices: false,
    tasks: true,
    reports: false,
    aiAssistant: false,
  };

  // Form Fields - Edit Role
  selectedUserId = 0;
  selectedUserName = '';
  editRoleId = 7;

  usersLoading = signal(true);

  ngOnInit() {
    this.loadDashboardStats();
    this.loadUsers();
  }

  ngAfterViewInit() {
    setTimeout(() => {
      if (!this.overlayMoved && this.overlayRef?.nativeElement) {
        this.renderer.appendChild(document.body, this.overlayRef.nativeElement);
        this.overlayMoved = true;
      }
    });
  }

  ngOnDestroy() {
    if (this.animFrameId) cancelAnimationFrame(this.animFrameId);
    if (this.overlayMoved && this.overlayRef?.nativeElement?.parentNode) {
      this.renderer.removeChild(document.body, this.overlayRef.nativeElement);
    }
  }

  loadUsers() {
    this.usersLoading.set(true);
    this.authService.getUsers().subscribe({
      next: (res) => {
        this.usersLoading.set(false);
        if (res && res.success && res.data) {
          const apiUsers = res.data;
          this.users.set(apiUsers.map((u: any) => ({
            id: u.id,
            name: u.fullName,
            email: u.email,
            role: this.translateRole(u.roleName),
            roleName: u.roleName,
            roleId: u.roleId,
            status: 'active',
            joined: 'مؤخراً',
            avatar: this.getInitials(u.fullName)
          })));
        }
      },
      error: (err) => {
        this.usersLoading.set(false);
        const status = err.status ?? '—';
        const msg = err.error?.message || err.message || 'فشل في تحميل قائمة المستخدمين';
        console.error('[UserManagement] loadUsers failed', {
          status,
          url: err.url || err.request?.url,
          body: err.error,
          token: !!localStorage.getItem('token'),
        });
        this.toastService.error(`${msg} (${status})`, 'خطأ في تحميل المستخدمين');
      }
    });
  }

  loadDashboardStats() {
    this.loadingStats.set(true);
    this.authService.getDashboardStats().subscribe({
      next: (res) => {
        this.loadingStats.set(false);
        if (res && res.success && res.data) {
          const d = res.data;
          const cards = [
            { label: 'users.stats.total', value: d.totalUsers, color: 'primary' },
            { label: 'users.stats.active', value: d.activeUsers, color: 'success' },
            { label: 'users.stats.pending', value: d.pendingUsers, color: 'warning' },
            { label: 'users.stats.roles', value: d.rolesCount, color: 'info' },
          ];
          this.startCardAnimation(cards);
        }
      },
      error: () => this.loadingStats.set(false)
    });
  }

  private startCardAnimation(currentStats: { label: string; value: number; color: string }[]) {
    if (this.animFrameId) cancelAnimationFrame(this.animFrameId);
    if (currentStats.length === 0) return;
    const total = currentStats[0].value || 1;
    const targetCards = currentStats.map(s => ({
      label: s.label,
      value: s.value,
      color: s.color,
      icon: this.getIconForLabel(s.label),
      displayValue: 0,
      trendLabel: '',
      trendUp: true
    }));
    const duration = 1000;
    const startTime = performance.now();
    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      this.premiumStats.set(targetCards.map(c => {
        const currentValue = Math.round(c.value * eased);
        let trendText = '';
        if (c.label !== 'users.stats.total') {
          const pct = c.value > 0 && total > 0 ? Math.round(c.value / total * 100) : 0;
          trendText = `${pct}%`;
        } else {
          trendText = this.i18n.t('users.stats.trend_total');
        }
        return { ...c, displayValue: currentValue, trendLabel: trendText, trendUp: true };
      }));
      if (progress < 1) this.animFrameId = requestAnimationFrame(animate);
    };
    this.animFrameId = requestAnimationFrame(animate);
  }

  private getIconForLabel(label: string): string {
    switch (label) {
      case 'users.stats.total': return 'fa-users';
      case 'users.stats.active': return 'fa-circle-check';
      case 'users.stats.pending': return 'fa-hourglass-half';
      case 'users.stats.roles': return 'fa-shield-halved';
      default: return 'fa-chart-simple';
    }
  }

  onExport() {
    this.toastService.success('تم تصدير قائمة المستخدمين بنجاح بصيغة Excel', 'تصدير البيانات');
  }

  openAddModal() {
    this.newFullName = '';
    this.newEmail = '';
    this.newPhone = '';
    this.newPassword = '';
    this.confirmPassword = '';
    this.newRoleId = 7;
    this.selectedRoleCard = 7;
    this.showPassword.set(false);
    this.passwordStrength.set(0);
    this.passwordStrengthLabel.set('');
    this.showPermissions.set(false);
    this.isSubmitting.set(false);
    this.showSuccess.set(false);
    this.permissions = { crm: true, users: true, invoices: false, tasks: true, reports: false, aiAssistant: false };
    this.showAddModal.set(true);
  }

  closeAddModal() {
    this.showAddModal.set(false);
    this.showSuccess.set(false);
  }

  selectRole(roleId: number) {
    this.selectedRoleCard = roleId;
    this.newRoleId = roleId;
  }

  togglePassword() {
    this.showPassword.update(v => !v);
  }

  onPasswordChange() {
    const pwd = this.newPassword;
    if (!pwd) {
      this.passwordStrength.set(0);
      this.passwordStrengthLabel.set('');
      return;
    }
    let score = 0;
    if (pwd.length >= 6) score += 20;
    if (pwd.length >= 10) score += 10;
    if (/[a-z]/.test(pwd)) score += 15;
    if (/[A-Z]/.test(pwd)) score += 15;
    if (/[0-9]/.test(pwd)) score += 20;
    if (/[^a-zA-Z0-9]/.test(pwd)) score += 20;
    this.passwordStrength.set(Math.min(score, 100));
    if (score < 40) this.passwordStrengthLabel.set('ضعيفة');
    else if (score < 70) this.passwordStrengthLabel.set('متوسطة');
    else this.passwordStrengthLabel.set('قوية');
  }

  togglePermission(key: string) {
    this.permissions[key] = !this.permissions[key];
  }

  onAddUser() {
    if (!this.newFullName || !this.newEmail || !this.newPassword) {
      this.toastService.warning('الرجاء ملء جميع الحقول المطلوبة للمستخدم الجديد.');
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      this.toastService.warning('كلمة المرور وتأكيدها غير متطابقتين.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.newEmail)) {
      this.toastService.warning('البريد الإلكتروني غير صالح.', 'تحقق من البيانات');
      return;
    }

    this.isSubmitting.set(true);

    const payload: any = {
      fullName: this.newFullName,
      email: this.newEmail,
      password: this.newPassword,
      roleId: Number(this.newRoleId),
    };

    if (this.newPhone) {
      payload.phoneNumber = this.newPhone;
    }

    this.authService.registerUser(payload).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        this.showSuccess.set(true);
        this.loadUsers();
        this.loadDashboardStats();
        setTimeout(() => {
          this.closeAddModal();
        }, 5000);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        const status = err.status ?? '—';

        let detail = '';
        if (err.error) {
          if (typeof err.error === 'string') {
            detail = err.error;
          } else {
            detail = err.error.message || err.error.title || JSON.stringify(err.error.errors || err.error);
          }
        }
        const fallback = err.message || 'فشل إضافة مستخدم جديد. تأكد من صحة البيانات.';
        const displayMsg = detail || fallback;

        console.error('[UserManagement] registerUser failed', {
          status,
          url: `${err.url || err.request?.url || this.authService['baseUrl']}/register`,
          responseBody: err.error,
          tokenPresent: !!localStorage.getItem('rasd_jwt_token'),
          tokenKey: 'rasd_jwt_token',
          payload: { ...payload, password: '***' },
        });

        this.toastService.error(`${displayMsg} (${status})`, 'خطأ في التسجيل');
      }
    });
  }

  openEditModal(user: any) {
    this.selectedUserId = user.id;
    this.selectedUserName = user.name;
    this.editRoleId = user.roleId || 7;
    this.showEditModal.set(true);
  }

  closeEditModal() {
    this.showEditModal.set(false);
  }

  onUpdateRole() {
    this.authService.updateUserRole(this.selectedUserId, Number(this.editRoleId)).subscribe({
      next: (res) => {
        this.toastService.success(`تم تحديث صلاحيات الموظف "${this.selectedUserName}" بنجاح.`, 'تعديل الدور');
        this.loadUsers();
        this.loadDashboardStats();
        this.closeEditModal();
      },
      error: (err) => {
        console.error('Failed to update role', err);
        const errMsg = err.error?.message || 'فشل تعديل الدور الوظيفي للمستخدم.';
        this.toastService.error(errMsg, 'خطأ في التعديل');
      }
    });
  }

  onDeleteUser(user: any) {
    if (confirm(`هل أنت متأكد من حذف الموظف "${user.name}" نهائياً من النظام؟`)) {
      this.authService.deleteUser(user.id).subscribe({
        next: (res) => {
          this.toastService.success(`تم حذف الموظف "${user.name}" بنجاح من قاعدة البيانات.`, 'حذف مستخدم');
          this.loadUsers();
          this.loadDashboardStats();
        },
        error: (err) => {
          console.error('Failed to delete user', err);
          const errMsg = err.error?.message || 'فشل حذف المستخدم. قد يكون له سجلات مرتبطة.';
          this.toastService.error(errMsg, 'خطأ في الحذف');
        }
      });
    }
  }

  onFilterChange(event: Event) {
    const target = event.target as HTMLSelectElement;
    this.filterRoleId.set(target.value ? Number(target.value) : null);
  }

  isPrivilegedUser(user: any): boolean {
    return user.roleId === 1 || user.roleId === 2;
  }

  private translateRole(roleName: string): string {
    switch (roleName?.toLowerCase()) {
      case 'systemadmin': return 'مدير النظام';
      case 'owner': return 'مالك';
      case 'salesmanager': return 'مدير مبيعات';
      case 'sales': return 'مندوب مبيعات';
      case 'accountant': return 'محاسب';
      case 'employeemanager': return 'مدير الموظفين';
      case 'employee': return 'موظف';
      default: return roleName || 'موظف';
    }
  }

  private getInitials(name: string): string {
    if (!name) return 'م';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return parts[0][0] + parts[1][0];
    return name[0] || 'م';
  }
}
