import { Component, signal, ViewChild, ElementRef, effect, Renderer2, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ThemeService } from '../../../services/theme.service';

@Component({
  selector: 'app-deals-pipeline',
  imports: [CommonModule, FormsModule],
  templateUrl: './deals-pipeline.html',
  styleUrl: './deals-pipeline.css'
})
export class SalesManagerDealsPipeline {
  private renderer = inject(Renderer2);
  private themeService = inject(ThemeService);

  isLightTheme = false;

  @ViewChild('premiumModalOverlay', { static: false }) modalOverlayRef!: ElementRef;
  @ViewChild('premiumModal', { static: false }) premiumModalRef!: ElementRef;

  showModal = signal(false);
  isSubmitting = signal(false);

  newClient = '';
  newValue: number | null = null;
  newDealStatus = 'Proposal';

  constructor() {
    this.isLightTheme = !this.themeService.isDark();
    effect(() => {
      if (this.showModal() && this.premiumModalRef?.nativeElement) {
        this.renderer.appendChild(document.body, this.modalOverlayRef.nativeElement);
        document.body.style.overflow = 'hidden';
        setTimeout(() => this.premiumModalRef?.nativeElement?.focus(), 100);
      } else if (!this.showModal() && this.premiumModalRef?.nativeElement) {
        document.body.style.overflow = '';
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.showModal()) this.showModal.set(false);
  }

  openModal() {
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
    this.newClient = '';
    this.newValue = null;
    this.newDealStatus = 'Proposal';
  }

  addDeal() {
    if (!this.newClient || !this.newValue) {
      alert('يرجى إدخال اسم العميل وقيمة الصفقة');
      return;
    }
    this.isSubmitting.set(true);
    setTimeout(() => {
      this.isSubmitting.set(false);
      this.closeModal();
    }, 600);
  }

  stages = signal([
    {
      name: 'العملاء المحتملون', color: 'primary', count: 6, value: '$38,500',
      deals: [
        { client: 'مجموعة التكامل التقني', value: '$12,500', agent: 'فهد المطيري', date: 'اليوم' },
        { client: 'مؤسسة الرياض الحديثة', value: '$9,200', agent: 'فهد المطيري', date: '12 يونيو' },
        { client: 'ريم للتقنية', value: '$7,800', agent: 'ريم الجهني', date: 'أمس' },
      ]
    },
    {
      name: 'مرحلة التفاوض', color: 'warning', count: 4, value: '$55,500',
      deals: [
        { client: 'سعودي كورب للخدمات', value: '$24,000', agent: 'خالد الدوسري', date: 'اليوم' },
        { client: 'منظومة الأعمال الذكية', value: '$18,500', agent: 'منى العسيري', date: '10 يونيو' },
      ]
    },
    {
      name: 'إرسال العروض', color: 'info', count: 5, value: '$46,800',
      deals: [
        { client: 'الشركة الوطنية للحلول', value: '$15,000', agent: 'نورة السعيد', date: 'أمس' },
        { client: 'مجموعة الخليج للتجارة', value: '$22,000', agent: 'خالد الدوسري', date: '9 يونيو' },
      ]
    },
    {
      name: 'الصفقات المغلقة', color: 'success', count: 10, value: '$98,300',
      deals: [
        { client: 'شركة الأمل للاستشارات', value: '$8,800', agent: 'نورة السعيد', date: '5 يونيو' },
        { client: 'سعودي إكسبريس', value: '$31,000', agent: 'فهد المطيري', date: '3 يونيو' },
      ]
    },
  ]);
}
