import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-employee-leave-request',
  imports: [CommonModule],
  templateUrl: './leave-request.html',
  styleUrl: './leave-request.css'
})
export class EmployeeLeaveRequest {
  stats = signal([
    { title: 'رصيد الإجازات السنوية', value: '12', total: '21', color: 'primary' },
    { title: 'الإجازات المستخدمة', value: '7', total: '21', color: 'info' },
    { title: 'طلبات معلقة', value: '1', total: '', color: 'warning' },
    { title: 'إجازات مرضية', value: '2', total: '10', color: 'danger' }
  ]);

  requests = signal([
    { id: 1, type: 'سنوية', from: '20 يونيو 2026', to: '24 يونيو 2026', days: 3, reason: 'إجازة عائلية', status: 'pending', approver: 'أحمد المطيري' },
    { id: 2, type: 'مرضية', from: '5 يونيو 2026', to: '6 يونيو 2026', days: 2, reason: 'مراجعة طبية', status: 'approved', approver: 'أحمد المطيري' },
    { id: 3, type: 'سنوية', from: '15 مايو 2026', to: '18 مايو 2026', days: 2, reason: 'سفر شخصي', status: 'approved', approver: 'أحمد المطيري' },
    { id: 4, type: 'طارئة', from: '2 أبريل 2026', to: '2 أبريل 2026', days: 1, reason: 'ظروف طارئة', status: 'approved', approver: 'سارة القحطاني' },
    { id: 5, type: 'سنوية', from: '10 مارس 2026', to: '14 مارس 2026', days: 5, reason: 'إجازة الربيع', status: 'rejected', approver: 'أحمد المطيري' },
  ]);
}
