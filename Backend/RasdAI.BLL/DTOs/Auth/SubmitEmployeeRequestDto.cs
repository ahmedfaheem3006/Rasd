using System.ComponentModel.DataAnnotations;

namespace RasdAI.BLL.DTOs.Auth;

public class SubmitEmployeeRequestDto
{
    [Required(ErrorMessage = "الاسم الكامل مطلوب")]
    [StringLength(200, ErrorMessage = "الاسم طويل جداً")]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "البريد الإلكتروني مطلوب")]
    [EmailAddress(ErrorMessage = "صيغة البريد الإلكتروني غير صحيحة")]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "القسم مطلوب")]
    [StringLength(100, ErrorMessage = "اسم القسم طويل جداً")]
    public string Department { get; set; } = string.Empty;

    [Required(ErrorMessage = "المسمى الوظيفي مطلوب")]
    [StringLength(100, ErrorMessage = "المسمى الوظيفي طويل جداً")]
    public string JobTitle { get; set; } = string.Empty;

    [Required(ErrorMessage = "الراتب الأساسي مطلوب")]
    [Range(0, double.MaxValue, ErrorMessage = "الراتب يجب أن يكون قيمة موجبة")]
    public decimal BaseSalary { get; set; }

    [Required(ErrorMessage = "كلمة المرور مطلوبة")]
    [MinLength(6, ErrorMessage = "كلمة المرور يجب ألا تقل عن 6 أحرف")]
    public string Password { get; set; } = string.Empty;
}
