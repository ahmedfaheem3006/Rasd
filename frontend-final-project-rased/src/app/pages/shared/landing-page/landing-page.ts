import { Component, OnInit, OnDestroy, AfterViewInit, inject, signal, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { I18nService } from '../../../services/i18n.service';
import { ThemeService } from '../../../services/theme.service';
import { LandingNavbarComponent } from './components/landing-navbar/landing-navbar.component';
import { TypewriterDirective } from './directives/typewriter.directive';

@Component({
  selector: 'app-landing-page',
  imports: [RouterLink, CommonModule, LandingNavbarComponent, TypewriterDirective],
  templateUrl: './landing-page.html',
  styleUrl: './landing-page.css',
  encapsulation: ViewEncapsulation.None
})
export class LandingPage implements OnInit, OnDestroy, AfterViewInit {
  i18n = inject(I18nService);
  themeService = inject(ThemeService);

  isHeaderScrolled = signal(false);
  activeFaqIndex = signal<number | null>(null);

  // AI Simulator States
  isTyping = signal(false);
  selectedPromptIndex = signal<number | null>(null);
  aiInput = signal('');
  aiResponse = signal('');

  // Signals for stats animations
  uptimeStat = signal('0');
  operationsStat = signal('0');
  usersStat = signal('0');
  companiesStat = signal('0');
  statsVisible = signal(false);

  private observer: IntersectionObserver | null = null;
  // Separate observer for the problem-cards cascade animation
  private problemObserver: IntersectionObserver | null = null;
  // Separate observer for the features-cards cascade animation
  private featuresObserver: IntersectionObserver | null = null;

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
    if (this.observer) {
      this.observer.disconnect();
    }
    // Clean up problem-grid observer to prevent memory leaks
    if (this.problemObserver) {
      this.problemObserver.disconnect();
    }
    // Clean up features-grid observer
    if (this.featuresObserver) {
      this.featuresObserver.disconnect();
    }
  }

  ngAfterViewInit() {
    this.setupIntersectionObserver();
  }

  setupIntersectionObserver() {
    // Pro Tip: Use IntersectionObserver for animation trigger
    // Pro Tip: This is also debounced naturally by the observer compared to scroll events
    const options = {
      root: null,
      rootMargin: '0px',
      threshold: 0.2
    };

    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !this.statsVisible()) {
          this.statsVisible.set(true);
          this.animateStats();
        }
      });
    }, options);

    // Using querySelector since we don't have ViewChild on this generic element yet
    const statsSection = document.querySelector('.hero-stats-grid');
    if (statsSection) {
      this.observer.observe(statsSection);
    }

    // ── Problem-cards cascade observer ─────────────────────────────
    // Fires once when the grid enters the viewport (threshold 15%).
    // Adds .is-visible which triggers all .cascade-item CSS animations.
    // Once triggered the observer disconnects itself to stay lean.
    this.problemObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            // Add trigger class — CSS handles the rest via --cascade-delay
            entry.target.classList.add('is-visible');
            // Unobserve: animation should only fire once per page visit
            obs.unobserve(entry.target);
          }
        });
      },
      { root: null, rootMargin: '0px', threshold: 0.15 }
    );

    const problemGrid = document.getElementById('problem-grid-anim');
    if (problemGrid) {
      this.problemObserver.observe(problemGrid);
    }

    // ── Features-cards cascade observer ────────────────────────────
    this.featuresObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { root: null, rootMargin: '0px', threshold: 0.15 }
    );

    const featuresGrid = document.getElementById('features-grid-anim');
    if (featuresGrid) {
      this.featuresObserver.observe(featuresGrid);
    }
  }

  animateStats() {
    // 200ms staggered start for each card to create sequence effect
    setTimeout(() => this.animateValue(this.uptimeStat, 99.99, 2800, 2), 0);
    setTimeout(() => this.animateValue(this.operationsStat, 2.5, 2800, 1), 200);
    setTimeout(() => this.animateValue(this.usersStat, 120, 2800, 0), 400);
    setTimeout(() => this.animateValue(this.companiesStat, 320, 2800, 0), 600);
  }

  animateValue(signalRef: any, end: number, duration: number, decimals: number) {
    let startTimestamp: number | null = null;
    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      // easeOutExpo for smooth deceleration
      const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const currentVal = end * easeProgress;
      
      signalRef.set(decimals > 0 ? currentVal.toFixed(decimals) : Math.floor(currentVal).toString());
      
      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        signalRef.set(decimals > 0 ? end.toFixed(decimals) : end.toString());
      }
    };
    window.requestAnimationFrame(step);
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
