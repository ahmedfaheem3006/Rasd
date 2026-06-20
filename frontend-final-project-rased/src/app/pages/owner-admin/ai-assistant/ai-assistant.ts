import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AiService } from '../../../services/ai.service';
import { I18nService } from '../../../services/i18n.service';
import { AuthService } from '../../../services/auth.service';

interface ChatMessage {
  role: 'assistant' | 'user';
  text: string;
  time?: string;
}

@Component({
  selector: 'app-ai-assistant',
  imports: [CommonModule, FormsModule],
  templateUrl: './ai-assistant.html',
  styleUrl: './ai-assistant.css'
})
export class AiAssistant {
  private aiService = inject(AiService);
  public i18n = inject(I18nService);
  private authService = inject(AuthService);

  currentUser = this.authService.currentUser;

  messages = signal<ChatMessage[]>([
    { role: 'assistant', text: 'مرحباً! أنا مساعدك الذكي المتكامل. يمكنني مساعدتك في تحليل بيانات المبيعات، توليد التقارير، وتقديم توصيات استراتيجية لتحسين أداء الشركة. كيف يمكنني مساعدتك اليوم؟', time: '10:00 ص' }
  ]);

  suggestions = signal([
    'حلل أداء فريق المبيعات هذا الشهر',
    'ما هي الفواتير المعلقة التي تحتاج متابعة؟',
    'أنشئ ملخصاً لأداء الشركة هذا الربع',
    'توقع الإيرادات للشهر القادم',
  ]);

  inputText = '';
  isTyping = signal(false);

  sendMessage(text?: string) {
    const messageText = text || this.inputText.trim();
    if (!messageText) return;

    const now = new Date();
    const timeStr = now.toLocaleTimeString(this.i18n.currentLang() === 'ar' ? 'ar-SA' : 'en-US', { hour: '2-digit', minute: '2-digit' });

    this.messages.update(prev => [...prev, { role: 'user', text: messageText, time: timeStr }]);
    
    if (!text) {
      this.inputText = '';
    }

    this.isTyping.set(true);

    this.aiService.chat(messageText).subscribe({
      next: (res) => {
        this.isTyping.set(false);
        const reply = res.data?.response || res.response || 'عذراً، لم أستطع معالجة طلبك حالياً.';
        this.messages.update(prev => [...prev, { role: 'assistant', text: reply, time: timeStr }]);
      },
      error: (err) => {
        this.isTyping.set(false);
        const reply = this.getSimulatedResponse(messageText);
        this.messages.update(prev => [...prev, { role: 'assistant', text: reply, time: timeStr }]);
      }
    });
  }

  selectSuggestion(suggestion: string) {
    this.sendMessage(suggestion);
  }

  triggerFileInput(inputId: string) {
    document.getElementById(inputId)?.click();
  }

  onContractSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];
    
    const now = new Date();
    const timeStr = now.toLocaleTimeString(this.i18n.currentLang() === 'ar' ? 'ar-SA' : 'en-US', { hour: '2-digit', minute: '2-digit' });

    this.messages.update(prev => [...prev, { role: 'user', text: `[تحليل ملف العقد: ${file.name}]`, time: timeStr }]);
    this.isTyping.set(true);

    this.aiService.analyzeContract(file).subscribe({
      next: (res) => {
        this.isTyping.set(false);
        const data = res.data;
        let reply = `📑 **تحليل العقد: ${file.name}**\n\n`;
        reply += `📝 **ملخص:** ${data.summary}\n`;
        reply += `👥 **الأطراف:** ${data.parties?.join(' و ') || 'غير محدد'}\n`;
        reply += `📅 **تاريخ الانتهاء:** ${data.expiryDate || 'غير حدد'}\n`;
        reply += `💰 **قيمة العقد:** ${data.value || 'غير محدد'}\n\n`;
        if (data.risks && data.risks.length > 0) {
          reply += `⚠️ **المخاطر المكتشفة:**\n`;
          data.risks.forEach((r: any) => {
            const flag = r.severity === 'Red' ? '🔴' : r.severity === 'Orange' ? '🟠' : '🔵';
            reply += `${flag} [${r.severity}] ${r.description}\n`;
          });
        }
        this.messages.update(prev => [...prev, { role: 'assistant', text: reply, time: timeStr }]);
      },
      error: (err) => {
        this.isTyping.set(false);
        const mockRes = this.getSimulatedContractAnalysis(file.name);
        this.messages.update(prev => [...prev, { role: 'assistant', text: mockRes, time: timeStr }]);
      }
    });
  }

  onMeetingSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];
    
    const now = new Date();
    const timeStr = now.toLocaleTimeString(this.i18n.currentLang() === 'ar' ? 'ar-SA' : 'en-US', { hour: '2-digit', minute: '2-digit' });

    this.messages.update(prev => [...prev, { role: 'user', text: `[تفريغ وتحليل الاجتماع: ${file.name}]`, time: timeStr }]);
    this.isTyping.set(true);

    this.aiService.transcribeMeeting(file).subscribe({
      next: (res) => {
        this.isTyping.set(false);
        const data = res.data;
        let reply = `🎤 **تفريغ وتحليل الاجتماع: ${file.name}**\n\n`;
        reply += `📝 **النص المفرغ:** "${data.transcript}"\n\n`;
        reply += `📋 **الملخص:** ${data.summary}\n\n`;
        if (data.proposedTasks && data.proposedTasks.length > 0) {
          reply += `🎯 **المهام المستخرجة والمسندة:**\n`;
          data.proposedTasks.forEach((t: any) => {
            reply += `🔹 **${t.title}** (مسندة إلى: **${t.assignedUserName}** - تاريخ الاستحقاق: ${t.dueDate})\n`;
          });
        }
        this.messages.update(prev => [...prev, { role: 'assistant', text: reply, time: timeStr }]);
      },
      error: (err) => {
        this.isTyping.set(false);
        const mockRes = this.getSimulatedMeetingTranscription(file.name);
        this.messages.update(prev => [...prev, { role: 'assistant', text: mockRes, time: timeStr }]);
      }
    });
  }

  private getSimulatedResponse(userText: string): string {
    let replyText = 'عذراً، لم أفهم استفسارك تماماً كمالك للشركة. يمكنك سؤالي عن أداء الفريق، الفواتير المعلقة، ملخص الربع، أو توقعات الإيرادات.';
    const text = userText.toLowerCase();

    if (text.includes('فريق') || text.includes('أداء') || text.includes('المبيعات')) {
      replyText = 'تحليل أداء فريق المبيعات لهذا الشهر:\n\n📈 **إجمالي المبيعات المحققة:** $78,500 (بزيادة 14% عن الشهر الماضي)\n🏆 **أفضل المندوبين أداءً:** خالد الدوسري بمبيعات بلغت $31,000.\n🎯 **نسبة تحقيق الهدف العام:** 82% من الهدف الشهري الكلي.\n\nتوصيات: دعم فريق المبيعات بمزيد من العملاء المحتملين في قطاع التجزئة لوجود طلب متنامٍ فيه.';
    } else if (text.includes('فواتير') || text.includes('معلقة') || text.includes('متابعة')) {
      replyText = 'تقرير الفواتير المعلقة والمتأخرة:\n\n⚠️ هناك **3 فواتير معلقة** بإجمالي قيمة **$14,500**:\n1. فاتورة شركة الأفق الرقمي ($5,500) - مستحقة منذ 3 أيام.\n2. فاتورة مؤسسة الإبداع ($6,000) - تستحق غداً.\n3. فاتورة سعودي إكسبريس ($3,000) - معلقة بانتظار أمر الصرف.\n\nأوصي بتكليف القسم المالي بالتواصل فوراً مع شركة الأفق الرقمي لتجنب تأخر التحصيل.';
    } else if (text.includes('ملخص') || text.includes('الربع') || text.includes('أداء الشركة')) {
      replyText = 'الملخص التنفيذي للربع الحالي:\n\n💵 **صافي الإيرادات:** $245,000\n📈 **نسبة النمو الربع سنوي:** +8.5%\n👥 **الموظفين الجدد:** تم تعيين 3 موظفين جدد في قسم العمليات والمبيعات.\n📊 **كفاءة المشاريع:** ارتفعت نسبة إنجاز المشاريع في وقتها المحدد إلى 92%.\n\nالحالة العامة للشركة: مستقرة وممتازة، وتدفقاتنا النقدية كافية لتغطية التوسعات القادمة.';
    } else if (text.includes('توقع') || text.includes('إيرادات') || text.includes('القادم')) {
      replyText = 'التوقعات المالية للشهر القادم (يوليو 2026):\n\n🔮 **الإيرادات المتوقعة:** $92,000 (بنسبة ثقة 90%)\n💼 **الصفقات المرجح إغلاقها:** 4 صفقات بإجمالي قيمة $45,000.\n📉 **معدل النفقات التشغيلية المتوقع:** $48,000.\n💵 **صافي التدفق النقدي المتوقع:** +$44,000.\n\nمؤشر الأداء المالي يشير إلى استمرار النمو بفضل الصفقات الكبيرة قيد التفاوض النهائي.';
    }
    return replyText;
  }

  private getSimulatedContractAnalysis(fileName: string): string {
    const isSupply = fileName.includes('توريد');
    const isLease = fileName.includes('إيجار');

    if (isSupply) {
      return `📑 **تحليل العقد (وضع المحاكاة): ${fileName}**\n\n📝 **ملخص:** عقد لتوريد خدمات استشارية وتقنية للشركة، يتضمن شروط السداد ونسب الإنجاز وغرامات التأخير.\n👥 **الأطراف:** مجموعة الفتح التجارية (المورد) و شركة رصد للتطوير والاستشارات (العميل)\n📅 **تاريخ الانتهاء:** 2026/12/31\n💰 **قيمة العقد:** 150,000 USD\n\n⚠️ **المخاطر المكتشفة:**\n🔴 [Red] بند غرامة تأخير قدرها 1% يومياً في حال تجاوز تاريخ تسليم البرمجيات.\n🟠 [Orange] فترة قبول المخرجات هي 5 أيام عمل فقط.\n🔵 [Blue] يخضع العقد لقوانين المحاكم المحلية.`;
    }
    if (isLease) {
      return `📑 **تحليل العقد (وضع المحاكاة): ${fileName}**\n\n📝 **ملخص:** عقد إيجار مقر إداري مخصص لمقر الشركة الرئيسي.\n👥 **الأطراف:** شركة العقار العالمية (المؤجر) و شركة رصد للتطوير والاستشارات (المستأجر)\n📅 **تاريخ الانتهاء:** 2028/05/01\n💰 **قيمة العقد:** 45,000 USD سنوياً\n\n⚠️ **المخاطر المكتشفة:**\n🔴 [Red] زيادة تلقائية بنسبة 10% عند التجديد بدون إشعار.\n🟠 [Orange] مبلغ التأمين (3 أشهر) غير مسترد عند الفسخ المبكر.\n🔵 [Blue] الصيانة التشغيلية تقع بالكامل على عاتق المستأجر.`;
    }

    return `📑 **تحليل العقد (وضع المحاكاة): ${fileName}**\n\n📝 **ملخص:** عقد اتفاقية تقديم خدمات عامة وتنظيم الحقوق والالتزامات للطرفين.\n👥 **الأطراف:** شركة المقاولات العربية (الطرف الأول) و شركة رصد للتطوير والاستشارات (الطرف الثاني)\n📅 **تاريخ الانتهاء:** 2027/06/15\n💰 **قيمة العقد:** 75,000 USD\n\n⚠️ **المخاطر المكتشفة:**\n🔴 [Red] بند الفسخ يستلزم إخطاراً مسبقاً قبل 90 يوماً.\n🟠 [Orange] غموض في شروط ملكية الأكواد البرمجية بعد التطوير.\n🔵 [Blue] الدفع يتم خلال 30 يوماً من إصدار الفاتورة.`;
  }

  private getSimulatedMeetingTranscription(fileName: string): string {
    return `🎤 **تفريغ وتحليل الاجتماع (وضع المحاكاة): ${fileName}**\n\n📝 **النص المفرغ:** "أهلاً بالجميع في اجتماع المبيعات الدوري. نحتاج من مندوب المبيعات متابعة العقد المعلق وتفاصيل صفقة مجموعة الفتح للتأكد من إنهاء التوقيعات. ثانياً، يجب على المحاسب إعداد فواتير PDF الضريبية لشركة المقاولات العربية لضمان التحصيل قبل نهاية الشهر. ومراجعة واجهات لوحة التحكم يوم الخميس القادم."\n\n📋 **الملخص:** اجتماع الشركة لمتابعة حالة المبيعات، إعداد الفواتير، ومراجعة تصاميم الواجهات الذكية.\n\n🎯 **المهام المستخرجة والمسندة:**\n🔹 **متابعة العقد المعلق وصفقة مجموعة الفتح** (مسندة إلى: **مندوب المبيعات** - تاريخ الاستحقاق: 2026-06-21)\n🔹 **إعداد الفاتورة وتصديرها لشركة المقاولات العربية** (مسندة إلى: **المحاسب المالي** - تاريخ الاستحقاق: 2026-06-20)\n🔹 **مراجعة واجهات لوحة التحكم الذكية مع الإدارة والمالك** (مسندة إلى: **مالك الشركة** - تاريخ الاستحقاق: 2026-06-23)`;
  }
}
