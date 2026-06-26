import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api.config';

@Injectable({
  providedIn: 'root'
})
export class LeaveService {
  private http = inject(HttpClient);
  private baseUrl = 'http://localhost:5092/api/LeaveRequests';

  getLeaveRequests(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}`);
  }

  getLeaveRequestById(id: number): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/${id}`);
  }

  createLeaveRequest(dto: {
    employeeId: number;
    roleId: number;
    leaveType: string;
    startDate: string;
    endDate: string;
    reason?: string;
  }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}`, dto);
  }

  updateLeaveRequest(id: number, dto: {
    leaveType: string;
    startDate: string;
    endDate: string;
    reason?: string;
  }): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/${id}`, dto);
  }

  deleteLeaveRequest(id: number): Observable<any> {
    return this.http.delete<any>(`${this.baseUrl}/${id}`);
  }

  approveLeaveRequest(id: number): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/${id}/approve`, {});
  }

  rejectLeaveRequest(id: number, rejectionReason?: string): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/${id}/reject`, { rejectionReason });
  }
}
