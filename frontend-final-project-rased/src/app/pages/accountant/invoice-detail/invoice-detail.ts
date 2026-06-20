import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
@Component({ selector: 'app-invoice-detail', imports: [CommonModule], templateUrl: './invoice-detail.html', styleUrl: './invoice-detail.css' })
export class InvoiceDetail {
  invoice = signal({
    id: 'INV-001', client: 'مجموعة الفوزان للتجارة', email: 'billing@fawzan.sa', date: '15 يونيو 2026', due: '30 يونيو 2026', status: 'paid',
    items: [
      { name: 'باقة CRM الاحترافية - اشتراك سنوي', qty: 1, price: '$18,000' },
      { name: 'تخصيص واجهة المستخدم', qty: 1, price: '$3,500' },
      { name: 'تدريب فريق المبيعات (5 أيام)', qty: 1, price: '$3,000' },
    ],
    subtotal: '$24,500', tax: '$3,675', total: '$28,175'
  });
}
