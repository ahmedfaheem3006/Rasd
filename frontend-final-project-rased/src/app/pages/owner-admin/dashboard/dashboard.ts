import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { CrmService } from '../../../services/crm.service';
import { InvoiceService } from '../../../services/invoice.service';
import { TaskService } from '../../../services/task.service';
import { AuthService } from '../../../services/auth.service';
import { I18nService } from '../../../services/i18n.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {
  private crmService = inject(CrmService);
  private invoiceService = inject(InvoiceService);
  private taskService = inject(TaskService);
  private authService = inject(AuthService);
  public i18n = inject(I18nService);
  private toastService = inject(ToastService);
  private router = inject(Router);

  currentUser = this.authService.currentUser;

  // Stats signals
  stats = signal([
    { title: 'إجمالي المبيعات والصفقات', value: '$0', desc: 'مقارنة بالشهر الماضي', change: '0%', isPositive: true, color: 'primary' },
    { title: 'الفواتير المعلقة', value: '$0', desc: 'بانتظار السداد الفوري', change: '0%', isPositive: true, color: 'warning' },
    { title: 'نسبة الحضور اليومي', value: '0%', desc: 'متوسط حضور الموظفين', change: '0%', isPositive: true, color: 'success' },
    { title: 'المهام قيد الإنجاز', value: '0 / 0', desc: 'معدل إتمام 0%', change: '0%', isPositive: true, color: 'info' }
  ]);

  // Recent CRM Deals
  recentDeals = signal<any[]>([]);

  // Top Performing Employees
  topEmployees = signal<any[]>([]);

  ngOnInit() {
    this.loadRealDashboardData();
  }

  private loadRealDashboardData() {
    // 1. Fetch Deals
    this.crmService.getDeals().subscribe({
      next: (res) => {
        if (res && res.success && res.data) {
          const apiDeals = res.data;
          
          // Map to recentDeals signal
          const mappedDeals = apiDeals.slice(0, 4).map((d: any) => ({
            client: d.clientName || d.client?.name || 'عميل غير معروف',
            amount: `$${Number(d.amount).toLocaleString()}`,
            stage: this.mapDealStatus(d.status),
            date: d.createdAt ? new Date(d.createdAt).toLocaleDateString() : 'مؤخراً',
            status: d.status?.toLowerCase() === 'won' ? 'completed' : d.status?.toLowerCase() === 'lost' ? 'failed' : 'active'
          }));
          this.recentDeals.set(mappedDeals);

          // Update Sales Stat
          const totalWon = apiDeals
            .filter((d: any) => d.status?.toLowerCase() === 'won')
            .reduce((sum: number, d: any) => sum + d.amount, 0);
          
          this.updateStatValue('إجمالي المبيعات والصفقات', `$${totalWon.toLocaleString()}`);
        }
      },
      error: (err) => console.error('Dashboard Deals fetch failed', err)
    });

    // 2. Fetch Invoices
    this.invoiceService.getInvoices().subscribe({
      next: (res) => {
        if (res && res.success && res.data) {
          const apiInvoices = res.data;
          const unpaidTotal = apiInvoices
            .filter((inv: any) => inv.status?.toLowerCase() === 'unpaid')
            .reduce((sum: number, inv: any) => sum + inv.totalAmount, 0);
          
          this.updateStatValue('الفواتير المعلقة', `$${unpaidTotal.toLocaleString()}`);
        }
      },
      error: (err) => console.error('Dashboard Invoices fetch failed', err)
    });

    // 3. Fetch Tasks
    this.taskService.getTasks().subscribe({
      next: (res) => {
        if (res && res.success && res.data) {
          const apiTasks = res.data;
          const total = apiTasks.length;
          const completed = apiTasks.filter((t: any) => t.status?.toLowerCase() === 'done' || t.status === 'مكتمل').length;
          const rate = total > 0 ? Math.round((completed / total) * 100) : 100;
          
          this.updateStatValue('المهام قيد الإنجاز', `${completed} / ${total}`, `معدل إتمام ${rate}%`);
        }
      },
      error: (err) => console.error('Dashboard Tasks fetch failed', err)
    });

    // 4. Fetch Employees (Users)
    this.authService.getUsers().subscribe({
      next: (res) => {
        if (res && res.success && res.data) {
          const apiUsers = res.data;
          const mappedUsers = apiUsers.slice(0, 3).map((u: any) => ({
            name: u.fullName,
            role: this.translateRole(u.roleName),
            progress: 100,
            target: 'كامل',
            sales: 'نشط',
            avatar: this.getInitials(u.fullName)
          }));
          this.topEmployees.set(mappedUsers);
        }
      },
      error: (err) => console.error('Dashboard Users fetch failed', err)
    });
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

  private updateStatValue(title: string, value: string, desc?: string) {
    this.stats.update(prev => prev.map(s => {
      if (s.title === title || (title === 'إجمالي المبيعات والصفقات' && s.color === 'primary') || (title === 'الفواتير المعلقة' && s.color === 'warning') || (title === 'المهام قيد الإنجاز' && s.color === 'info')) {
        return {
          ...s,
          value,
          desc: desc || s.desc
        };
      }
      return s;
    }));
  }

  private mapDealStatus(status: string): string {
    switch (status?.toLowerCase()) {
      case 'won': return this.i18n.currentLang() === 'ar' ? 'تم الإغلاق بنجاح' : 'Won';
      case 'lost': return this.i18n.currentLang() === 'ar' ? 'خسارة الصفقة' : 'Lost';
      case 'negotiation': return this.i18n.currentLang() === 'ar' ? 'تفاوض نهائي' : 'Negotiation';
      case 'proposal': return this.i18n.currentLang() === 'ar' ? 'تقديم العرض' : 'Proposal';
      default: return this.i18n.currentLang() === 'ar' ? 'قيد الدراسة' : 'In Study';
    }
  }

  onFilterDates() {
    this.toastService.info(
      this.i18n.currentLang() === 'ar' ? 'تم تطبيق فلتر التواريخ بنجاح' : 'Dates filter applied successfully',
      this.i18n.currentLang() === 'ar' ? 'تصفية التواريخ' : 'Filter Dates'
    );
  }

  onExport() {
    this.toastService.success(
      this.i18n.currentLang() === 'ar' ? 'تم تصدير تقرير لوحة التحكم بنجاح' : 'Dashboard report exported successfully',
      this.i18n.currentLang() === 'ar' ? 'تصدير' : 'Export'
    );
  }

  onCreateInvoice() {
    this.toastService.info(
      this.i18n.currentLang() === 'ar' ? 'جاري الانتقال لإصدار فاتورة جديدة...' : 'Navigating to invoice creation...',
      this.i18n.currentLang() === 'ar' ? 'الفواتير' : 'Invoices'
    );
    this.router.navigate(['/app/accountant/invoices']);
  }

  onScheduleMeeting() {
    this.toastService.info(
      this.i18n.currentLang() === 'ar' ? 'جاري الانتقال لجدولة اجتماع جديد...' : 'Navigating to team meeting scheduling...',
      this.i18n.currentLang() === 'ar' ? 'الاجتماعات' : 'Meetings'
    );
    this.router.navigate(['/app/owner/meetings']);
  }

  onRequestLeave() {
    this.toastService.info(
      this.i18n.currentLang() === 'ar' ? 'جاري الانتقال لتقديم طلب إجازة...' : 'Navigating to leave request submission...',
      this.i18n.currentLang() === 'ar' ? 'طلبات الإجازات' : 'Leave Requests'
    );
    this.router.navigate(['/app/owner/leaves']);
  }

  onViewReports() {
    this.toastService.info(
      this.i18n.currentLang() === 'ar' ? 'جاري الانتقال لصفحة التقارير والتحليلات...' : 'Navigating to reports page...',
      this.i18n.currentLang() === 'ar' ? 'التقارير' : 'Reports'
    );
    this.router.navigate(['/app/owner/reports']);
  }
}
