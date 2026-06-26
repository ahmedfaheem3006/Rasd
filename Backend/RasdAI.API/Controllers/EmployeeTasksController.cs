using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RasdAI.BLL;
using RasdAI.BLL.DTOs.EmployeeTask;
using RasdAI.BLL.Interfaces;

namespace RasdAI.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "EmployeeManager,Owner")]
public class EmployeeTasksController : ControllerBase
{
    private readonly IEmployeeTaskService _employeeTaskService;
    private readonly TenantContext _tenantContext;

    public EmployeeTasksController(IEmployeeTaskService employeeTaskService, TenantContext tenantContext)
    {
        _employeeTaskService = employeeTaskService;
        _tenantContext = tenantContext;
    }

    [HttpGet]
    public async Task<IActionResult> GetEmployeeTasks()
    {
        if (_tenantContext.TenantId == null)
            return BadRequest(new { success = false, message = "معرف الشركة غير متوفر في السياق" });

        var managerIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(managerIdClaim, out var managerId))
            return BadRequest(new { success = false, message = "معرف المستخدم غير صالح" });

        var result = await _employeeTaskService.GetEmployeeTasksAsync(_tenantContext.TenantId.Value, managerId);
        return Ok(new { success = true, data = result });
    }

    [HttpGet("my-team-tasks")]
    [Authorize(Roles = "EmployeeManager")]
    public async Task<IActionResult> GetMyTeamTasks()
    {
        var managerIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(managerIdClaim, out var managerId))
            return BadRequest(new { success = false, message = "معرف المستخدم غير صالح" });

        var tasks = await _employeeTaskService.GetMyTeamTasksAsync(managerId, _tenantContext.TenantId!.Value);
        return Ok(new { success = true, data = tasks });
    }

    [HttpPut("{id}/status")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateEmployeeTaskStatusDto dto)
    {
        if (_tenantContext.TenantId == null)
            return BadRequest(new { success = false, message = "معرف الشركة غير متوفر في السياق" });

        var success = await _employeeTaskService.UpdateTaskStatusAsync(id, dto.Status, _tenantContext.TenantId.Value);
        if (!success)
            return NotFound(new { success = false, message = "المهمة غير موجودة" });

        return Ok(new { success = true, message = "تم تحديث حالة المهمة" });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        if (_tenantContext.TenantId == null)
            return BadRequest(new { success = false, message = "معرف الشركة غير متوفر في السياق" });

        var success = await _employeeTaskService.DeleteEmployeeTaskAsync(id, _tenantContext.TenantId.Value);
        if (!success)
            return NotFound(new { success = false, message = "المهمة غير موجودة" });

        return Ok(new { success = true, message = "تم حذف المهمة بنجاح" });
    }

    [HttpPut("{id}/deadline")]
    public async Task<IActionResult> UpdateDeadline(int id, [FromBody] UpdateEmployeeTaskDeadlineDto dto)
    {
        if (_tenantContext.TenantId == null)
            return BadRequest(new { success = false, message = "معرف الشركة غير متوفر في السياق" });

        if (dto.Deadline == default)
            return BadRequest(new { success = false, message = "الموعد النهائي غير صالح" });

        var success = await _employeeTaskService.UpdateTaskDeadlineAsync(id, dto.Deadline, _tenantContext.TenantId.Value);
        if (!success)
            return NotFound(new { success = false, message = "المهمة غير موجودة" });

        return Ok(new { success = true, message = "تم تحديث الموعد النهائي بنجاح" });
    }

    [HttpPost("create")]
    [Authorize(Roles = "EmployeeManager,Owner")]
    public async Task<IActionResult> Create([FromBody] CreateEmployeeTaskDto dto)
    {
        if (_tenantContext.TenantId == null)
            return BadRequest(new { success = false, message = "معرف الشركة غير متوفر في السياق" });

        var managerIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(managerIdClaim, out var managerId))
            return BadRequest(new { success = false, message = "معرف المستخدم غير صالح" });

        try
        {
            var result = await _employeeTaskService.CreateEmployeeTaskAsync(dto, _tenantContext.TenantId.Value, managerId);
            return Ok(new { success = true, message = "تم إنشاء المهمة بنجاح", data = result });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
    }
}
