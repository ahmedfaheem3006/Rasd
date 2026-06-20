import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface Meeting {
  id: number;
  title: string;
  date: string;
  time: string;
  duration: string;
  type: 'internal' | 'client' | 'training';
  location: string;
  attendees: string[];
  organizer: string;
}

interface PastMeeting {
  title: string;
  date: string;
  outcome: string;
  participants: number;
}

@Component({
  selector: 'app-employee-manager-meetings',
  imports: [CommonModule, FormsModule],
  templateUrl: './meetings.html',
  styleUrl: './meetings.css'
})
export class EmployeeManagerMeetings {

  upcomingMeetings = signal<Meeting[]>([
    {
      id: 1,
      title: 'اجتماع متابعة أداء الفريق الأسبوعي',
      date: 'اليوم',
      time: '10:00 ص',
      duration: '60 دقيقة',
      type: 'internal',
      location: 'قاعة الاجتماعات A',
      attendees: ['FM', 'SQ', 'KD'],
      organizer: 'سارة القحطاني'
    },
    {
      id: 2,
      title: 'مقابلة المرشح الجديد لوظيفة مدير مبيعات',
      date: 'غداً',
      time: '11:30 ص',
      duration: '45 دقيقة',
      type: 'internal',
      location: 'مكتب الموارد البشرية',
      attendees: ['SQ', 'AA'],
      organizer: 'سارة القحطاني'
    },
    {
      id: 3,
      title: 'دورة تدريبية: مهارات التواصل الفعّال',
      date: '18 يونيو 2026',
      time: '9:00 ص',
      duration: '180 دقيقة',
      type: 'training',
      location: 'قاعة التدريب الكبرى',
      attendees: ['FM', 'NS', 'KD', 'AA'],
      organizer: 'خالد الدوسري'
    },
    {
      id: 4,
      title: 'مراجعة نتائج الرواتب الشهرية',
      date: '20 يونيو 2026',
      time: '2:00 م',
      duration: '90 دقيقة',
      type: 'internal',
      location: 'مكتب المدير العام',
      attendees: ['SQ', 'YH', 'FM'],
      organizer: 'يوسف حسن'
    },
  ]);

  pastMeetings = signal<PastMeeting[]>([
    { title: 'اجتماع تقييم الأداء الشهري', date: '10 يونيو 2026', outcome: 'تم تقييم 8 موظفين وتحديد خطة تحسين لـ 3 موظفين', participants: 5 },
    { title: 'ورشة عمل حل النزاعات', date: '5 يونيو 2026', outcome: 'تم تقديم استراتيجيات التعامل مع النزاعات بنجاح', participants: 12 },
    { title: 'اجتماع مراجعة سياسة العمل', date: '1 يونيو 2026', outcome: 'تم اعتماد التعديلات على سياسة الإجازات والحضور', participants: 4 },
  ]);

  showModal = signal(false);

  // Form Fields
  newTitle = '';
  newDate = '';
  newTime = '';
  newDuration = '60';
  newType: 'internal' | 'client' | 'training' = 'internal';
  newLocation = '';
  newAttendeesStr = '';
  newOrganizer = 'سارة القحطاني';

  openModal() { this.showModal.set(true); }

  closeModal() {
    this.showModal.set(false);
    this.resetForm();
  }

  saveMeeting() {
    if (!this.newTitle || !this.newDate || !this.newTime) return;

    const attendeesList = this.newAttendeesStr
      ? this.newAttendeesStr.split(',').map(a => a.trim().toUpperCase().slice(0, 2)).filter(Boolean)
      : ['HR'];

    const meeting: Meeting = {
      id: Date.now(),
      title: this.newTitle,
      date: this.newDate,
      time: this.newTime,
      duration: `${this.newDuration} دقيقة`,
      type: this.newType,
      location: this.newLocation || 'قاعة الاجتماعات',
      attendees: attendeesList,
      organizer: this.newOrganizer
    };

    this.upcomingMeetings.update(prev => [meeting, ...prev]);
    this.closeModal();
  }

  private resetForm() {
    this.newTitle = '';
    this.newDate = '';
    this.newTime = '';
    this.newDuration = '60';
    this.newType = 'internal';
    this.newLocation = '';
    this.newAttendeesStr = '';
    this.newOrganizer = 'سارة القحطاني';
  }
}
