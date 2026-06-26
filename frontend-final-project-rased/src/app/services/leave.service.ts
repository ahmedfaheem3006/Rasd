import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api.config';

@Injectable({
  providedIn: 'root'
})
export class LeaveService {
  private http = inject(HttpClient);
  private baseUrl = `${API_BASE_URL}/LeaveRequests`;

  getLeaveRequests(): Observable<any> {
    return this.http.get<any>(this.baseUrl);
  }

  createLeaveRequest(request: { employeeId: number; leaveType: string; startDate: string; endDate: string; reason?: string }): Observable<any> {
    return this.http.post<any>(this.baseUrl, request);
  }

  approveLeaveRequest(id: number): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/${id}/approve`, {});
  }

  rejectLeaveRequest(id: number): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/${id}/reject`, {});
  }
}
