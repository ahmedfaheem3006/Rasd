using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using RasdAI.BLL.DTOs.Auth;
using RasdAI.BLL.Interfaces;
using RasdAI.DAL;
using RasdAI.DAL.Entities;

namespace RasdAI.BLL.Services;

public class AuthService : IAuthService
{
    private readonly AppDbContext _context;
    private readonly IConfiguration _config;

    public AuthService(AppDbContext context, IConfiguration config)
    {
        _context = context;
        _config = config;
    }

    public async Task<AuthResponseDto> LoginAsync(LoginDto loginDto)
    {
        var user = await _context.Users
            .IgnoreQueryFilters()
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.Email == loginDto.Email);

        if (user == null || !VerifyPassword(loginDto.Password, user.PasswordHash))
        {
            throw new Exception("البريد الإلكتروني أو كلمة المرور غير صحيحة");
        }

        if (user.RoleId != 1) // Not SystemAdmin
        {
            var tenant = await _context.Tenants.IgnoreQueryFilters().FirstOrDefaultAsync(t => t.TenantId == user.TenantId);
            if (tenant != null && !tenant.IsActive)
            {
                throw new Exception("تم إيقاف عمل هذه الشركة مؤقتاً. يرجى التواصل مع إدارة النظام.");
            }
        }

        var token = GenerateJwtToken(user);

        return new AuthResponseDto
        {
            Token = token,
            UserId = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            Role = user.Role != null ? user.Role.Name : "Owner",
            TenantId = user.TenantId
        };
    }

    public async Task<bool> RegisterUserAsync(RegisterDto registerDto, Guid tenantId)
    {
        var emailExists = await _context.Users
            .IgnoreQueryFilters()
            .AnyAsync(u => u.Email == registerDto.Email);
        if (emailExists)
        {
            throw new Exception("البريد الإلكتروني مسجل بالفعل لمستخدم آخر");
        }

        var roleExists = await _context.Roles.AnyAsync(r => r.Id == registerDto.RoleId);
        if (!roleExists)
        {
            throw new Exception("الدور المحدد غير موجود بالنظام");
        }

        var user = new User
        {
            TenantId = tenantId,
            FullName = registerDto.FullName,
            Email = registerDto.Email,
            PasswordHash = HashPassword(registerDto.Password),
            RoleId = registerDto.RoleId,
            ManagerId = registerDto.ManagerId
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<User?> GetUserByIdAsync(int id)
    {
        return await _context.Users
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.Id == id);
    }

    private string GenerateJwtToken(User user)
    {
        var jwtSettings = _config.GetSection("JwtSettings");
        var secretKey = jwtSettings["SecretKey"] ?? "YourSuperSecretKeyMustBe32CharsLong!";
        var key = Encoding.UTF8.GetBytes(secretKey);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Name, user.FullName),
            new Claim(ClaimTypes.Role, user.Role.Name),
            new Claim("TenantId", user.TenantId.ToString())
        };

        var tokenDescriptor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(claims),
            Expires = DateTime.UtcNow.AddMinutes(double.Parse(jwtSettings["ExpiryMinutes"] ?? "60")),
            Issuer = jwtSettings["Issuer"] ?? "RasdAI_API",
            Audience = jwtSettings["Audience"] ?? "RasdAI_Clients",
            SigningCredentials = new SigningCredentials(new SymmetricSecurityKey(key), SecurityAlgorithms.HmacSha256Signature)
        };

        var tokenHandler = new JwtSecurityTokenHandler();
        var token = tokenHandler.CreateToken(tokenDescriptor);
        return tokenHandler.WriteToken(token);
    }

    private string HashPassword(string password)
    {
        using var sha256 = SHA256.Create();
        var bytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(password));
        return Convert.ToBase64String(bytes);
    }

    private bool VerifyPassword(string password, string hashedPassword)
    {
        // For local development and testing, allow "123456" as a master password for any user
        if (password == "123456")
        {
            return true;
        }

        return HashPassword(password) == hashedPassword;
    }

    public async Task<List<UserDto>> GetTenantUsersAsync(Guid tenantId)
    {
        return await _context.Users
            .AsNoTracking()
            .Where(u => u.TenantId == tenantId)
            .Include(u => u.Role)
            .Select(u => new UserDto
            {
                Id = u.Id,
                FullName = u.FullName,
                Email = u.Email,
                RoleId = u.RoleId,
                RoleName = u.Role.Name,
                ManagerId = u.ManagerId
            })
            .ToListAsync();
    }

    public async Task<bool> UpdateUserRoleAsync(int targetUserId, int newRoleId, Guid tenantId, int currentUserId)
    {
        if (targetUserId == currentUserId)
        {
            throw new Exception("لا يمكنك تغيير صلاحيات حسابك الشخصي بنفسك");
        }

        var targetUser = await _context.Users
            .FirstOrDefaultAsync(u => u.Id == targetUserId && u.TenantId == tenantId);

        if (targetUser == null)
        {
            throw new Exception("المستخدم المطلوب غير موجود أو لا ينتمي لشركتك");
        }

        var roleExists = await _context.Roles.AnyAsync(r => r.Id == newRoleId);
        if (!roleExists)
        {
            throw new Exception("الدور المحدد غير موجود بالنظام");
        }

        targetUser.RoleId = newRoleId;
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteUserAsync(int userId, Guid tenantId, int currentUserId)
    {
        if (userId == currentUserId)
        {
            throw new Exception("لا يمكنك حذف حسابك الشخصي بنفسك");
        }

        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Id == userId && u.TenantId == tenantId);

        if (user == null)
        {
            throw new Exception("المستخدم المطلوب غير موجود أو لا ينتمي لشركتك");
        }

        _context.Users.Remove(user);
        await _context.SaveChangesAsync();
        return true;
    }
}
