import { Component, signal, inject, OnInit, ViewChild, ElementRef, effect, Renderer2, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CrmService } from '../../../services/crm.service';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';
import { ThemeService } from '../../../services/theme.service';

@Component({
  selector: 'app-deals-pipeline',
  imports: [CommonModule, FormsModule],
  templateUrl: './deals-pipeline.html',
  styleUrl: './deals-pipeline.css'
})
export class DealsPipeline implements OnInit {
  private crmService = inject(CrmService);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);
  private renderer = inject(Renderer2);
  private themeService = inject(ThemeService);

  isLightTheme = false;

  @ViewChild('addModalOverlay', { static: false }) addModalOverlayRef!: ElementRef;
  @ViewChild('addPremiumModal', { static: false }) addPremiumModalRef!: ElementRef;
  @ViewChild('editModalOverlay', { static: false }) editModalOverlayRef!: ElementRef;
  @ViewChild('editPremiumModal', { static: false }) editPremiumModalRef!: ElementRef;

  stages = signal<any[]>([
    { key: 'initial', name: 'العملاء المحتملون', color: 'primary', count: 0, value: '$0', deals: [] },
    { key: 'negotiation', name: 'مرحلة التفاوض', color: 'warning', count: 0, value: '$0', deals: [] },
    { key: 'proposal', name: 'إرسال العروض', color: 'info', count: 0, value: '$0', deals: [] },
    { key: 'won', name: 'الصفقات المغلقة', color: 'success', count: 0, value: '$0', deals: [] }
  ]);

  // Lists for dropdown options
  clientsList = signal<any[]>([]);
  usersList = signal<any[]>([]);

  // Modals Visibility
  showAddDealModal = signal(false);
  showEditDealModal = signal(false);
  isSubmitting = signal(false);

  constructor() {
    this.isLightTheme = !this.themeService.isDark();
    effect(() => {
      if (this.showAddDealModal() && this.addPremiumModalRef?.nativeElement) {
        this.renderer.appendChild(document.body, this.addModalOverlayRef.nativeElement);
        document.body.style.overflow = 'hidden';
        setTimeout(() => this.addPremiumModalRef?.nativeElement?.focus(), 100);
      } else if (!this.showAddDealModal() && this.addPremiumModalRef?.nativeElement) {
        document.body.style.overflow = '';
      }
    });
    effect(() => {
      if (this.showEditDealModal() && this.editPremiumModalRef?.nativeElement) {
        this.renderer.appendChild(document.body, this.editModalOverlayRef.nativeElement);
        document.body.style.overflow = 'hidden';
        setTimeout(() => this.editPremiumModalRef?.nativeElement?.focus(), 100);
      } else if (!this.showEditDealModal() && this.editPremiumModalRef?.nativeElement) {
        document.body.style.overflow = '';
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.showAddDealModal()) this.closeAddModal();
    if (this.showEditDealModal()) this.closeEditModal();
  }

  // Form Fields - New Deal
  newDealClientId = 0;
  newDealAssignedUserId = 0;
  newDealAmount = 0;
  newDealStatus = 'Proposal'; // Default stage

  // Form Fields - Edit Status
  selectedDealId = 0;
  selectedDealClient = '';
  editDealStatus = '';

  ngOnInit() {
    this.loadDeals();
    this.loadDropdownData();
  }

  loadDropdownData() {
    // Load clients
    this.crmService.getClients().subscribe({
      next: (res) => {
        if (res && res.success && res.data) {
          this.clientsList.set(res.data);
          // Set default client id if list is not empty
          if (res.data.length > 0) {
            this.newDealClientId = res.data[0].id;
          }
        }
      },
      error: (err) => console.error('Failed to load clients', err)
    });

    // Load users
    this.authService.getUsers().subscribe({
      next: (res) => {
        if (res && res.success && res.data) {
          this.usersList.set(res.data);
          if (res.data.length > 0) {
            this.newDealAssignedUserId = res.data[0].id;
          }
        }
      },
      error: (err) => console.error('Failed to load users', err)
    });
  }

  loadDeals() {
    this.crmService.getDeals().subscribe({
      next: (res) => {
        if (res && res.success && res.data) {
          const apiDeals = res.data;

          const initialDeals: any[] = [];
          const negotiationDeals: any[] = [];
          const proposalDeals: any[] = [];
          const wonDeals: any[] = [];

          apiDeals.forEach((d: any) => {
            const mapped = {
              id: d.id,
              clientId: d.clientId,
              assignedUserId: d.assignedUserId,
              client: d.clientName || d.client?.name || 'عميل غير معروف',
              value: `$${Number(d.amount).toLocaleString()}`,
              rawAmount: d.amount,
              agent: d.assignedUserName || 'المسؤول',
              date: d.createdAt ? new Date(d.createdAt).toLocaleDateString() : 'مؤخراً',
              status: d.status
            };

            const status = d.status?.toLowerCase();
            if (status === 'negotiation') {
              negotiationDeals.push(mapped);
            } else if (status === 'proposal') {
              proposalDeals.push(mapped);
            } else if (status === 'won') {
              wonDeals.push(mapped);
            } else {
              initialDeals.push(mapped);
            }
          });

          const sumValue = (list: any[]) => '$' + list.reduce((sum, item) => sum + Number(item.rawAmount), 0).toLocaleString();

          this.stages.set([
            { key: 'initial', name: 'العملاء المحتملون', color: 'primary', count: initialDeals.length, value: sumValue(initialDeals), deals: initialDeals },
            { key: 'negotiation', name: 'مرحلة التفاوض', color: 'warning', count: negotiationDeals.length, value: sumValue(negotiationDeals), deals: negotiationDeals },
            { key: 'proposal', name: 'إرسال العروض', color: 'info', count: proposalDeals.length, value: sumValue(proposalDeals), deals: proposalDeals },
            { key: 'won', name: 'الصفقات المغلقة', color: 'success', count: wonDeals.length, value: sumValue(wonDeals), deals: wonDeals }
          ]);
        }
      },
      error: (err) => {
        console.error('Failed to load deals in pipeline', err);
        this.toastService.error('فشل في تحميل الصفقات من الخادم.');
      }
    });
  }

  onViewList() {
    this.toastService.info('عرض الصفقات في وضع الجدول غير متوفر حالياً، يرجى استخدام لوحة كانبان.', 'تنبيه');
  }

  openAddModal(defaultStatus?: string) {
    if (this.clientsList().length === 0) {
      this.toastService.warning('يرجى إضافة عملاء أولاً من قائمة العملاء لتتمكن من إنشاء صفقة لهم.');
      return;
    }
    this.newDealAmount = 0;
    this.newDealStatus = defaultStatus || 'Proposal';
    if (this.clientsList().length > 0) {
      this.newDealClientId = this.clientsList()[0].id;
    }
    if (this.usersList().length > 0) {
      this.newDealAssignedUserId = this.usersList()[0].id;
    }
    this.showAddDealModal.set(true);
  }

  closeAddModal() {
    this.showAddDealModal.set(false);
  }

  onAddDeal() {
    if (!this.newDealClientId || !this.newDealAmount || this.newDealAmount <= 0) {
      this.toastService.warning('يرجى اختيار العميل وإدخال قيمة صفقة صحيحة أكبر من صفر.');
      return;
    }

    this.isSubmitting.set(true);
    const payload = {
      clientId: Number(this.newDealClientId),
      assignedUserId: Number(this.newDealAssignedUserId) || undefined,
      amount: Number(this.newDealAmount),
      status: this.newDealStatus
    };

    this.crmService.createDeal(payload).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        const clientName = this.clientsList().find(c => c.id === Number(this.newDealClientId))?.name || 'العميل';
        this.toastService.success(`تم إنشاء صفقة جديدة لـ "${clientName}" بنجاح!`, 'إنشاء صفقة');
        this.loadDeals();
        this.closeAddModal();
      },
      error: (err) => {
        this.isSubmitting.set(false);
        console.error('Failed to create deal', err);
        const errMsg = err.error?.message || 'فشل إنشاء صفقة جديدة. يرجى مراجعة البيانات.';
        this.toastService.error(errMsg, 'خطأ في العملية');
      }
    });
  }

  openEditModal(deal: any) {
    this.selectedDealId = deal.id;
    this.selectedDealClient = deal.client;
    this.editDealStatus = deal.status || 'Proposal';
    this.showEditDealModal.set(true);
  }

  closeEditModal() {
    this.showEditDealModal.set(false);
  }

  onUpdateDealStatus() {
    this.isSubmitting.set(true);
    this.crmService.updateDealStatus(this.selectedDealId, this.editDealStatus).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        this.toastService.success(`تم نقل صفقة "${this.selectedDealClient}" إلى مرحلة جديدة بنجاح.`, 'تحديث المرحلة');
        this.loadDeals();
        this.closeEditModal();
      },
      error: (err) => {
        this.isSubmitting.set(false);
        console.error('Failed to update deal status', err);
        const errMsg = err.error?.message || 'فشل تحديث حالة الصفقة.';
        this.toastService.error(errMsg, 'خطأ في التحديث');
      }
    });
  }
}
