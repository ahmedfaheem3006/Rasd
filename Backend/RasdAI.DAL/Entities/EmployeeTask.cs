using System;

namespace RasdAI.DAL.Entities;

public class EmployeeTask : ITenantEntity
{
    public int Id { get; set; }
    public Guid TenantId { get; set; }
    public int EmployeeId { get; set; }
    public int ManagerId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string Priority { get; set; } = "medium";
    public string Status { get; set; } = "Pending";
    public DateTime? Deadline { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Tenant Tenant { get; set; } = null!;
    public User Employee { get; set; } = null!;
    public User Manager { get; set; } = null!;
}
