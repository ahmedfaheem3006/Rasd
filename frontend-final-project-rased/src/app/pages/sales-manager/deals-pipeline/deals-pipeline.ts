import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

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
  imports: [CommonModule],
  templateUrl: './deals-pipeline.html',
  styleUrl: './deals-pipeline.css'
})
export class SalesManagerDealsPipeline {
  stages = signal<Stage[]>([
    {
      name: 'العملاء المحتملون', color: 'primary', count: 0, value: '$0',
      deals: []
    },
    {
      name: 'مرحلة التفاوض', color: 'warning', count: 0, value: '$0',
      deals: []
    },
    {
      name: 'إرسال العروض', color: 'info', count: 0, value: '$0',
      deals: []
    },
    {
      name: 'الصفقات المغلقة', color: 'success', count: 0, value: '$0',
      deals: []
    },
  ]);
}
