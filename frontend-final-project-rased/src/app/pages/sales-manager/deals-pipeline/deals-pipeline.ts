import { Component, signal, ViewChild, ElementRef, effect, Renderer2, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ThemeService } from '../../../services/theme.service';

interface Deal {
  client: string;
  value: string;
  agent: string;
  date: string;
}

interface Stage {
  name: string;
  color: string;
  count: number;
  value: string;
  deals: Deal[];
}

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
      name: 'العملاء المحتملون', color: 'primary', count: 0, value: '$0',
      deals: [] as Deal[]
    },
    {
      name: 'مرحلة التفاوض', color: 'warning', count: 0, value: '$0',
      deals: [] as Deal[]
    },
    {
      name: 'إرسال العروض', color: 'info', count: 0, value: '$0',
      deals: [] as Deal[]
    },
    {
      name: 'الصفقات المغلقة', color: 'success', count: 0, value: '$0',
      deals: [] as Deal[]
    },
  ]);
}
