using System;

namespace RasdAI.DAL.Entities;

public class EmployeesAttendance : ITenantEntity
{
    public int Id { get; set; }
    public Guid TenantId { get; set; }
    public int EmployeeId { get; set; }
    public DateTime Date { get; set; }
    public DateTime? ClockInTime { get; set; }
    public DateTime? ClockOutTime { get; set; }
    public string AttendanceStatus { get; set; } = string.Empty;
    public string DepartureStatus { get; set; } = string.Empty;

    public Tenant Tenant { get; set; } = null!;
    public User Employee { get; set; } = null!;
}
