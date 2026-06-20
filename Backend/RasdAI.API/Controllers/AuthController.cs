using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RasdAI.BLL;
using RasdAI.BLL.DTOs.Auth;
using RasdAI.BLL.Interfaces;

namespace RasdAI.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly TenantContext _tenantContext;

    public AuthController(IAuthService authService, TenantContext tenantContext)
    {
        _authService = authService;
        _tenantContext = tenantContext;
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto loginDto)
    {
        try
        {
            var result = await _authService.LoginAsync(loginDto);
            return Ok(new { success = true, data = result });
        }
        catch (Exception ex)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
    }

    [Authorize(Roles = "Owner,SystemAdmin")]
    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterDto registerDto)
    {
        if (_tenantContext.TenantId == null)
        {
            return BadRequest(new { success = false, message = "معرف الشركة غير متوفر في السياق الحالي" });
        }

        try
        {
            var result = await _authService.RegisterUserAsync(registerDto, _tenantContext.TenantId.Value);
            return Ok(new { success = true, message = "تم تسجيل الموظف الجديد بنجاح في شركتك" });
        }
        catch (Exception ex)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
    }

    [Authorize]
    [HttpGet("profile")]
    public async Task<IActionResult> GetProfile()
    {
        if (_tenantContext.UserId == null)
        {
            return Unauthorized(new { success = false, message = "المستخدم غير مصرح له" });
        }

        var user = await _authService.GetUserByIdAsync(_tenantContext.UserId.Value);
        if (user == null)
        {
            return NotFound(new { success = false, message = "المستخدم غير موجود" });
        }

        return Ok(new 
        { 
            success = true, 
            data = new 
            { 
                user.Id, 
                user.FullName, 
                user.Email, 
                Role = user.Role.Name, 
                user.TenantId 
            } 
        });
    }

    [Authorize(Roles = "Owner,SystemAdmin")]
    [HttpGet("users")]
    public async Task<IActionResult> GetUsers()
    {
        if (_tenantContext.TenantId == null)
        {
            return BadRequest(new { success = false, message = "معرف الشركة غير متوفر في السياق" });
        }

        var users = await _authService.GetTenantUsersAsync(_tenantContext.TenantId.Value);
        return Ok(new { success = true, data = users });
    }

    [Authorize(Roles = "Owner,SystemAdmin")]
    [HttpPut("users/{id}/role")]
    public async Task<IActionResult> UpdateRole(int id, [FromBody] UpdateUserRoleDto updateDto)
    {
        if (_tenantContext.TenantId == null || _tenantContext.UserId == null)
        {
            return BadRequest(new { success = false, message = "بيانات السياق غير مكتملة" });
        }

        try
        {
            var success = await _authService.UpdateUserRoleAsync(id, updateDto.RoleId, _tenantContext.TenantId.Value, _tenantContext.UserId.Value);
            return Ok(new { success = true, message = "تم تحديث دور المستخدم بنجاح" });
        }
        catch (Exception ex)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
    }

    [Authorize(Roles = "Owner,SystemAdmin")]
    [HttpDelete("users/{id}")]
    public async Task<IActionResult> DeleteUser(int id)
    {
        if (_tenantContext.TenantId == null || _tenantContext.UserId == null)
        {
            return BadRequest(new { success = false, message = "بيانات السياق غير مكتملة" });
        }

        try
        {
            await _authService.DeleteUserAsync(id, _tenantContext.TenantId.Value, _tenantContext.UserId.Value);
            return Ok(new { success = true, message = "تم حذف المستخدم بنجاح" });
        }
        catch (Exception ex)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
    }
}
