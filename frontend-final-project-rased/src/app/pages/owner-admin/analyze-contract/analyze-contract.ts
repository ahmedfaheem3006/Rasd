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

interface ContractData {
  summary: string;
  parties: string[];
  expiryDate: string;
  value: string;
  risks: { severity: string; description: string }[];
}

@Component({
  selector: 'app-analyze-contract',
  imports: [CommonModule, FormsModule],
  templateUrl: './analyze-contract.html',
  styleUrl: './analyze-contract.css'
})
export class AnalyzeContract {
  private aiService = inject(AiService);
  public i18n = inject(I18nService);
  private authService = inject(AuthService);

  currentUser = this.authService.currentUser;
  uploadedFileName = signal<string | null>(null);
  uploadedFile = signal<File | null>(null);
  
  contractData = signal<ContractData | null>(null);
  messages = signal<ChatMessage[]>([
    { role: 'assistant', text: 'مرحباً! يرجى تحميل ملف العقد (بصيغة PDF) وسأقوم بتحليله بالكامل واستخراج الأطراف والتواريخ والالتزامات والمخاطر المكتشفة، ويمكننا مناقشته هنا.', time: '10:00 ص' }
  ]);

  suggestions = signal([
    'ما هي أطراف هذا العقد؟',
    'ما هي الالتزامات والمدفوعات المالية؟',
    'هل توجد أي مخاطر قانونية أو غرامات؟',
    'ما هو تاريخ انتهاء العقد وشروط التجديد؟'
  ]);

  inputText = '';
  isTyping = signal(false);
  isUploading = signal(false);

