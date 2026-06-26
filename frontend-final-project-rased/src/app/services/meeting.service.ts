import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api.config';

@Injectable({
  providedIn: 'root'
})
export class MeetingService {
  private http = inject(HttpClient);
  private baseUrl = `${API_BASE_URL}/Meetings`;

  getMeetings(): Observable<any> {
    return this.http.get<any>(this.baseUrl);
  }

  createMeeting(meeting: {
    title: string;
    date: string;
    time: string;
    duration: string;
    type: string;
    location: string;
    attendees?: string;
    organizer: string;
  }): Observable<any> {
    return this.http.post<any>(this.baseUrl, meeting);
  }
}
