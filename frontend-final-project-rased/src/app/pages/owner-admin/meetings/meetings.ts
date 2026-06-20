import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-meetings',
  imports: [CommonModule, FormsModule],
  templateUrl: './meetings.html',
  styleUrl: './meetings.css'
})
export class Meetings implements OnInit {
  private toastService = inject(ToastService);

  private readonly UPCOMING_STORAGE_KEY = 'rasd_upcoming_meetings';
  private readonly PAST_STORAGE_KEY = 'rasd_past_meetings';

  upcomingMeetings = signal<any[]>([]);
  pastMeetings = signal<any[]>([]);

  // Modal State
  showModal = signal(false);

  // Form Fields
  newMeetingTitle = '';
  newMeetingDate = '';
  newMeetingTime = '';
  newMeetingDuration = '';
  newMeetingType = 'internal';
  newMeetingLocation = '';
  newMeetingAttendees = '';

  ngOnInit() {
    this.loadMeetings();
  }

  private loadMeetings() {
    // 1. Upcoming Meetings
    const savedUpcoming = localStorage.getItem(this.UPCOMING_STORAGE_KEY);
    if (savedUpcoming) {
      try {
        this.upcomingMeetings.set(JSON.parse(savedUpcoming));
      } catch (e) {
        this.setSeedUpcoming();
      }
    } else {
      this.setSeedUpcoming();
    }

    // 2. Past Meetings
    const savedPast = localStorage.getItem(this.PAST_STORAGE_KEY);
    if (savedPast) {
      try {
        this.pastMeetings.set(JSON.parse(savedPast));
      } catch (e) {
        this.setSeedPast();
      }
    } else {
      this.setSeedPast();
    }
  }

  private setSeedUpcoming() {
    const seed = [
      { title: 'اجتماع مراجعة المبيعات الشهري', date: 'اليوم', time: '10:00 ص', duration: '60 دقيقة', type: 'internal', attendees: ['FM', 'SQ', 'KD'], location: 'قاعة الاجتماعات A' },
      { title: 'عرض تقديمي لعميل سعودي كورب', date: 'غداً', time: '2:00 م', duration: '90 دقيقة', type: 'client', attendees: ['FM', 'NS'], location: 'عبر الإنترنت (Zoom)' },
      { title: 'جلسة تقييم الأداء الربعية', date: '18 يونيو 2026', time: '11:00 ص', duration: '120 دقيقة', type: 'internal', attendees: ['SQ', 'AA', 'KD'], location: 'مكتب المدير العام' },
      { title: 'ورشة عمل التخطيط الاستراتيجي', date: '20 يونيو 2026', time: '9:00 ص', duration: '180 دقيقة', type: 'strategic', attendees: ['FM', 'SQ', 'AA', 'KD', 'NS'], location: 'قاعة الاجتماعات الكبرى' },
    ];
    this.upcomingMeetings.set(seed);
    localStorage.setItem(this.UPCOMING_STORAGE_KEY, JSON.stringify(seed));
  }

  private setSeedPast() {
    const seed = [
      { title: 'اجتماع فريق المبيعات الأسبوعي', date: '10 يونيو 2026', status: 'completed', outcome: 'تمت مراجعة 12 صفقة وتحديد 3 أولويات للأسبوع القادم' },
      { title: 'عرض منتج لشركة الأمل', date: '8 يونيو 2026', status: 'completed', outcome: 'تم تقديم العرض وانتظار القرار خلال أسبوعين' },
    ];
    this.pastMeetings.set(seed);
    localStorage.setItem(this.PAST_STORAGE_KEY, JSON.stringify(seed));
  }

  openModal() {
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
    this.resetForm();
  }

  saveMeeting() {
    if (!this.newMeetingTitle || !this.newMeetingDate || !this.newMeetingTime) {
      this.toastService.warning('يرجى تعبئة الحقول الأساسية: عنوان الاجتماع، التاريخ، والوقت.');
      return;
    }

    const attendeesList = this.newMeetingAttendees
      ? this.newMeetingAttendees.split(',').map(a => a.trim().toUpperCase()).filter(a => a.length > 0)
      : ['ME'];

    const newMeeting = {
      title: this.newMeetingTitle,
      date: this.newMeetingDate,
      time: this.newMeetingTime,
      duration: this.newMeetingDuration || '60 دقيقة',
      type: this.newMeetingType,
      attendees: attendeesList,
      location: this.newMeetingLocation || 'مكتب الشركة'
    };

    // Prepend and save
    this.upcomingMeetings.update(meetings => {
      const updated = [newMeeting, ...meetings];
      localStorage.setItem(this.UPCOMING_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });

    this.toastService.success(`تم جدولة الاجتماع الجديد "${this.newMeetingTitle}" بنجاح!`, 'جدولة اجتماع');
    this.closeModal();
  }

  private resetForm() {
    this.newMeetingTitle = '';
    this.newMeetingDate = '';
    this.newMeetingTime = '';
    this.newMeetingDuration = '';
    this.newMeetingType = 'internal';
    this.newMeetingLocation = '';
    this.newMeetingAttendees = '';
  }

  onJoinMeeting(title: string) {
    this.toastService.info(`جاري الانضمام إلى الاجتماع الافتراضي: "${title}"...`, 'الانضمام للاجتماع');
  }
}
