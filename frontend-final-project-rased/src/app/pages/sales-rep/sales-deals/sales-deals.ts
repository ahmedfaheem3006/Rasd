import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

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
  deals = signal<Deal[]>([]);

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

    const newDealItem: Deal = {
      id: Date.now(),
      client: this.newClient,
      value: this.newValue,
      date: 'اليوم',
      stage: this.newStage
    };

    this.deals.update(prev => [...prev, newDealItem]);
    this.closeModal();
  }

  private resetForm() {
    this.newClient = '';
    this.newValue = null;
    this.newStage = 'prospects';
  }
}

