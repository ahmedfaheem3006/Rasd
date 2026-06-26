import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api.config';

@Injectable({
  providedIn: 'root'
})
export class EmployeeTaskService {
  private http = inject(HttpClient);
  private baseUrl = `${API_BASE_URL}/EmployeeTasks`;

  getMyTeamTasks(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/my-team-tasks`);
  }

  createTask(task: {
    employeeId: number;
    title: string;
    description?: string;
    priority: string;
    status?: string;
    deadline?: string;
  }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/create`, task);
  }

  updateTaskStatus(taskId: number, status: string): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/${taskId}/status`, { status });
  }

  deleteTask(taskId: number): Observable<any> {
    return this.http.delete<any>(`${this.baseUrl}/${taskId}`);
  }

  updateTaskDeadline(taskId: number, deadline: string): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/${taskId}/deadline`, { deadline });
  }
}
