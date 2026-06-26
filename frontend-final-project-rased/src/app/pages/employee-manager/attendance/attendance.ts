import { Component, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { I18nService } from '../../../services/i18n.service';
import { AttendanceService } from '../../../services/attendance.service';
import jsPDF from 'jspdf';
// @ts-ignore
import ArabicReshaper from 'arabic-reshaper';

interface AttendanceRecord {
  id: number;
  employee: string;
  avatar: string;
  role: string;
  checkIn: string;
  status: 'present' | 'late' | 'absent';
}

interface AttendanceStat {
  label: string;
  value: number | string;
  color: string;
  icon: string;
}

interface WeeklyDay {
  day: string;
  rate: number;
}

@Component({
  selector: 'app-employee-manager-attendance',
  imports: [CommonModule, FormsModule],
  templateUrl: './attendance.html',
  styleUrl: './attendance.css'
})
export class EmployeeManagerAttendance implements OnInit {

  i18n = inject(I18nService);
  attendanceService = inject(AttendanceService);
  isLoading = signal(true);
  todayStr = new Date().toISOString().split('T')[0];
  activeFilter = signal<'all' | 'present' | 'late' | 'absent'>('all');

  allRecords = signal<AttendanceRecord[]>([]);
  weeklySummary = signal<any>(null);
  weeklyChartData = signal<WeeklyDay[]>([]);

  ngOnInit() {
    this.loadAttendance();
  }

  private loadAttendance() {
    this.isLoading.set(true);

    this.attendanceService.getMyTeamWeeklySummary(this.todayStr).subscribe({
      next: (res) => {
        const d = res?.data;
        if (d) {
          this.weeklySummary.set(d);
          this.weeklyChartData.set(
            (d.dailyBreakdown ?? []).map((bd: any) => ({
              day: bd.dayArabic,
              rate: bd.rate
            }))
          );
        }
      },
      error: () => {}
    });

    this.attendanceService.getMyTeamTodayLog(this.todayStr).subscribe({
      next: (res) => {
        const data = res?.data ?? [];
        this.allRecords.set(Array.isArray(data) ? data.map((r: any, i: number) => ({
          id: r.employeeId ?? i,
          employee: r.employeeName ?? '',
          avatar: this.getInitials(r.employeeName ?? ''),
          role: '',
          checkIn: r.checkIn ?? '',
          status: (r.statusKey ?? 'absent').toLowerCase()
        })) : []);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  private getInitials(name: string): string {
    if (!name) return 'EM';
    const parts = name.trim().split(/\s+/);
    return parts.length >= 2 ? parts[0][0] + parts[1][0] : name[0];
  }

  filteredRecords = computed(() => {
    const f = this.activeFilter();
    if (f === 'all') return this.allRecords();
    return this.allRecords().filter(r => r.status === f);
  });

  stats = computed((): AttendanceStat[] => {
    const ws = this.weeklySummary();
    const all = this.allRecords();
    const present = all.filter(r => r.status === 'present').length;
    const late = all.filter(r => r.status === 'late').length;
    const absent = all.filter(r => r.status === 'absent').length;
    const weeklyPct = ws?.attendancePercentage ?? 0;
    return [
      { label: this.i18n.t('attendance.stats.rate'), value: `${weeklyPct}%`, color: 'primary', icon: 'chart' },
      { label: this.i18n.t('attendance.stats.present'), value: present, color: 'success', icon: 'check' },
      { label: this.i18n.t('attendance.stats.late'), value: late, color: 'warning', icon: 'clock' },
      { label: this.i18n.t('attendance.stats.absent'), value: absent, color: 'danger', icon: 'x' },
    ];
  });

  weeklyData = computed(() => this.weeklyChartData());

  onDateChange(value: string) {
    this.todayStr = value;
    this.loadAttendance();
  }

  setFilter(f: 'all' | 'present' | 'late' | 'absent') {
    this.activeFilter.set(f);
  }

  getStatusLabel(status: string): string {
    const map: Record<string, string> = {
      present: this.i18n.t('attendance.status.present'),
      late: this.i18n.t('attendance.status.late'),
      absent: this.i18n.t('attendance.status.absent')
    };
    return map[status] || status;
  }

  getBarHeight(rate: number): string {
    return `${Math.round(Math.min(rate, 100) / 100 * 120)}px`;
  }

  private getRemarkLabel(status: string): string {
    const map: Record<string, string> = {
      present: this.i18n.t('attendance.remark.on_time'),
      late: this.i18n.t('attendance.remark.late'),
      absent: this.i18n.t('attendance.remark.no_permission')
    };
    return map[status] || status;
  }

  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  private rtl(text: string): string {
    if (!/[\u0600-\u06FF]/.test(text)) return text;
    try {
      const reshaped = ArabicReshaper.convertArabic(text);
      return reshaped.split('').reverse().join('');
    } catch {
      return text.split('').reverse().join('');
    }
  }

  async exportToPDF() {
    const isAr = this.i18n.currentLang() === 'ar';
    const pdf = new jsPDF('p', 'mm', 'a4');

    try {
      const resp = await fetch('/fonts/Amiri-Regular.ttf');
      const buf = await resp.arrayBuffer();
      const b64 = this.arrayBufferToBase64(buf);
      pdf.addFileToVFS('Amiri-Regular.ttf', b64);
      pdf.addFont('Amiri-Regular.ttf', 'Amiri', 'normal', undefined, 'Identity-H');
      pdf.setFont('Amiri');
    } catch {
      console.warn('Amiri font unavailable, using default');
    }

    const pageW = 210;
    const margin = 20;
    const contentW = pageW - 2 * margin;
    const centerX = pageW / 2;
    let y = 20 as number;

    // Title
    pdf.setFontSize(22);
    pdf.setTextColor(30, 30, 30);
    const title = isAr ? 'تقرير الحضور اليومي' : 'Daily Attendance Report';
    pdf.text(isAr ? this.rtl(title) : title, centerX, y, { align: 'center' });

    // Date
    y += 10;
    pdf.setFontSize(12);
    pdf.setTextColor(100, 100, 100);
    if (isAr) {
      pdf.text(this.rtl(`التاريخ: ${this.todayStr}`), centerX, y, { align: 'center' });
    } else {
      pdf.text(`Date: ${this.todayStr}`, centerX, y, { align: 'center' });
    }

    // Separator
    y += 7;
    pdf.setDrawColor(200, 200, 200);
    pdf.setLineWidth(0.5);
    pdf.line(margin, y, pageW - margin, y);

    // Stats summary
    y += 10;
    pdf.setFontSize(10);
    pdf.setTextColor(80, 80, 80);
    const s = this.stats();
    const statParts = s.map(st => `${st.label}: ${st.value}`);
    const statLine = statParts.join('    ');
    pdf.text(isAr ? this.rtl(statLine) : statLine, centerX, y, { align: 'center' });

    // Table
    y += 14;
    const colX = [margin, margin + 60, margin + 108, margin + 138];
    const colW = [60, 48, 30, 32];
    const headers = isAr
      ? ['الموظف', 'الحالة', 'تسجيل الدخول', 'ملاحظات']
      : ['Employee', 'Status', 'Check-in', 'Remark'];

    // Header row
    const hdrY = y;
    pdf.setFontSize(10);
    pdf.setTextColor(255, 255, 255);
    pdf.setFillColor(67, 24, 255);
    pdf.rect(margin, hdrY - 5, contentW, 8, 'F');
    for (let i = 0; i < headers.length; i++) {
      const str = isAr ? this.rtl(headers[i]) : headers[i];
      const cx = colX[i] + colW[i] / 2;
      pdf.text(str, cx, hdrY, { align: 'center' });
    }

    // Data rows
    y += 14;
    pdf.setTextColor(50, 50, 50);
    pdf.setFontSize(9);

    for (const rec of this.filteredRecords()) {
      if (y > 280) {
        pdf.addPage();
        y = 20;
        try { pdf.setFont('Amiri'); } catch {}
      }

      const name = isAr ? this.rtl(rec.employee) : rec.employee;
      const status = isAr ? this.rtl(this.getStatusLabel(rec.status)) : this.getStatusLabel(rec.status);
      const checkin = rec.checkIn || '—';
      const remark = isAr ? this.rtl(this.getRemarkLabel(rec.status)) : this.getRemarkLabel(rec.status);

      const rowData = [name, status, checkin, remark];

      pdf.setFontSize(9);
      for (let i = 0; i < rowData.length; i++) {
        pdf.text(String(rowData[i]), colX[i] + 2, y);
      }

      pdf.setDrawColor(230, 230, 230);
      pdf.setLineWidth(0.3);
      pdf.line(margin, y + 2, pageW - margin, y + 2);
      y += 8;
    }

    // Footer
    pdf.setFontSize(8);
    pdf.setTextColor(150, 150, 150);
    pdf.text(
      isAr ? this.rtl('هذا التقرير سري ومخصص للاستخدام الداخلي - رصد') : 'Confidential — For internal use only — RASD',
      centerX, 290, { align: 'center' }
    );

    pdf.save(`attendance-report-${this.todayStr}.pdf`);
  }
}
