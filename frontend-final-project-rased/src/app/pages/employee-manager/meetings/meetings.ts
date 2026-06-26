import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { I18nService } from '../../../services/i18n.service';
import { MeetingService } from '../../../services/meeting.service';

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
export class EmployeeManagerMeetings implements OnInit {

  i18n = inject(I18nService);
  meetingService = inject(MeetingService);
  isLoading = signal(true);
  isSaving = signal(false);
  upcomingMeetings = signal<Meeting[]>([]);
  pastMeetings = signal<PastMeeting[]>([]);

  ngOnInit() {
    this.loadMeetings();
  }

  private loadMeetings() {
    this.isLoading.set(true);
    this.meetingService.getMeetings().subscribe({
      next: (res) => {
        const data = res?.data ?? (Array.isArray(res) ? res : []);
        const all = Array.isArray(data) ? data : [];
        const now = new Date();
        const upcoming: Meeting[] = [];
        const past: PastMeeting[] = [];

        for (const m of all) {
          const mapped: Meeting = {
            id: m.id ?? Date.now(),
            title: m.title ?? '',
            date: m.date ?? '',
            time: m.time ?? '',
            duration: m.duration ?? '',
            type: m.type ?? 'internal',
            location: m.location ?? '',
            attendees: m.attendees ?? [],
            organizer: m.organizer ?? ''
          };
          upcoming.push(mapped);

          past.push({
            title: m.title ?? '',
            date: m.date ?? '',
            outcome: m.outcome ?? m.summary ?? '',
            participants: m.participants ?? m.attendees?.length ?? 0
          });
        }

        this.upcomingMeetings.set(upcoming);
        this.pastMeetings.set(past.slice(0, 3));
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }
export class EmployeeManagerMeetings {

  upcomingMeetings = signal<Meeting[]>([]);

  pastMeetings = signal<PastMeeting[]>([]);

  showModal = signal(false);

  // Form Fields
  newTitle = '';
  newDate = '';
  newTime = '';
  newDuration = '60';
  newType: 'internal' | 'client' | 'training' = 'internal';
  newLocation = '';
  newAttendeesStr = '';
  newOrganizer = '';

  openModal() { this.showModal.set(true); }

  closeModal() {
    this.showModal.set(false);
    this.resetForm();
  }

  saveMeeting() {
    if (!this.newTitle || !this.newDate || !this.newTime) return;
    this.isSaving.set(true);

    this.meetingService.createMeeting({
      title: this.newTitle,
      date: this.newDate,
      time: this.newTime,
      duration: `${this.newDuration} دقيقة`,
      type: this.newType,
      location: this.newLocation || 'قاعة الاجتماعات',
      attendees: this.newAttendeesStr,
      organizer: this.newOrganizer || ''
    }).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.loadMeetings();
        this.closeModal();
      },
      error: () => this.isSaving.set(false)
    });
  }

  private resetForm() {
    this.newTitle = '';
    this.newDate = '';
    this.newTime = '';
    this.newDuration = '60';
    this.newType = 'internal';
    this.newLocation = '';
    this.newAttendeesStr = '';
    this.newOrganizer = '';
  }
}
