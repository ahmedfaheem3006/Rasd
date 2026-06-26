using System;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RasdAI.BLL.Interfaces;
using RasdAI.DAL;

namespace RasdAI.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class ProfileController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly AppDbContext _context;

    public ProfileController(IAuthService authService, AppDbContext context)
    {
        _authService = authService;
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetProfile()
    {
        var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userIdStr) || !int.TryParse(userIdStr, out var userId))
            return Unauthorized(new { success = false, message = "المستخدم غير مصرح له" });

        var user = await _context.Users
            .IgnoreQueryFilters()
            .Include(u => u.Tenant)
            .Include(u => u.EmployeeTasksReceived)
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user == null)
            return NotFound(new { success = false, message = "المستخدم غير موجود" });

        var totalTasks = user.EmployeeTasksReceived.Count;
        var completedTasks = user.EmployeeTasksReceived.Count(t => t.Status == "Completed");

        return Ok(new
        {
            success = true,
            data = new
            {
                employeeName = user.FullName,
                tenantName = user.Tenant?.Name ?? "",
                completedTasks,
                totalTasks
            }
        });
    }

    [HttpPost("change-password")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordDto dto)
    {
        if (!ModelState.IsValid)
            return BadRequest(new { success = false, message = "بيانات غير صالحة" });

        var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userIdStr) || !int.TryParse(userIdStr, out var userId))
            return Unauthorized(new { success = false, message = "المستخدم غير مصرح له" });

        try
        {
            await _authService.ChangePasswordAsync(userId, dto.CurrentPassword, dto.NewPassword);
            return Ok(new { success = true, message = "تم تغيير كلمة المرور بنجاح" });
        }
        catch (Exception ex)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
    }
}
