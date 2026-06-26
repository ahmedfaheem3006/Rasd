import { Component, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { I18nService } from '../../../services/i18n.service';
import { LeaveService } from '../../../services/leave.service';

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
  imports: [CommonModule],
  templateUrl: './leave-requests.html',
  styleUrl: './leave-requests.css'
})
export class EmployeeManagerLeaveRequests implements OnInit {

  i18n = inject(I18nService);
  leaveService = inject(LeaveService);
  isLoading = signal(true);
  activeFilter = signal<'all' | 'pending' | 'approved' | 'rejected'>('all');
  requests = signal<LeaveRequest[]>([]);

  ngOnInit() {
    this.loadRequests();
  }

  private loadRequests() {
    this.isLoading.set(true);
    this.leaveService.getLeaveRequests().subscribe({
      next: (res) => {
        const data = res?.data ?? (Array.isArray(res) ? res : []);
        this.requests.set(Array.isArray(data) ? data.map((r: any) => ({
          id: r.id ?? Date.now(),
          employee: r.employeeName ?? r.employee ?? '',
          avatar: r.avatar ?? this.getInitials(r.employeeName ?? r.employee ?? ''),
          role: r.role ?? '',
          type: r.leaveType ?? r.type ?? '',
          from: r.startDate ?? r.from ?? '',
          to: r.endDate ?? r.to ?? '',
          days: r.days ?? 1,
          status: (r.status ?? 'pending').toLowerCase(),
          submitted: r.submitted ?? r.createdAt ?? '',
          reason: r.reason ?? ''
        })) : []);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  private getInitials(name: string): string {
    if (!name) return 'EM';
    const parts = name.trim().split(/\s+/);
    return parts.length >= 2 ? parts[0][0] + parts[1][0] : name[0];
  }

  filteredRequests = computed(() => {
    const f = this.activeFilter();
    if (f === 'all') return this.requests();
    return this.requests().filter(r => r.status === f);
  });

  stats = computed(() => [
    { label: this.i18n.t('leave_requests.stats.total'), value: this.requests().length, color: 'primary' },
    { label: this.i18n.t('leave_requests.stats.pending'), value: this.requests().filter(r => r.status === 'pending').length, color: 'warning' },
    { label: this.i18n.t('leave_requests.stats.approved'), value: this.requests().filter(r => r.status === 'approved').length, color: 'success' },
    { label: this.i18n.t('leave_requests.stats.rejected'), value: this.requests().filter(r => r.status === 'rejected').length, color: 'danger' },
  ]);

  setFilter(f: 'all' | 'pending' | 'approved' | 'rejected') {
    this.activeFilter.set(f);
  }

  approveRequest(id: number) {
    this.leaveService.approveLeaveRequest(id).subscribe({
      next: () => this.loadRequests(),
      error: () => {}
    });
  }

  rejectRequest(id: number) {
    this.leaveService.rejectLeaveRequest(id).subscribe({
      next: () => this.loadRequests(),
      error: () => {}
    });
  }

}
