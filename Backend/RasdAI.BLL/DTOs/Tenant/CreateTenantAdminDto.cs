using System.ComponentModel.DataAnnotations;

namespace RasdAI.BLL.DTOs.Tenant;

public class CreateTenantAdminDto : CreateTenantDto
{
    [Required(ErrorMessage = "سعر الاشتراك مطلوب")]
    [Range(0, double.MaxValue, ErrorMessage = "سعر الاشتراك لا يمكن أن يكون سالباً")]
    public decimal Price { get; set; }

    [Required(ErrorMessage = "حد استهلاك الذكاء الاصطناعي مطلوب")]
    [Range(0, int.MaxValue, ErrorMessage = "حد استهلاك الذكاء الاصطناعي لا يمكن أن يكون سالباً")]
    public int AiLimit { get; set; }
}
