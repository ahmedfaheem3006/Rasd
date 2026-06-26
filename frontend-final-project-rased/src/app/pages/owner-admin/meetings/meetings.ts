import { Component, signal, inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../../services/toast.service';
import { I18nService } from '../../../services/i18n.service';
import { MeetingService, MeetingSchedule } from '../../../services/meeting.service';

@Component({
  selector: 'app-meetings',
  imports: [CommonModule, FormsModule],
  templateUrl: './meetings.html',
  styleUrl: './meetings.css'
})
export class Meetings implements OnInit, OnDestroy {
  private toastService = inject(ToastService);
  public i18n = inject(I18nService);
  private meetingService = inject(MeetingService);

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
  newMeetingLink = '';

  ngOnInit() {
    this.loadMeetings();
  }

  loadMeetings() {
    this.meetingService.getMeetings().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          const now = new Date();
          now.setHours(0, 0, 0, 0);

          const upcomingList: any[] = [];
          const pastList: any[] = [];

          res.data.forEach((m: MeetingSchedule) => {
            const mDate = m.meetingDate ? new Date(m.meetingDate) : new Date();
            const attendeesArray = m.attendees 
              ? m.attendees.split(',').map(a => a.trim().toUpperCase()).filter(a => a.length > 0)
              : ['ME'];

            const formattedMeeting = {
              id: m.id,
              title: m.title,
              date: m.meetingDate ? this.formatDateLabel(m.meetingDate) : '',
              time: m.meetingTime,
              duration: m.duration,
              type: m.meetingType,
              location: m.location,
              attendees: attendeesArray,
              link: m.virtualLink,
              outcome: this.i18n.isRtl() 
                ? 'تم إكمال الاجتماع بنجاح' 
                : 'Meeting completed successfully'
            };

            if (mDate < now) {
              pastList.push(formattedMeeting);
            } else {
              upcomingList.push(formattedMeeting);
            }
          });

          this.upcomingMeetings.set(upcomingList);
          this.pastMeetings.set(pastList);
        }
      },
      error: (err) => {
        console.error('Error fetching meetings:', err);
        const msg = this.i18n.isRtl() ? 'حدث خطأ أثناء تحميل الاجتماعات.' : 'An error occurred while loading meetings.';
        this.toastService.error(msg, this.i18n.isRtl() ? 'خطأ' : 'Error');
      }
    });
  }

  formatDateLabel(dateStr: string | Date): string {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);

    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);

    const isSameDay = (d1: Date, d2: Date) =>
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate();

    if (isSameDay(d, today)) {
      return this.i18n.isRtl() ? 'اليوم' : 'Today';
    } else if (isSameDay(d, tomorrow)) {
      return this.i18n.isRtl() ? 'غداً' : 'Tomorrow';
    }

    if (this.i18n.isRtl()) {
      const monthsAr = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
      return `${d.getDate()} ${monthsAr[d.getMonth()]} ${d.getFullYear()}`;
    } else {
      const monthsEn = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      return `${monthsEn[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
    }
  }

  openModal() {
    this.showModal.set(true);
    document.body.classList.add('modal-open');
  }

  closeModal() {
    this.showModal.set(false);
    document.body.classList.remove('modal-open');
    this.resetForm();
  }

  ngOnDestroy() {
    document.body.classList.remove('modal-open');
  }

  saveMeeting() {
    if (!this.newMeetingTitle || !this.newMeetingDate || !this.newMeetingTime) {
      const msg = this.i18n.isRtl()
        ? 'يرجى تعبئة الحقول الأساسية: عنوان الاجتماع، التاريخ، والوقت.'
        : 'Please fill in the essential fields: Meeting Title, Date, and Time.';
      const title = this.i18n.isRtl() ? 'تنبيه' : 'Warning';
      this.toastService.warning(msg, title);
      return;
    }

    // Prepare payload
    const payload: Partial<MeetingSchedule> = {
      title: this.newMeetingTitle,
      meetingDate: this.newMeetingDate, // date picker output format YYYY-MM-DD
      meetingTime: this.newMeetingTime,
      duration: this.newMeetingDuration || (this.i18n.isRtl() ? '60 دقيقة' : '60 minutes'),
      meetingType: this.newMeetingType,
      location: this.newMeetingLocation || (this.i18n.isRtl() ? 'مكتب الشركة' : 'Company Office'),
      attendees: this.newMeetingAttendees || 'ME',
      virtualLink: this.newMeetingLink
    };

    this.meetingService.createMeeting(payload).subscribe({
      next: (res) => {
        if (res.success) {
          const successMsg = this.i18n.isRtl()
            ? `تم جدولة الاجتماع الجديد "${this.newMeetingTitle}" بنجاح!`
            : `New meeting "${this.newMeetingTitle}" has been scheduled successfully!`;
          const successTitle = this.i18n.isRtl() ? 'جدولة اجتماع' : 'Schedule Meeting';
          this.toastService.success(successMsg, successTitle);
          this.closeModal();
          this.loadMeetings(); // Refresh list from backend
        }
      },
      error: (err) => {
        console.error('Error creating meeting:', err);
        const errMsg = this.i18n.isRtl() ? 'حدث خطأ أثناء جدولة الاجتماع' : 'An error occurred while scheduling the meeting';
        this.toastService.error(errMsg, this.i18n.isRtl() ? 'خطأ' : 'Error');
      }
    });
  }

  deleteMeeting(id: number | undefined, event: Event) {
    if (!id) return;
    event.stopPropagation();

    const confirmMsg = this.i18n.isRtl()
      ? 'هل أنت متأكد من رغبتك في إلغاء هذا الاجتماع؟'
      : 'Are you sure you want to cancel this meeting?';

    if (confirm(confirmMsg)) {
      this.meetingService.deleteMeeting(id).subscribe({
        next: (res) => {
          if (res.success) {
            const successMsg = this.i18n.isRtl() ? 'تم إلغاء الاجتماع بنجاح' : 'Meeting cancelled successfully';
            this.toastService.success(successMsg, this.i18n.isRtl() ? 'إلغاء اجتماع' : 'Cancel Meeting');
            this.loadMeetings(); // Refresh list
          }
        },
        error: (err) => {
          console.error('Error cancelling meeting:', err);
          const errMsg = this.i18n.isRtl() ? 'حدث خطأ أثناء إلغاء الاجتماع' : 'An error occurred while cancelling the meeting';
          this.toastService.error(errMsg, this.i18n.isRtl() ? 'خطأ' : 'Error');
        }
      });
    }
  }

  private resetForm() {
    this.newMeetingTitle = '';
    this.newMeetingDate = '';
    this.newMeetingTime = '';
    this.newMeetingDuration = '';
    this.newMeetingType = 'internal';
    this.newMeetingLocation = '';
    this.newMeetingAttendees = '';
    this.newMeetingLink = '';
  }

  onJoinMeeting(link: string) {
    if (link) {
      window.open(link, '_blank');
    } else {
      const msg = this.i18n.isRtl() ? 'لا يوجد رابط متاح لهذا الاجتماع.' : 'No link available for this meeting.';
      const title = this.i18n.isRtl() ? 'رابط الاجتماع' : 'Meeting Link';
      this.toastService.warning(msg, title);
    }
  }
}
