import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api.config';

@Injectable({
  providedIn: 'root'
})
export class AttendanceService {
  private http = inject(HttpClient);
  private baseUrl = `${API_BASE_URL}/Attendance`;

  getAttendanceRecords(date?: string): Observable<any> {
    const params = date ? `?date=${encodeURIComponent(date)}` : '';
    return this.http.get<any>(`${this.baseUrl}${params}`);
  }

  getAttendanceStats(date?: string): Observable<any> {
    const params = date ? `?date=${encodeURIComponent(date)}` : '';
    return this.http.get<any>(`${this.baseUrl}/stats${params}`);
  }

  clockIn(): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/clock-in`, {});
  }

  clockOut(): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/clock-out`, {});
  }

  getMyHistory(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/my-history`);
  }

  getMyTeamWeeklySummary(date?: string): Observable<any> {
    const params = date ? `?date=${encodeURIComponent(date)}` : '';
    return this.http.get<any>(`${this.baseUrl}/my-team/weekly-summary${params}`);
  }

  getMyTeamTodayLog(date?: string): Observable<any> {
    const params = date ? `?date=${encodeURIComponent(date)}` : '';
    return this.http.get<any>(`${this.baseUrl}/my-team/today${params}`);
  }
}
