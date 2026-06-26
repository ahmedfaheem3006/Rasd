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
public class EmployeesController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly TenantContext _tenantContext;

    public EmployeesController(IAuthService authService, TenantContext tenantContext)
    {
        _authService = authService;
        _tenantContext = tenantContext;
    }

    [Authorize(Roles = "EmployeeManager,Owner")]
    [HttpPost("requests")]
    public async Task<IActionResult> SubmitCreationRequest([FromBody] SubmitEmployeeRequestDto dto)
    {
        if (_tenantContext.TenantId == null)
            return BadRequest(new { success = false, message = "معرف الشركة غير متوفر في السياق الحالي" });

        if (_tenantContext.UserId == null)
            return Unauthorized(new { success = false, message = "المستخدم غير مصرح له" });

        try
        {
            var result = await _authService.SubmitEmployeeRequestAsync(
                dto,
                _tenantContext.TenantId.Value,
                _tenantContext.UserId.Value);

            return Ok(new
            {
                success = true,
                message = "تم إرسال طلب التعيين إلى المالك للموافقة عليه",
                data = result
            });
        }
        catch (Exception ex)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
    }

    [Authorize(Roles = "Owner")]
    [HttpGet("requests/pending")]
    public async Task<IActionResult> GetPendingRequests()
    {
        if (_tenantContext.TenantId == null)
            return BadRequest(new { success = false, message = "معرف الشركة غير متوفر في السياق" });

        try
        {
            var requests = await _authService.GetPendingEmployeeRequestsAsync(_tenantContext.TenantId.Value);
            return Ok(new { success = true, data = requests });
        }
        catch (Exception ex)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
    }

    [Authorize(Roles = "Owner")]
    [HttpPut("requests/{id}/approve")]
    public async Task<IActionResult> ApproveRequest(int id)
    {
        if (_tenantContext.TenantId == null)
            return BadRequest(new { success = false, message = "معرف الشركة غير متوفر في السياق" });

        if (_tenantContext.UserId == null)
            return Unauthorized(new { success = false, message = "المستخدم غير مصرح له" });

        try
        {
            await _authService.ApproveEmployeeRequestAsync(id, _tenantContext.UserId.Value, _tenantContext.TenantId.Value);
            return Ok(new { success = true, message = "تم الموافقة على طلب التعيين وإنشاء المستخدم في النظام" });
        }
        catch (Exception ex)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
    }

    [Authorize(Roles = "Owner")]
    [HttpPut("requests/{id}/reject")]
    public async Task<IActionResult> RejectRequest(int id)
    {
        if (_tenantContext.TenantId == null)
            return BadRequest(new { success = false, message = "معرف الشركة غير متوفر في السياق" });

        if (_tenantContext.UserId == null)
            return Unauthorized(new { success = false, message = "المستخدم غير مصرح له" });

        try
        {
            await _authService.RejectEmployeeRequestAsync(id, _tenantContext.UserId.Value, _tenantContext.TenantId.Value);
            return Ok(new { success = true, message = "تم رفض طلب التعيين" });
        }
        catch (Exception ex)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
    }
}
