import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { API_BASE_URL } from '../api.config';

@Injectable({
  providedIn: 'root'
})
export class ProfileService {
  private http = inject(HttpClient);
  private baseUrl = `${API_BASE_URL}/Profile`;

  getProfile(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}`).pipe(
      map(res => {
        if (res?.success && res.data) {
          return {
            employeeName: res.data.employeeName,
            tenantName: res.data.tenantName,
            completedTasks: res.data.completedTasks,
            totalTasks: res.data.totalTasks
          };
        }
        return null;
      })
    );
  }

  changePassword(data: { currentPassword: string; newPassword: string }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/change-password`, data);
  }
}
