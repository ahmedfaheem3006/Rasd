using System.ComponentModel.DataAnnotations;

namespace RasdAI.BLL.DTOs.EmployeeTask;

public class UpdateEmployeeTaskDeadlineDto
{
    [Required(ErrorMessage = "الموعد النهائي مطلوب")]
    public DateTime Deadline { get; set; }
}
