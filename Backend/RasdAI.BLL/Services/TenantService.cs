using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using RasdAI.BLL.DTOs.Tenant;
using RasdAI.BLL.Interfaces;
using RasdAI.DAL;
using RasdAI.DAL.Entities;

namespace RasdAI.BLL.Services;

public class TenantService : ITenantService
{
    private readonly AppDbContext _context;

    public TenantService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<TenantDto> RegisterTenantAsync(CreateTenantDto createTenantDto)
    {
        // Check if company already exists
        var companyExists = await CheckTenantExistsByNameAsync(createTenantDto.CompanyName);
        if (companyExists)
        {
            throw new Exception("اسم الشركة مسجل بالفعل في النظام");
        }

        // Check if user already exists
        var emailExists = await _context.Users.AnyAsync(u => u.Email == createTenantDto.OwnerEmail);
        if (emailExists)
        {
            throw new Exception("البريد الإلكتروني مسجل بالفعل لمستخدم آخر");
        }

        // Create Tenant
        var tenant = new Tenant
        {
            TenantId = Guid.NewGuid(),
            Name = createTenantDto.CompanyName,
            CreatedAt = DateTime.UtcNow
        };

        _context.Tenants.Add(tenant);

        // Hash owner password
        var passwordHash = HashPassword(createTenantDto.OwnerPassword);

        // Owner role has Id 2
        var ownerUser = new User
        {
            TenantId = tenant.TenantId,
            FullName = createTenantDto.OwnerFullName,
            Email = createTenantDto.OwnerEmail,
            PasswordHash = passwordHash,
            RoleId = 2 // Owner Role
        };

        _context.Users.Add(ownerUser);
        await _context.SaveChangesAsync();

        return new TenantDto
        {
            TenantId = tenant.TenantId,
            Name = tenant.Name,
            CreatedAt = tenant.CreatedAt
        };
    }

    public async Task<TenantDto?> GetTenantByIdAsync(Guid id)
    {
        var tenant = await _context.Tenants.FindAsync(id);
        if (tenant == null) return null;

        return new TenantDto
        {
            TenantId = tenant.TenantId,
            Name = tenant.Name,
            CreatedAt = tenant.CreatedAt,
            IsActive = tenant.IsActive,
            Price = tenant.Price,
            AiLimit = tenant.AiLimit
        };
    }

    public async Task<bool> CheckTenantExistsByNameAsync(string name)
    {
        return await _context.Tenants.AnyAsync(t => t.Name == name);
    }

    public async Task<List<TenantDto>> GetAllTenantsAsync()
    {
        return await _context.Tenants
            .IgnoreQueryFilters()
            .Select(t => new TenantDto
            {
                TenantId = t.TenantId,
                Name = t.Name,
                CreatedAt = t.CreatedAt,
                IsActive = t.IsActive,
                Price = t.Price,
                AiLimit = t.AiLimit
            })
            .ToListAsync();
    }

    public async Task<TenantDto> CreateTenantByAdminAsync(CreateTenantAdminDto createTenantAdminDto)
    {
        // Check if company already exists
        var companyExists = await CheckTenantExistsByNameAsync(createTenantAdminDto.CompanyName);
        if (companyExists)
        {
            throw new Exception("اسم الشركة مسجل بالفعل في النظام");
        }

        // Check if user already exists
        var emailExists = await _context.Users.IgnoreQueryFilters().AnyAsync(u => u.Email == createTenantAdminDto.OwnerEmail);
        if (emailExists)
        {
            throw new Exception("البريد الإلكتروني للمالك مسجل بالفعل لمستخدم آخر");
        }

        // Create Tenant
        var tenant = new Tenant
        {
            TenantId = Guid.NewGuid(),
            Name = createTenantAdminDto.CompanyName,
            CreatedAt = DateTime.UtcNow,
            IsActive = true,
            Price = createTenantAdminDto.Price,
            AiLimit = createTenantAdminDto.AiLimit
        };

        _context.Tenants.Add(tenant);

        // Hash owner password
        var passwordHash = HashPassword(createTenantAdminDto.OwnerPassword);

        // Owner role has Id 2
        var ownerUser = new User
        {
            TenantId = tenant.TenantId,
            FullName = createTenantAdminDto.OwnerFullName,
            Email = createTenantAdminDto.OwnerEmail,
            PasswordHash = passwordHash,
            RoleId = 2 // Owner Role
        };

        _context.Users.Add(ownerUser);
        await _context.SaveChangesAsync();

        return new TenantDto
        {
            TenantId = tenant.TenantId,
            Name = tenant.Name,
            CreatedAt = tenant.CreatedAt,
            IsActive = tenant.IsActive,
            Price = tenant.Price,
            AiLimit = tenant.AiLimit
        };
    }

    public async Task<bool> UpdateTenantStatusAsync(Guid tenantId, bool isActive)
    {
        var tenant = await _context.Tenants.IgnoreQueryFilters().FirstOrDefaultAsync(t => t.TenantId == tenantId);
        if (tenant == null)
        {
            throw new Exception("الشركة المطلوبة غير موجودة");
        }

        tenant.IsActive = isActive;
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> UpdateTenantPricingAsync(Guid tenantId, decimal price, int aiLimit)
    {
        var tenant = await _context.Tenants.IgnoreQueryFilters().FirstOrDefaultAsync(t => t.TenantId == tenantId);
        if (tenant == null)
        {
            throw new Exception("الشركة المطلوبة غير موجودة");
        }

        tenant.Price = price;
        tenant.AiLimit = aiLimit;
        await _context.SaveChangesAsync();
        return true;
    }

    private string HashPassword(string password)
    {
        using var sha256 = SHA256.Create();
        var bytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(password));
        return Convert.ToBase64String(bytes);
    }
}
