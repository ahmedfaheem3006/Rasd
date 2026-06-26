using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RasdAI.BLL;
using RasdAI.BLL.DTOs.EmployeeTask;
using RasdAI.DAL;

namespace RasdAI.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Employee")]
public class TasksController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly TenantContext _tenantContext;

    public TasksController(AppDbContext context, TenantContext tenantContext)
    {
        _context = context;
        _tenantContext = tenantContext;
    }

    [HttpGet("my-tasks")]
    public async Task<IActionResult> GetMyTasks()
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                          ?? User.FindFirst("id")?.Value;

        if (string.IsNullOrEmpty(userIdClaim))
            return Unauthorized(new { success = false, message = "معرف المستخدم غير موجود في التوكن" });

        if (!int.TryParse(userIdClaim, out var loggedInEmployeeId))
            return BadRequest(new { success = false, message = "تنسيق معرف المستخدم غير صالح في التوكن" });

        if (_tenantContext.TenantId == null)
            return BadRequest(new { success = false, message = "معرف الشركة غير متوفر" });

        var tasks = await _context.EmployeeTasks
            .Where(t => t.EmployeeId == loggedInEmployeeId && t.TenantId == _tenantContext.TenantId.Value)
            .ToListAsync();

        var now = DateTime.UtcNow;
        foreach (var task in tasks.Where(t => t.Status != "Completed"))
        {
            if (task.Deadline < now)
                task.Status = "Delayed";
        }
        await _context.SaveChangesAsync();

        var orderedTasks = tasks
            .OrderBy(t => t.Priority == "high" ? 1 : t.Priority == "medium" ? 2 : 3)
            .Select(t => new EmployeeTaskDto
            {
                Id = t.Id,
                EmployeeId = t.EmployeeId,
                Title = t.Title,
                Description = t.Description,
                Priority = t.Priority,
                Status = t.Status,
                Deadline = t.Deadline,
                CreatedAt = t.CreatedAt
            })
            .ToList();

        return Ok(new { success = true, data = orderedTasks });
    }

    [HttpPut("{id}/complete")]
    public async Task<IActionResult> CompleteTask(int id)
    {
        if (_tenantContext.TenantId == null)
            return BadRequest(new { success = false, message = "معرف الشركة غير متوفر" });

        var task = await _context.EmployeeTasks
            .FirstOrDefaultAsync(t => t.Id == id && t.TenantId == _tenantContext.TenantId.Value);

        if (task == null)
            return NotFound(new { success = false, message = "المهمة غير موجودة" });

        task.Status = "Completed";
        await _context.SaveChangesAsync();

        return Ok(new { success = true, message = "تم إكمال المهمة بنجاح" });
    }
}
