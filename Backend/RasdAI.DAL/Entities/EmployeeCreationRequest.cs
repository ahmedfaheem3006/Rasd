using System;

namespace RasdAI.DAL.Entities;

public class EmployeeCreationRequest : ITenantEntity
{
    public int Id { get; set; }
    public Guid TenantId { get; set; }
    public int RequestedById { get; set; }
    public int? ApprovedById { get; set; }

    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
    public string JobTitle { get; set; } = string.Empty;
    public decimal BaseSalary { get; set; }
    public string PasswordHash { get; set; } = string.Empty;
    public string Status { get; set; } = "PendingOwnerApproval";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ReviewedAt { get; set; }

    public Tenant Tenant { get; set; } = null!;
    public User RequestedBy { get; set; } = null!;
    public User? ApprovedBy { get; set; }
}
