import { Component, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { I18nService } from '../../../services/i18n.service';
import { AuthService } from '../../../services/auth.service';

interface Employee {
  id: number;
  name: string;
  role: string;
  email: string;
  status: 'active' | 'leave' | 'absent';
  commitmentRate: number;
  joinDate: string;
  avatar: string;
}

@Component({
  selector: 'app-team-management',
  imports: [CommonModule],
  templateUrl: './team-management.html',
  styleUrl: './team-management.css'
})
export class TeamManagement implements OnInit {
  i18n = inject(I18nService);
  private authService = inject(AuthService);

  isLoading = signal(true);
  employees = signal<Employee[]>([]);

  totalCount = computed(() => this.employees().length);
  activeCount = computed(() => this.employees().filter(e => e.status === 'active').length);
  leaveCount = computed(() => this.employees().filter(e => e.status === 'leave').length);

  ngOnInit() {
    this.loadEmployees();
  }

  private loadEmployees() {
    this.isLoading.set(true);
    this.authService.getMyTeam().subscribe({
      next: (res) => {
        if (res?.success && res.data) {
          const mapped = (res.data as any[]).map((u: any) => ({
            id: u.id,
            name: u.fullName,
            role: this.translateRole(u.roleName),
            email: u.email,
            status: this.mapStatus(u.roleName),
            commitmentRate: u.commitmentRate ?? 100,
            joinDate: u.createdAt ? new Date(u.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
            avatar: this.getInitials(u.fullName)
          }));
          this.employees.set(mapped);
        }
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  private translateRole(roleName: string): string {
    const isAr = this.i18n.currentLang() === 'ar';
    switch (roleName?.toLowerCase()) {
      case 'systemadmin': return isAr ? 'مدير النظام' : 'System Admin';
      case 'owner': return isAr ? 'مالك' : 'Owner';
      case 'salesmanager': return isAr ? 'مدير مبيعات' : 'Sales Manager';
      case 'sales': return isAr ? 'مندوب مبيعات' : 'Sales Rep';
      case 'accountant': return isAr ? 'محاسب' : 'Accountant';
      case 'employeemanager': return isAr ? 'مدير الموظفين' : 'HR Manager';
      case 'employee': return isAr ? 'موظف' : 'Employee';
      default: return roleName || (isAr ? 'موظف' : 'Employee');
    }
  }

  private mapStatus(roleName: string): 'active' | 'leave' | 'absent' {
    switch (roleName?.toLowerCase()) {
      case 'employee': return 'active';
      case 'leave': return 'leave';
      default: return 'active';
    }
  }

  private getInitials(name: string): string {
    if (!name) return 'م';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return parts[0][0] + parts[1][0];
    return name[0] || 'م';
  }

  deleteEmployee(id: number) {
    this.authService.deleteUser(id).subscribe({
      next: () => this.loadEmployees(),
      error: () => {}
    });
  }

}

