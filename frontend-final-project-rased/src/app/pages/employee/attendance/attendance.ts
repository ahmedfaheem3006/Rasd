import { Component, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AttendanceService } from '../../../services/attendance.service';

interface AttendanceRecord {
  id: number;
  employeeId: number;
  date: string;
  clockInTime: string | null;
  clockOutTime: string | null;
  attendanceStatus: string;
  departureStatus: string | null;
}

@Component({
  selector: 'app-employee-attendance',
  imports: [CommonModule],
  templateUrl: './attendance.html',
  styleUrl: './attendance.css'
})
export class EmployeeAttendance implements OnInit {
  private attendanceService = inject(AttendanceService);

  isLoading = signal(true);
  records = signal<AttendanceRecord[]>([]);
  isMonthModalOpen: boolean = false;
  currentMonthRecords: any[] = [];

  stats = computed(() => {
    const all = this.records();
    return [
      { title: 'أيام الحضور', value: all.filter(r => r.attendanceStatus === 'حاضر' || r.attendanceStatus === 'متأخر').length.toString(), color: 'success', icon: 'check' },
      { title: 'أيام الغياب', value: all.filter(r => r.attendanceStatus === 'غائب').length.toString(), color: 'danger', icon: 'x' },
      { title: 'التأخيرات', value: all.filter(r => r.attendanceStatus === 'متأخر').length.toString(), color: 'warning', icon: 'clock' },
      { title: 'ساعات العمل الإضافي', value: all.filter(r => r.departureStatus === 'وقت إضافي').length.toString(), color: 'info', icon: 'overtime' },
    ];
  });

  todayRecord = computed<AttendanceRecord | null>(() => {
    const today = new Date().toISOString().split('T')[0];
    return this.records().find(r => r.date === today) ?? null;
  });

  isTodayAbsentOrClosed = computed(() => {
    const rec = this.todayRecord();
    return rec?.attendanceStatus === 'غائب';
  });

  canClockIn = computed(() => {
    if (this.todayRecord()) return false;
    const hour = new Date().getHours();
    return hour >= 7 && hour < 17;
  });

  canClockOut = computed(() => {
    const rec = this.todayRecord();
    return !!rec && !rec.clockOutTime;
  });

  todayStatusLabel = computed(() => {
    const rec = this.todayRecord();
    if (!rec) return { text: '--', badge: 'muted' };
    if (rec.attendanceStatus === 'حاضر') return { text: 'حاضر', badge: 'success' };
    if (rec.attendanceStatus === 'متأخر') return { text: 'متأخر', badge: 'warning' };
    if (rec.attendanceStatus === 'غائب') return { text: 'غائب', badge: 'danger' };
    return { text: rec.attendanceStatus, badge: 'muted' };
  });

  todayStatusText = computed(() => {
    if (this.isTodayAbsentOrClosed()) return '';
    if (this.todayRecord()) {
      if (!this.canClockOut()) return 'تم الانصراف';
      return 'تسجيل انصراف';
    }
    if (!this.canClockIn()) return 'تسجيل حضور (متاح من 7 صباحاً)';
    return 'تسجيل حضور';
  });

  allRecords = computed(() => this.records());

  ngOnInit() {
    this.loadHistory();
  }

  private loadHistory() {
    this.isLoading.set(true);
    this.attendanceService.getMyHistory().subscribe({
      next: (res) => {
        if (res?.success && res.data) {
          this.records.set(res.data);
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  clockIn() {
    this.attendanceService.clockIn().subscribe({
      next: () => this.loadHistory(),
      error: (err) => alert(err.error?.message || 'حدث خطأ أثناء تسجيل الحضور')
    });
  }

  clockOut() {
    this.attendanceService.clockOut().subscribe({
      next: () => this.loadHistory(),
      error: (err) => alert(err.error?.message || 'حدث خطأ أثناء تسجيل الانصراف')
    });
  }

  openMonthModal() {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    this.currentMonthRecords = this.records().filter(record => {
      const d = new Date(record.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });
    this.isMonthModalOpen = true;
  }

  closeMonthModal() {
    this.isMonthModalOpen = false;
  }

  formatDate(d: string): string {
    if (!d) return '';
    const date = new Date(d + 'T00:00:00');
    return date.toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' });
  }

  formatTime(d: string | null): string {
    return d ?? '--:--';
  }

  formatHours(clockIn: string | null, clockOut: string | null): string {
    if (!clockIn || !clockOut) return '--:--';
    const [inH, inM] = clockIn.split(':').map(Number);
    const [outH, outM] = clockOut.split(':').map(Number);
    const totalIn = inH * 60 + inM;
    const totalOut = outH * 60 + outM;
    const diff = totalOut >= totalIn ? totalOut - totalIn : totalOut + 1440 - totalIn;
    return `${Math.floor(diff / 60)}:${(diff % 60).toString().padStart(2, '0')}`;
  }

  dayName(d: string): string {
    const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    return days[new Date(d).getDay()];
  }

  computeStatus(record: AttendanceRecord): { text: string; badge: string } {
    const a = record.attendanceStatus;
    const d = record.departureStatus ?? '';

    if (a === 'عطلة') return { text: 'عطلة', badge: 'muted' };
    if (a === 'غائب') return { text: 'غائب', badge: 'danger' };
    if (d === 'وقت إضافي') return { text: 'إضافي', badge: 'info' };
    if (a === 'حاضر' && d === 'في ميعاده') return { text: 'حاضر', badge: 'success' };
    if (a === 'متأخر' && d === 'في ميعاده') return { text: 'تأخر', badge: 'warning' };
    if (a === 'حاضر' && d === 'انصرف بدري') return { text: 'استأذن بدري', badge: 'warning' };
    if (a === 'متأخر') return { text: 'متأخر', badge: 'warning' };
    if (a === 'حاضر') return { text: 'حاضر', badge: 'success' };
    return { text: a || '--', badge: 'muted' };
  }


}
