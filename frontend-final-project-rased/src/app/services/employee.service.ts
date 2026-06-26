import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api.config';

@Injectable({
  providedIn: 'root'
})
export class EmployeeService {
  private http = inject(HttpClient);
  private baseUrl = `${API_BASE_URL}/Employees`;

  submitEmployeeRequest(data: {
    fullName: string;
    email: string;
    department: string;
    jobTitle: string;
    baseSalary: number;
    password: string;
  }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/requests`, data);
  }

  getPendingRequests(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/requests/pending`);
  }

  approveRequest(id: number): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/requests/${id}/approve`, {});
  }

  rejectRequest(id: number): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/requests/${id}/reject`, {});
  }
}
