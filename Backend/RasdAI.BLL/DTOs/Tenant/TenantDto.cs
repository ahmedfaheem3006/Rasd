using System;

namespace RasdAI.BLL.DTOs.Tenant;

public class TenantDto
{
    public Guid TenantId { get; set; }
    public string Name { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public bool IsActive { get; set; }
    public decimal Price { get; set; }
    public int AiLimit { get; set; }
}
