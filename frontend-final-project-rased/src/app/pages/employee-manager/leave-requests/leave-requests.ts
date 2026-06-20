import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface LeaveRequest {
  id: number;
  employee: string;
  avatar: string;
  role: string;
  type: string;
  from: string;
  to: string;
  days: number;
  status: 'pending' | 'approved' | 'rejected';
  submitted: string;
  reason: string;
}

@Component({
  selector: 'app-employee-manager-leave-requests',
  imports: [CommonModule, FormsModule],
  templateUrl: './leave-requests.html',
  styleUrl: './leave-requests.css'
})
export class EmployeeManagerLeaveRequests {

  activeFilter = signal<'all' | 'pending' | 'approved' | 'rejected'>('all');

  requests = signal<LeaveRequest[]>([
    { id: 1, employee: 'فهد المطيري', avatar: 'FM', role: 'مندوب مبيعات', type: 'إجازة سنوية', from: '20 يونيو 2026', to: '25 يونيو 2026', days: 6, status: 'pending', submitted: 'اليوم', reason: 'إجازة عائلية مخططة مسبقاً' },
    { id: 2, employee: 'سارة القحطاني', avatar: 'SQ', role: 'مدير الموارد البشرية', type: 'إجازة مرضية', from: '18 يونيو 2026', to: '20 يونيو 2026', days: 3, status: 'approved', submitted: 'أمس', reason: 'مراجعة طبية' },
    { id: 3, employee: 'خالد الدوسري', avatar: 'KD', role: 'موظف تنفيذي', type: 'إجازة طارئة', from: '16 يونيو 2026', to: '17 يونيو 2026', days: 2, status: 'approved', submitted: '14 يونيو', reason: 'ظرف عائلي طارئ' },
    { id: 4, employee: 'نورة السعيد', avatar: 'NS', role: 'مندوب مبيعات', type: 'إجازة سنوية', from: '1 يوليو 2026', to: '10 يوليو 2026', days: 10, status: 'pending', submitted: '13 يونيو', reason: 'سفر خارج المملكة' },
    { id: 5, employee: 'عبد الله العتيبي', avatar: 'AA', role: 'محاسب', type: 'إجازة شخصية', from: '22 يونيو 2026', to: '22 يونيو 2026', days: 1, status: 'rejected', submitted: '12 يونيو', reason: 'إنجاز معاملات حكومية' },
    { id: 6, employee: 'يوسف حسن', avatar: 'YH', role: 'مسؤول مالي', type: 'إجازة سنوية', from: '5 يوليو 2026', to: '9 يوليو 2026', days: 5, status: 'pending', submitted: '11 يونيو', reason: 'رحلة عائلية' },
  ]);

  filteredRequests = computed(() => {
    const f = this.activeFilter();
    if (f === 'all') return this.requests();
    return this.requests().filter(r => r.status === f);
  });

  stats = computed(() => [
    { label: 'إجمالي الطلبات', value: this.requests().length, color: 'primary' },
    { label: 'قيد الانتظار', value: this.requests().filter(r => r.status === 'pending').length, color: 'warning' },
    { label: 'معتمدة', value: this.requests().filter(r => r.status === 'approved').length, color: 'success' },
    { label: 'مرفوضة', value: this.requests().filter(r => r.status === 'rejected').length, color: 'danger' },
  ]);

  setFilter(f: 'all' | 'pending' | 'approved' | 'rejected') {
    this.activeFilter.set(f);
  }

  approveRequest(id: number) {
    this.requests.update(prev =>
      prev.map(r => r.id === id ? { ...r, status: 'approved' as const } : r)
    );
  }

  rejectRequest(id: number) {
    this.requests.update(prev =>
      prev.map(r => r.id === id ? { ...r, status: 'rejected' as const } : r)
    );
  }

  // Add Request Modal
  showModal = signal(false);
  newEmployee = 'فهد المطيري';
  newType = 'إجازة سنوية';
  newFrom = '';
  newTo = '';
  newReason = '';

  openModal() { this.showModal.set(true); }
  closeModal() { this.showModal.set(false); this.resetForm(); }

  addRequest() {
    if (!this.newFrom || !this.newTo) return;

    const avatarMap: Record<string, string> = {
      'فهد المطيري': 'FM', 'سارة القحطاني': 'SQ', 'خالد الدوسري': 'KD',
      'نورة السعيد': 'NS', 'عبد الله العتيبي': 'AA', 'يوسف حسن': 'YH'
    };
    const roleMap: Record<string, string> = {
      'فهد المطيري': 'مندوب مبيعات', 'سارة القحطاني': 'مدير الموارد البشرية',
      'خالد الدوسري': 'موظف تنفيذي', 'نورة السعيد': 'مندوب مبيعات',
      'عبد الله العتيبي': 'محاسب', 'يوسف حسن': 'مسؤول مالي'
    };

    const from = new Date(this.newFrom);
    const to = new Date(this.newTo);
    const days = Math.max(1, Math.ceil((to.getTime() - from.getTime()) / 86400000) + 1);

    const req: LeaveRequest = {
      id: Date.now(),
      employee: this.newEmployee,
      avatar: avatarMap[this.newEmployee] || 'EM',
      role: roleMap[this.newEmployee] || 'موظف',
      type: this.newType,
      from: from.toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' }),
      to: to.toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' }),
      days,
      status: 'pending',
      submitted: 'الآن',
      reason: this.newReason || '—'
    };

    this.requests.update(prev => [req, ...prev]);
    this.closeModal();
  }

  private resetForm() {
    this.newEmployee = 'فهد المطيري';
    this.newType = 'إجازة سنوية';
    this.newFrom = '';
    this.newTo = '';
    this.newReason = '';
  }
}
