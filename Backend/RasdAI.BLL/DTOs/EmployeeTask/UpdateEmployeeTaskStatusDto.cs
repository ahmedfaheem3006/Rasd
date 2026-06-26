using System.ComponentModel.DataAnnotations;

namespace RasdAI.BLL.DTOs.EmployeeTask;

public class UpdateEmployeeTaskStatusDto
{
    [Required(ErrorMessage = "الحالة الجديدة مطلوبة")]
    public string Status { get; set; } = string.Empty;
}
