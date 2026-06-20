import { Component, OnInit, OnDestroy, inject, signal, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { I18nService } from '../../../services/i18n.service';
import { ThemeService } from '../../../services/theme.service';

@Component({
  selector: 'app-landing-page',
  imports: [RouterLink, CommonModule],
  templateUrl: './landing-page.html',
  styleUrl: './landing-page.css',
  encapsulation: ViewEncapsulation.None
})
export class LandingPage implements OnInit, OnDestroy {
  i18n = inject(I18nService);
  themeService = inject(ThemeService);

  isHeaderScrolled = signal(false);
  activeFaqIndex = signal<number | null>(null);

  // AI Simulator States
  isTyping = signal(false);
  selectedPromptIndex = signal<number | null>(null);
  aiInput = signal('');
  aiResponse = signal('');

  // Prompts and responses for AI Simulation (Arabic)
  promptsAr = [
    'هل توجد أي مشاكل معلقة في الصفقات اليوم؟',
    'اعطني تقريراً سريعاً عن أداء فريق المبيعات.',
    'ما هو معدل إنجاز المهام هذا الأسبوع؟'
  ];
  responsesAr = [
    'جميع الصفقات تسير بشكل ممتاز. هناك صفقة واحدة نشطة بقيمة 50,000 ريال تحتاج إلى متابعة مع العميل اليوم.',
    'أداء ممتاز! حقق فريق المبيعات نمواً بنسبة 24% مقارنة بالأسبوع الماضي، مع إغلاق 12 صفقة جديدة بنجاح.',
    'نسبة إنجاز المهام بلغت 92%. تم إنجاز 45 مهمة بنجاح، ويوجد 4 مهام قيد التنفيذ حالياً.'
  ];

  // Prompts and responses for AI Simulation (English)
  promptsEn = [
    'Are there any pending issues with deals today?',
    'Give me a quick report on sales performance.',
    'What is the task completion rate this week?'
  ];
  responsesEn = [
    'All deals are running smoothly. There is only 1 active deal worth $50,000 that requires follow-up with the client today.',
    'Excellent performance! The sales team achieved a 24% growth compared to last week, successfully closing 12 new deals.',
    'The task completion rate is 92%. 45 tasks were completed successfully, with 4 tasks currently in progress.'
  ];

  private scrollHandler: (() => void) | null = null;

  ngOnInit() {
    // Header scroll check
    this.scrollHandler = () => {
      this.isHeaderScrolled.set(window.scrollY > 50);
    };
    window.addEventListener('scroll', this.scrollHandler, { passive: true });

    // Trigger first prompt by default on load
    setTimeout(() => {
      this.runAiSimulation(0);
    }, 1000);
  }

  ngOnDestroy() {
    if (this.scrollHandler) {
      window.removeEventListener('scroll', this.scrollHandler);
    }
  }

  runAiSimulation(index: number) {
    if (this.isTyping()) return;
    this.selectedPromptIndex.set(index);
    this.isTyping.set(true);
    this.aiInput.set('');
    this.aiResponse.set('');

    const lang = this.i18n.currentLang();
    const prompt = lang === 'ar' ? this.promptsAr[index] : this.promptsEn[index];
    const response = lang === 'ar' ? this.responsesAr[index] : this.responsesEn[index];

    // Simulate typing the user query
    let inputCharIndex = 0;
    const inputInterval = setInterval(() => {
      if (inputCharIndex <= prompt.length) {
        this.aiInput.set(prompt.substring(0, inputCharIndex));
        inputCharIndex++;
      } else {
        clearInterval(inputInterval);

        // Wait brief delay then type the AI response
        setTimeout(() => {
          let respCharIndex = 0;
          const respInterval = setInterval(() => {
            if (respCharIndex <= response.length) {
              this.aiResponse.set(response.substring(0, respCharIndex));
              respCharIndex++;
            } else {
              clearInterval(respInterval);
              this.isTyping.set(false);
            }
          }, 15); // Fast typing speed
        }, 500);
      }
    }, 30);
  }

  toggleFaq(index: number) {
    this.activeFaqIndex.update(current => current === index ? null : index);
  }

  toggleTheme() {
    console.log('toggleTheme called! Current theme before:', this.themeService.currentTheme());
    this.themeService.toggleTheme();
    console.log('Current theme after:', this.themeService.currentTheme());
  }

  toggleLang() {
    this.i18n.toggleLang();
    // Re-run the active prompt simulation in the new language
    const activeIndex = this.selectedPromptIndex() ?? 0;
    this.isTyping.set(false);
    setTimeout(() => this.runAiSimulation(activeIndex), 200);
  }
}
