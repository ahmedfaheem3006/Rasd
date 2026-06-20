import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SystemAdminService } from '../../../services/system-admin.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-tenants',
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './tenants.html',
  styleUrl: './tenants.css'
})
export class Tenants implements OnInit {
  private systemAdminService = inject(SystemAdminService);
  private toastService = inject(ToastService);

  tenants = signal<any[]>([]);

  // Statistics computed dynamically from the tenants list
  stats = computed(() => {
    const list = this.tenants();
    const total = list.length;
    const active = list.filter(t => t.status === 'active').length;
    const suspended = list.filter(t => t.status === 'suspended').length;
    const monthlyRevenue = list.reduce((sum, t) => sum + Number(t.price || 0), 0);

    return [
      { label: 'إجمالي الشركات', value: total.toString(), color: 'primary' },
      { label: 'شركات نشطة', value: active.toString(), color: 'success' },
      { label: 'معلقة / موقوفة', value: suspended.toString(), color: 'warning' },
      { label: 'الإيرادات المتوقعة', value: `$${monthlyRevenue}/شهر`, color: 'info' }
    ];
  });

  // Modal states
  showCreateModal = signal(false);
  showEditPricingModal = signal(false);

  // Form Fields - New Company
  newCompanyName = '';
  newOwnerFullName = '';
  newOwnerEmail = '';
  newOwnerPassword = '';
  newPrice = 100;
  newAiLimit = 100;

  // Form Fields - Edit Pricing
  selectedTenantId = '';
  selectedTenantName = '';
  editPrice = 0;
  editAiLimit = 100;

  ngOnInit() {
    this.loadTenants();
  }

  loadTenants() {
    this.systemAdminService.getTenants().subscribe({
      next: (res) => {
        if (res && res.success && res.data) {
          this.tenants.set(res.data.map((t: any) => ({
            id: t.tenantId,
            name: t.name,
            owner: 'مالك الشركة', // The owner full name is resolved by backend or kept generic in list
            plan: this.mapPriceToPlan(t.price),
            users: 1, // Default or generic
            status: t.isActive ? 'active' : 'suspended',
            date: new Date(t.createdAt).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' }),
            revenue: `$${t.price}/شهر`,
            price: t.price,
            aiLimit: t.aiLimit
          })));
        }
      },
      error: (err) => {
        console.error('Failed to load tenants', err);
        this.toastService.error('فشل في تحميل قائمة الشركات المسجلة.');
      }
    });
  }

  mapPriceToPlan(price: number): string {
    if (price < 100) return 'أساسي';
    if (price < 300) return 'احترافي';
    return 'مؤسسات';
  }

  onToggleStatus(tenant: any) {
    const newActiveState = tenant.status !== 'active';
    this.systemAdminService.updateTenantStatus(tenant.id, newActiveState).subscribe({
      next: (res) => {
        const msg = newActiveState ? `تم تفعيل حساب شركة "${tenant.name}" بنجاح!` : `تم إيقاف حساب شركة "${tenant.name}" بنجاح!`;
        this.toastService.success(msg, 'تحديث الحالة');
        this.loadTenants();
      },
      error: (err) => {
        console.error('Failed to update tenant status', err);
        this.toastService.error('فشل في تعديل حالة الشركة.');
      }
    });
  }

  openCreateModal() {
    this.newCompanyName = '';
    this.newOwnerFullName = '';
    this.newOwnerEmail = '';
    this.newOwnerPassword = '';
    this.newPrice = 100;
    this.newAiLimit = 100;
    this.showCreateModal.set(true);
  }

  closeCreateModal() {
    this.showCreateModal.set(false);
  }

  onCreateTenant() {
    if (!this.newCompanyName || !this.newOwnerFullName || !this.newOwnerEmail || !this.newOwnerPassword) {
      this.toastService.warning('الرجاء إدخال كافة الحقول المطلوبة لتسجيل الشركة.');
      return;
    }

    const payload = {
      companyName: this.newCompanyName,
      ownerFullName: this.newOwnerFullName,
      ownerEmail: this.newOwnerEmail,
      ownerPassword: this.newOwnerPassword,
      price: Number(this.newPrice),
      aiLimit: Number(this.newAiLimit)
    };

    this.systemAdminService.createTenant(payload).subscribe({
      next: (res) => {
        this.toastService.success(`تم تسجيل شركة "${this.newCompanyName}" وتعيين المالك بنجاح!`, 'تسجيل شركة');
        this.loadTenants();
        this.closeCreateModal();
      },
      error: (err) => {
        console.error('Failed to create tenant', err);
        const errMsg = err.error?.message || 'فشل تسجيل الشركة الجديدة. تأكد من البيانات.';
        this.toastService.error(errMsg, 'خطأ في العملية');
      }
    });
  }

  openEditPricingModal(tenant: any) {
    this.selectedTenantId = tenant.id;
    this.selectedTenantName = tenant.name;
    this.editPrice = tenant.price;
    this.editAiLimit = tenant.aiLimit;
    this.showEditPricingModal.set(true);
  }

  closeEditPricingModal() {
    this.showEditPricingModal.set(false);
  }

  onSavePricing() {
    if (this.editPrice < 0 || this.editAiLimit < 0) {
      this.toastService.warning('الرجاء إدخال قيم صحيحة للأسعار وحدود الذكاء الاصطناعي.');
      return;
    }

    const payload = {
      price: Number(this.editPrice),
      aiLimit: Number(this.editAiLimit)
    };

    this.systemAdminService.updateTenantPricing(this.selectedTenantId, payload).subscribe({
      next: (res) => {
        this.toastService.success(`تم تحديث خطة وأسعار شركة "${this.selectedTenantName}" بنجاح!`, 'تعديل الأسعار');
        this.loadTenants();
        this.closeEditPricingModal();
      },
      error: (err) => {
        console.error('Failed to update pricing', err);
        this.toastService.error('فشل تحديث الإعدادات المالية والذكاء الاصطناعي للشركة.');
      }
    });
  }
}