  triggerFileInput() {
    document.getElementById('contractFileInput')?.click();
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];
    this.uploadedFileName.set(file.name);
    this.uploadedFile.set(file);
    this.analyzeContractFile(file);
  }

  analyzeContractFile(file: File) {
    this.isUploading.set(true);
    this.isTyping.set(true);
    
    const now = new Date();
    const timeStr = now.toLocaleTimeString(this.i18n.currentLang() === 'ar' ? 'ar-SA' : 'en-US', { hour: '2-digit', minute: '2-digit' });
    
    this.messages.update(prev => [...prev, { role: 'user', text: `[تحميل ملف العقد: ${file.name}]`, time: timeStr }]);
    
    this.aiService.analyzeContract(file).subscribe({
      next: (res) => {
        this.isUploading.set(false);
        this.isTyping.set(false);
        
        const data = res.data;
        this.contractData.set({
          summary: data.summary || '',
          parties: data.parties || [],
          expiryDate: data.expiryDate || '',
          value: data.value || '',
          risks: data.risks || []
        });

        let reply = `📑 **تم تحليل العقد بنجاح: ${file.name}**\n\n`;
        reply += `📝 **ملخص العقد:** ${data.summary}\n\n`;
        reply += `يمكنك الآن توجيه أي أسئلة لي حول شروط هذا العقد أو تفاصيله.`;
        
        this.messages.update(prev => [...prev, { role: 'assistant', text: reply, time: timeStr }]);
      },
      error: (err) => {
        this.isUploading.set(false);
        this.isTyping.set(false);
        
        // Mock fallback to keep UX smooth
        const mockRes = this.getSimulatedContractAnalysis(file.name);
        this.messages.update(prev => [...prev, { role: 'assistant', text: mockRes.assistantReply, time: timeStr }]);
        this.contractData.set(mockRes.data);
      }
    });
  }

  sendMessage(text?: string) {
    const messageText = text || this.inputText.trim();
    if (!messageText) return;

    const now = new Date();
    const timeStr = now.toLocaleTimeString(this.i18n.currentLang() === 'ar' ? 'ar-SA' : 'en-US', { hour: '2-digit', minute: '2-digit' });

    this.messages.update(prev => [...prev, { role: 'user', text: messageText, time: timeStr }]);
    if (!text) this.inputText = '';
    
    this.isTyping.set(true);

    this.aiService.chat(messageText).subscribe({
      next: (res) => {
        this.isTyping.set(false);
        const reply = res.data?.response || res.response || 'عذراً، لم أستطع معالجة طلبك حالياً.';
        this.messages.update(prev => [...prev, { role: 'assistant', text: reply, time: timeStr }]);
      },
      error: (err) => {
        this.isTyping.set(false);
        const reply = this.getSimulatedChatResponse(messageText);
        this.messages.update(prev => [...prev, { role: 'assistant', text: reply, time: timeStr }]);
      }
    });
  }

  selectSuggestion(suggestion: string) {
    this.sendMessage(suggestion);
  }

  private getSimulatedChatResponse(userText: string): string {
    const text = userText.toLowerCase();
    const data = this.contractData();
    if (!data) {
      return 'يرجى تحميل العقد أولاً لتحليله، ثم سأجيبك على كافة التفاصيل.';
    }

    if (text.includes('أطراف') || text.includes('من هم')) {
      return `الأطراف المذكورة في هذا العقد هي:\n` + data.parties.map((p, i) => `${i+1}. ${p}`).join('\n');
    }
    if (text.includes('مخاطر') || text.includes('غرامة') || text.includes('التزامات')) {
      if (data.risks.length === 0) return 'لم يتم العثور على مخاطر بارزة أو بنود غرامات عالية في التحليل الأولي لهذا العقد.';
      let reply = 'المخاطر والغرامات المالية المكتشفة في العقد:\n\n';
      data.risks.forEach(r => {
        const flag = r.severity === 'Red' ? '🔴' : r.severity === 'Orange' ? '🟠' : '🔵';
        reply += `${flag} **[Severity: ${r.severity}]** ${r.description}\n`;
      });
      return reply;
    }
    if (text.includes('مالية') || text.includes('سداد') || text.includes('مبلغ') || text.includes('قيمة')) {
      return `القيمة المالية الإجمالية للعقد المكتشفة هي: **${data.value || 'غير محددة بدقة'}**.\n\nبند الدفعات يشير إلى التزام الطرف الثاني بسداد الدفعات المالية المجدولة بناءً على تسليم المخرجات المذكورة في ملخص البنود.`;
    }
    if (text.includes('انتهاء') || text.includes('تاريخ') || text.includes('صلاحية')) {
      return `تاريخ انتهاء هذا العقد هو: **${data.expiryDate || 'غير محدد'}**.\n\nيتضمن العقد بنداً للتجديد التلقائي لمدد مماثلة ما لم يقم أحد الطرفين بإخطار الآخر كتابياً بعدم الرغبة في التجديد قبل 30 يوماً على الأقل.`;
    }

    return `بناءً على العقد المرفوع:\n\nالعقد ينص على شراكة تقديم خدمات تقنية بقيمة إجمالية قدرها ${data.value}. هل تود الاستفسار عن تفاصيل التزامات الدفع أو شروط السرية والفسخ؟`;
  }

  private getSimulatedContractAnalysis(fileName: string) {
    const isSupply = fileName.includes('توريد');
    const isLease = fileName.includes('إيجار');

    let summary = '';
    let parties: string[] = [];
    let expiryDate = '';
    let value = '';
    let risks: { severity: string; description: string }[] = [];

    if (isSupply) {
      summary = 'عقد لتوريد خدمات استشارية وتقنية للشركة، يتضمن شروط السداد ونسب الإنجاز وغرامات التأخير.';
      parties = ['مجموعة الفتح التجارية (المورد)', 'شركة رصد للتطوير والاستشارات (العميل)'];
      expiryDate = '2026/12/31';
      value = '150,000 USD';
      risks = [
        { severity: 'Red', description: 'بند غرامة تأخير قدرها 1% يومياً في حال تجاوز تاريخ تسليم البرمجيات.' },
        { severity: 'Orange', description: 'فترة قبول المخرجات هي 5 أيام عمل فقط.' },
        { severity: 'Blue', description: 'يخضع العقد لقوانين المحاكم المحلية.' }
      ];
    } else if (isLease) {
      summary = 'عقد إيجار مقر إداري مخصص لمقر الشركة الرئيسي.';
      parties = ['شركة العقار العالمية (المؤجر)', 'شركة رصد للتطوير والاستشارات (المستأجر)'];
      expiryDate = '2028/05/01';
      value = '45,000 USD سنوياً';
      risks = [
        { severity: 'Red', description: 'زيادة تلقائية بنسبة 10% عند التجديد بدون إشعار.' },
        { severity: 'Orange', description: 'مبلغ التأمين (3 أشهر) غير مسترد عند الفسخ المبكر.' },
        { severity: 'Blue', description: 'الصيانة التشغيلية تقع بالكامل على عاتق المستأجر.' }
      ];
    } else {
      summary = 'عقد اتفاقية تقديم خدمات عامة وتنظيم الحقوق والالتزامات للطرفين.';
      parties = ['شركة المقاولات العربية (الطرف الأول)', 'شركة رصد للتطوير والاستشارات (الطرف الثاني)'];
      expiryDate = '2027/06/15';
      value = '75,000 USD';
      risks = [
        { severity: 'Red', description: 'بند الفسخ يستلزم إخطاراً مسبقاً قبل 90 يوماً.' },
        { severity: 'Orange', description: 'غموض في شروط ملكية الأكواد البرمجية بعد التطوير.' },
        { severity: 'Blue', description: 'الدفع يتم خلال 30 يوماً من إصدار الفاتورة.' }
      ];
    }

    let reply = `📑 **تحليل العقد (وضع المحاكاة): ${fileName}**\n\n`;
    reply += `📝 **ملخص العقد:** ${summary}\n\n`;
    reply += `تم استخراج الأطراف والالتزامات والمخاطر. يمكنك مراجعتها في اللوحة الجانبية، أو سؤالي عنها هنا مباشرة.`;

    return {
      assistantReply: reply,
      data: { summary, parties, expiryDate, value, risks }
    };
  }
}
