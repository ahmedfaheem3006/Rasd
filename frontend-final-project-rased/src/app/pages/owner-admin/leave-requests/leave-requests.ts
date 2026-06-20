import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-leave-requests',
  imports: [CommonModule, FormsModule],
  templateUrl: './leave-requests.html',
  styleUrl: './leave-requests.css'
})
export class LeaveRequests implements OnInit {
  private toastService = inject(ToastService);

  private readonly REQUESTS_KEY = 'rasd_leave_requests';
  private readonly STATS_KEY = 'rasd_leave_stats';

  requests = signal<any[]>([]);
  stats = signal<any[]>([]);

  // Modal State
  showModal = signal(false);

  // Form Fields
  newEmployee = '';
  newRole = 'موظف';
  newType = 'إجازة سنوية';
  newFrom = '';
  newTo = '';
  newDays = 1;

  ngOnInit() {
    this.loadLeaveRequests();
  }

  private loadLeaveRequests() {
    const savedRequests = localStorage.getItem(this.REQUESTS_KEY);
    if (savedRequests) {
      try {
        this.requests.set(JSON.parse(savedRequests));
      } catch (e) {
        this.setSeedData();
      }
    } else {
      this.setSeedData();
    }

    const savedStats = localStorage.getItem(this.STATS_KEY);
    if (savedStats) {
      try {
        this.stats.set(JSON.parse(savedStats));
      } catch (e) {
        this.recalculateStats();
      }
    } else {
      this.recalculateStats();
    }
  }

  private setSeedData() {
    const seed = [
      { employee: 'فهد المطيري', avatar: 'FM', role: 'مندوب مبيعات', type: 'إجازة سنوية', from: '20 يونيو 2026', to: '25 يونيو 2026', days: 6, status: 'pending', submitted: 'اليوم' },
      { employee: 'سارة القحطاني', avatar: 'SQ', role: 'مدير الموارد البشرية', type: 'إجازة مرضية', from: '18 يونيو 2026', to: '20 يونيو 2026', days: 3, status: 'approved', submitted: 'أمس' },
      { employee: 'خالد الدوسري', avatar: 'KD', role: 'موظف تنفيذي', type: 'إجازة طارئة', from: '16 يونيو 2026', to: '17 يونيو 2026', days: 2, status: 'approved', submitted: '14 يونيو' },
      { employee: 'نورة السعيد', avatar: 'NS', role: 'مندوب مبيعات', type: 'إجازة سنوية', from: '1 يوليو 2026', to: '10 يوليو 2026', days: 10, status: 'pending', submitted: '13 يونيو' },
      { employee: 'عبد الله العتيبي', avatar: 'AA', role: 'محاسب', type: 'إجازة شخصية', from: '22 يونيو 2026', to: '22 يونيو 2026', days: 1, status: 'rejected', submitted: '12 يونيو' },
    ];
    this.requests.set(seed);
    localStorage.setItem(this.REQUESTS_KEY, JSON.stringify(seed));
  }

  private recalculateStats() {
    const list = this.requests();
    const total = list.length;
    const pending = list.filter(r => r.status === 'pending').length;
    const approved = list.filter(r => r.status === 'approved').length;
    const rejected = list.filter(r => r.status === 'rejected').length;

    const newStats = [
      { label: 'إجمالي الطلبات', value: total.toString(), color: 'primary' },
      { label: 'قيد الانتظار', value: pending.toString(), color: 'warning' },
      { label: 'معتمدة', value: approved.toString(), color: 'success' },
      { label: 'مرفوضة', value: rejected.toString(), color: 'danger' },
    ];
    this.stats.set(newStats);
    localStorage.setItem(this.STATS_KEY, JSON.stringify(newStats));
  }

  onApproveLeave(req: any) {
    this.requests.update(list => {
      const updated = list.map(r => {
        if (r.employee === req.employee && r.from === req.from && r.status === 'pending') {
          return { ...r, status: 'approved' };
        }
        return r;
      });
      localStorage.setItem(this.REQUESTS_KEY, JSON.stringify(updated));
      return updated;
    });

    this.recalculateStats();
    this.toastService.success(`تمت الموافقة على طلب إجازة الموظف "${req.employee}" بنجاح.`, 'اعتماد طلب إجازة');
  }

  onRejectLeave(req: any) {
    this.requests.update(list => {
      const updated = list.map(r => {
        if (r.employee === req.employee && r.from === req.from && r.status === 'pending') {
          return { ...r, status: 'rejected' };
        }
        return r;
      });
      localStorage.setItem(this.REQUESTS_KEY, JSON.stringify(updated));
      return updated;
    });

    this.recalculateStats();
    this.toastService.warning(`تم رفض طلب إجازة الموظف "${req.employee}".`, 'رفض طلب إجازة');
  }

  openModal() {
    this.newEmployee = '';
    this.newFrom = '';
    this.newTo = '';
    this.newDays = 1;
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
  }

  onAddLeaveRequest() {
    if (!this.newEmployee || !this.newFrom || !this.newTo) {
      this.toastService.warning('الرجاء تعبئة جميع الحقول المطلوبة لطلب الإجازة.');
      return;
    }

    const initials = this.newEmployee.trim().split(/\s+/).map(p => p[0]).join('').toUpperCase().substring(0, 2) || 'م';
    const newRequest = {
      employee: this.newEmployee,
      avatar: initials,
      role: this.newRole,
      type: this.newType,
      from: this.newFrom,
      to: this.newTo,
      days: Number(this.newDays) || 1,
      status: 'pending',
      submitted: 'الآن'
    };

    this.requests.update(list => {
      const updated = [newRequest, ...list];
      localStorage.setItem(this.REQUESTS_KEY, JSON.stringify(updated));
      return updated;
    });

    this.recalculateStats();
    this.toastService.success(`تم تقديم طلب إجازة جديد باسم "${this.newEmployee}" بنجاح.`, 'تقديم طلب إجازة');
    this.closeModal();
  }
}
