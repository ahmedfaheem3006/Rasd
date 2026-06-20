import { Component, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-user-management',
  imports: [CommonModule, FormsModule],
  templateUrl: './user-management.html',
  styleUrl: './user-management.css'
})
export class UserManagement implements OnInit {
  private authService = inject(AuthService);
  private toastService = inject(ToastService);

  users = signal<any[]>([]);
  
  // List of roles for select menus (Role ID + Label)
  availableRoles = signal([
    { id: 1, name: 'SystemAdmin', label: 'مدير النظام' },
    { id: 2, name: 'Owner', label: 'مالك' },
    { id: 3, name: 'Accountant', label: 'محاسب' },
    { id: 4, name: 'SalesManager', label: 'مدير مبيعات' },
    { id: 5, name: 'Sales', label: 'مندوب مبيعات' },
    { id: 6, name: 'EmployeeManager', label: 'مدير الموظفين (HR)' },
    { id: 7, name: 'Employee', label: 'موظف' }
  ]);

  // Roles that are selectable for owner to assign (excluding SystemAdmin and Owner)
  selectableRoles = computed(() => this.availableRoles().filter(r => r.id !== 1 && r.id !== 2));

  // Modals visibility
  showAddModal = signal(false);
  showEditModal = signal(false);

  // Form Fields - New User
  newFullName = '';
  newEmail = '';
  newPassword = '';
  newRoleId = 7; // Default Employee

  // Form Fields - Edit Role
  selectedUserId = 0;
  selectedUserName = '';
  editRoleId = 7;

  ngOnInit() {
    this.loadUsers();
  }

  loadUsers() {
    this.authService.getUsers().subscribe({
      next: (res) => {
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
        console.error('Failed to load users', err);
        this.toastService.error('فشل في تحميل قائمة المستخدمين من الخادم.');
      }
    });
  }

  onExport() {
    this.toastService.success('تم تصدير قائمة المستخدمين بنجاح بصيغة Excel', 'تصدير البيانات');
  }

  openAddModal() {
    this.newFullName = '';
    this.newEmail = '';
    this.newPassword = '';
    this.newRoleId = 7;
    this.showAddModal.set(true);
  }

  closeAddModal() {
    this.showAddModal.set(false);
  }

  onAddUser() {
    if (!this.newFullName || !this.newEmail || !this.newPassword) {
      this.toastService.warning('الرجاء ملء جميع الحقول المطلوبة للمستخدم الجديد.');
      return;
    }

    const payload = {
      fullName: this.newFullName,
      email: this.newEmail,
      password: this.newPassword,
      roleId: Number(this.newRoleId)
    };

    this.authService.registerUser(payload).subscribe({
      next: (res) => {
        this.toastService.success(`تم إضافة الموظف الجديد "${this.newFullName}" بنجاح!`, 'إضافة مستخدم');
        this.loadUsers();
        this.closeAddModal();
      },
      error: (err) => {
        console.error('Failed to add user', err);
        const errMsg = err.error?.message || 'فشل إضافة مستخدم جديد. تأكد من صحة البيانات.';
        this.toastService.error(errMsg, 'خطأ في العملية');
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
        },
        error: (err) => {
          console.error('Failed to delete user', err);
          const errMsg = err.error?.message || 'فشل حذف المستخدم. قد يكون له سجلات مرتبطة.';
          this.toastService.error(errMsg, 'خطأ في الحذف');
        }
      });
    }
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
