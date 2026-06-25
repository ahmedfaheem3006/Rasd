import { Component, signal, ViewChild, ElementRef, effect, Renderer2, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ThemeService } from '../../../services/theme.service';

interface Deal {
  id: number;
  client: string;
  value: number;
  date: string;
  stage: 'prospects' | 'negotiation' | 'proposal' | 'closed';
}

@Component({
  selector: 'app-sales-deals',
  imports: [CommonModule, FormsModule],
  templateUrl: './sales-deals.html',
  styleUrl: './sales-deals.css'
})
export class SalesDeals {
  private renderer = inject(Renderer2);
  private themeService = inject(ThemeService);

  isLightTheme = false;

  @ViewChild('premiumModalOverlay', { static: false }) modalOverlayRef!: ElementRef;
  @ViewChild('premiumModal', { static: false }) premiumModalRef!: ElementRef;

  isSubmitting = signal(false);

  constructor() {
    this.isLightTheme = !this.themeService.isDark();
    effect(() => {
      if (this.isModalOpen() && this.premiumModalRef?.nativeElement) {
        this.renderer.appendChild(document.body, this.modalOverlayRef.nativeElement);
        document.body.style.overflow = 'hidden';
        setTimeout(() => this.premiumModalRef?.nativeElement?.focus(), 100);
      } else if (!this.isModalOpen() && this.premiumModalRef?.nativeElement) {
        document.body.style.overflow = '';
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.isModalOpen()) this.closeModal();
  }

  deals = signal<Deal[]>([
    { id: 1, client: 'مجموعة التكامل التقني', value: 12500, date: 'اليوم', stage: 'prospects' },
    { id: 2, client: 'شركة الأمل للاستشارات', value: 8800, date: 'أمس', stage: 'prospects' },
    { id: 3, client: 'سعودي كورب للخدمات', value: 24000, date: 'اليوم', stage: 'negotiation' },
    { id: 4, client: 'منظومة الأعمال الذكية', value: 18500, date: '10 يونيو', stage: 'negotiation' },
    { id: 5, client: 'الشركة الوطنية للحلول', value: 15000, date: 'أمس', stage: 'proposal' },
    { id: 6, client: 'شركة الفوزان للتوزيع', value: 31000, date: '5 يونيو', stage: 'closed' }
  ]);

  stages = [
    { key: 'prospects', name: 'العملاء المحتملون', color: 'primary' },
    { key: 'negotiation', name: 'مرحلة التفاوض', color: 'warning' },
    { key: 'proposal', name: 'إرسال العروض', color: 'info' },
    { key: 'closed', name: 'الصفقات المغلقة', color: 'success' }
  ];

  isModalOpen = signal(false);
  
  // Form Fields
  newClient = '';
  newValue: number | null = null;
  newStage: 'prospects' | 'negotiation' | 'proposal' | 'closed' = 'prospects';

  getDealsByStage(stageKey: string) {
    return this.deals().filter(d => d.stage === stageKey);
  }

  getStageSum(stageKey: string): string {
    const sum = this.deals()
      .filter(d => d.stage === stageKey)
      .reduce((acc, curr) => acc + curr.value, 0);
    return '$' + sum.toLocaleString();
  }

  moveDeal(dealId: number, direction: 'forward' | 'backward') {
    const stageOrder: ('prospects' | 'negotiation' | 'proposal' | 'closed')[] = [
      'prospects',
      'negotiation',
      'proposal',
      'closed'
    ];

    this.deals.update(prev => 
      prev.map(d => {
        if (d.id === dealId) {
          const currentIndex = stageOrder.indexOf(d.stage);
          let newIndex = currentIndex;
          if (direction === 'forward' && currentIndex < stageOrder.length - 1) {
            newIndex++;
          } else if (direction === 'backward' && currentIndex > 0) {
            newIndex--;
          }
          return { ...d, stage: stageOrder[newIndex] };
        }
        return d;
      })
    );
  }

  openModal(stageKey?: 'prospects' | 'negotiation' | 'proposal' | 'closed') {
    if (stageKey) {
      this.newStage = stageKey;
    }
    this.isModalOpen.set(true);
  }

  closeModal() {
    this.isModalOpen.set(false);
    this.resetForm();
  }

  addDeal() {
    if (!this.newClient || !this.newValue) {
      alert('يرجى إدخال اسم العميل وقيمة الصفقة');
      return;
    }

    this.isSubmitting.set(true);

    const newDealItem: Deal = {
      id: Date.now(),
      client: this.newClient,
      value: this.newValue,
      date: 'اليوم',
      stage: this.newStage
    };

    setTimeout(() => {
      this.deals.update(prev => [...prev, newDealItem]);
      this.isSubmitting.set(false);
      this.closeModal();
    }, 600);
  }

  private resetForm() {
    this.newClient = '';
    this.newValue = null;
    this.newStage = 'prospects';
  }
}

