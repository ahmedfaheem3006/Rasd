using System.ComponentModel.DataAnnotations;

namespace RasdAI.BLL.DTOs.EmployeeTask;

public class CreateEmployeeTaskDto
{
    [Required(ErrorMessage = "الموظف مطلوب")]
    public int EmployeeId { get; set; }

    [Required(ErrorMessage = "عنوان المهمة مطلوب")]
    [StringLength(300, ErrorMessage = "عنوان المهمة طويل جداً")]
    public string Title { get; set; } = string.Empty;

    [StringLength(2000, ErrorMessage = "التفاصيل طويلة جداً")]
    public string? Description { get; set; }

    [Required(ErrorMessage = "الأولوية مطلوبة")]
    public string Priority { get; set; } = "medium";

    public string Status { get; set; } = "Pending";

    public DateTime? Deadline { get; set; }
}
