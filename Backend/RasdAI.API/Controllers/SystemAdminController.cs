using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RasdAI.BLL.DTOs.Tenant;
using RasdAI.BLL.Interfaces;

namespace RasdAI.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SystemAdmin")]
public class SystemAdminController : ControllerBase
{
    private readonly ITenantService _tenantService;

    public SystemAdminController(ITenantService tenantService)
    {
        _tenantService = tenantService;
    }

    [HttpGet("tenants")]
    public async Task<IActionResult> GetAllTenants()
    {
        try
        {
            var result = await _tenantService.GetAllTenantsAsync();
            return Ok(new { success = true, data = result });
        }
        catch (Exception ex)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
    }

    [HttpPost("tenants")]
    public async Task<IActionResult> CreateTenant([FromBody] CreateTenantAdminDto createTenantAdminDto)
    {
        try
        {
            var result = await _tenantService.CreateTenantByAdminAsync(createTenantAdminDto);
            return Ok(new { success = true, message = "تم تسجيل الشركة والمالك بنجاح", data = result });
        }
        catch (Exception ex)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
    }

    [HttpPut("tenants/{id}/status")]
    public async Task<IActionResult> UpdateTenantStatus(Guid id, [FromBody] UpdateTenantStatusDto statusDto)
    {
        try
        {
            var success = await _tenantService.UpdateTenantStatusAsync(id, statusDto.IsActive);
            return Ok(new { success = true, message = "تم تحديث حالة الشركة بنجاح" });
        }
        catch (Exception ex)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
    }

    [HttpPut("tenants/{id}/pricing")]
    public async Task<IActionResult> UpdateTenantPricing(Guid id, [FromBody] UpdateTenantPricingDto pricingDto)
    {
        try
        {
            var success = await _tenantService.UpdateTenantPricingAsync(id, pricingDto.Price, pricingDto.AiLimit);
            return Ok(new { success = true, message = "تم تحديث سعر الاشتراك والحد الأقصى للذكاء الاصطناعي بنجاح" });
        }
        catch (Exception ex)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
    }
}

public class UpdateTenantStatusDto
{
    public bool IsActive { get; set; }
}

public class UpdateTenantPricingDto
{
    public decimal Price { get; set; }
    public int AiLimit { get; set; }
}
