import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SystemAdminService } from '../../../services/system-admin.service';

@Component({
  selector: 'app-system-overview',
  imports: [CommonModule],
  templateUrl: './system-overview.html',
  styleUrl: './system-overview.css'
})
export class SystemOverview implements OnInit {
  private systemAdminService = inject(SystemAdminService);

  // Admin System Health Metrics
  healthMetrics = signal([
    { name: 'حالة الخوادم الرئيسية', status: 'ممتازة', value: '99.98% Uptime', color: 'success' },
    { name: 'استهلاك المعالج (CPU)', status: 'طبيعي', value: '28% Usage', color: 'primary' },
    { name: 'استهلاك الذاكرة (RAM)', status: 'مستقر', value: '8.4 GB / 16 GB', color: 'info' }
  ]);

  // System Tenants (Companies registered)
  tenants = signal<any[]>([]);

  // System Logs
  systemLogs = signal<any[]>([]);

  ngOnInit() {
    this.loadSystemData();
  }

  loadSystemData() {
    this.systemAdminService.getTenants().subscribe({
      next: (res) => {
        if (res && res.success && res.data) {
          const raw = res.data;
          
          // Set last 3 tenants
          const sorted = [...raw].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          this.tenants.set(sorted.slice(0, 3).map(t => ({
            name: t.name,
            owner: 'مالك الشركة',
            plan: t.price >= 300 ? 'الباقة المؤسسية' : t.price >= 100 ? 'الباقة الاحترافية' : 'الباقة الأساسية',
            status: t.isActive ? 'نشط' : 'معلق سداد',
            date: new Date(t.createdAt).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' })
          })));

          // Set system logs dynamically
          const logs: any[] = [];
          sorted.slice(0, 4).forEach((t, index) => {
            const timeStr = index === 0 ? 'منذ قليل' : index === 1 ? 'منذ ساعة' : 'منذ يوم';
            logs.push({
              event: `تسجيل شركة جديدة: ${t.name}`,
              time: timeStr,
              type: 'info'
            });
            if (!t.isActive) {
              logs.push({
                event: `تعليق حساب شركة: ${t.name}`,
                time: 'مؤخراً',
                type: 'warning'
              });
            }
          });
          
          if (logs.length === 0) {
            logs.push({ event: 'النظام يعمل بشكل مستقر، لا توجد تسجيلات حديثة.', time: 'الآن', type: 'info' });
          }
          this.systemLogs.set(logs);
        }
      },
      error: (err) => {
        console.error('Failed to load system overview data', err);
      }
    });
  }
}

