import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SystemAdminService {
  private http = inject(HttpClient);
  private baseUrl = 'http://localhost:5092/api/SystemAdmin';

  getTenants(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/tenants`);
  }

  createTenant(tenant: {
    companyName: string;
    ownerFullName: string;
    ownerEmail: string;
    ownerPassword?: string;
    price: number;
    aiLimit: number;
  }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/tenants`, tenant);
  }

  updateTenantStatus(id: string, isActive: boolean): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/tenants/${id}/status`, { isActive });
  }

  updateTenantPricing(id: string, payload: { price: number; aiLimit: number }): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/tenants/${id}/pricing`, payload);
  }
}
