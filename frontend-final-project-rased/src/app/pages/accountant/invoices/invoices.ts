import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { InvoiceService } from '../../../services/invoice.service';

@Component({
  selector: 'app-invoices',
  imports: [CommonModule, RouterModule],
  templateUrl: './invoices.html',
  styleUrl: './invoices.css'
})
export class Invoices implements OnInit {
  private invoiceService = inject(InvoiceService);

  invoices = signal<any[]>([]);
  stats = signal([
    { label: 'إجمالي الفواتير', value: '$0', color: 'primary' },
    { label: 'مدفوعة', value: '$0', color: 'success' },
    { label: 'قيد الانتظار', value: '$0', color: 'warning' },
    { label: 'متأخرة', value: '$0', color: 'danger' },
  ]);

  ngOnInit() {
    this.loadInvoices();
  }

  loadInvoices() {
    this.invoiceService.getInvoices().subscribe({
      next: (res) => {
        if (res && res.success && res.data) {
          const apiInvoices = res.data;
          
          this.invoices.set(apiInvoices.map((inv: any) => ({
            id: `INV-${String(inv.id).padStart(3, '0')}`,
            client: inv.clientName || 'عميل غير معروف',
            amount: `$${Number(inv.totalAmount).toLocaleString()}`,
            date: inv.createdAt ? new Date(inv.createdAt).toLocaleDateString() : 'مؤخراً',
            due: inv.dueDate ? new Date(inv.dueDate).toLocaleDateString() : 'مؤخراً',
            status: inv.status?.toLowerCase() === 'unpaid' ? 'pending' : inv.status?.toLowerCase() || 'pending'
          })));

          const total = apiInvoices.reduce((sum: number, inv: any) => sum + inv.totalAmount, 0);
          const paid = apiInvoices.filter((inv: any) => inv.status?.toLowerCase() === 'paid').reduce((sum: number, inv: any) => sum + inv.totalAmount, 0);
          const pending = apiInvoices.filter((inv: any) => inv.status?.toLowerCase() === 'unpaid' || inv.status?.toLowerCase() === 'pending').reduce((sum: number, inv: any) => sum + inv.totalAmount, 0);
          const overdue = apiInvoices.filter((inv: any) => inv.status?.toLowerCase() === 'overdue').reduce((sum: number, inv: any) => sum + inv.totalAmount, 0);

          this.stats.set([
            { label: 'إجمالي الفواتير', value: `$${total.toLocaleString()}`, color: 'primary' },
            { label: 'مدفوعة', value: `$${paid.toLocaleString()}`, color: 'success' },
            { label: 'قيد الانتظار', value: `$${pending.toLocaleString()}`, color: 'warning' },
            { label: 'متأخرة', value: `$${overdue.toLocaleString()}`, color: 'danger' }
          ]);
        }
      },
      error: (err) => console.error('Failed to load invoices', err)
    });
  }
}
