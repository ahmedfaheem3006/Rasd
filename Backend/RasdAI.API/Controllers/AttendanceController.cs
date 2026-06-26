using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RasdAI.BLL;
using RasdAI.DAL;
using RasdAI.DAL.Entities;

namespace RasdAI.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Employee,EmployeeManager,Owner")]
public class AttendanceController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly TenantContext _tenantContext;

    public AttendanceController(AppDbContext context, TenantContext tenantContext)
    {
        _context = context;
        _tenantContext = tenantContext;
    }

    private DateTime GetEgyptTime()
    {
        return TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, TimeZoneInfo.FindSystemTimeZoneById("Egypt Standard Time"));
    }

    [HttpPost("clock-in")]
    public async Task<IActionResult> ClockIn()
    {
        var egyptNow = GetEgyptTime();
        if (egyptNow.Hour < 7)
            return BadRequest(new { success = false, message = "تسجيل الحضور متاح بدءاً من الساعة 7 صباحاً." });

        if (_tenantContext.TenantId == null)
            return BadRequest(new { success = false, message = "معرف الشركة غير متوفر" });

        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("id")?.Value;
        if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var employeeId))
            return Unauthorized(new { success = false, message = "معرف المستخدم غير موجود في التوكن" });

        var today = egyptNow.Date;

        if (egyptNow.DayOfWeek == DayOfWeek.Friday || egyptNow.DayOfWeek == DayOfWeek.Saturday)
            return BadRequest(new { success = false, message = "اليوم عطلة نهاية الأسبوع." });

        var existing = await _context.EmployeesAttendanceRecords
            .FirstOrDefaultAsync(a => a.EmployeeId == employeeId && a.TenantId == _tenantContext.TenantId.Value && a.Date == today);

        if (existing != null)
            return BadRequest(new { success = false, message = "تم تسجيل الحضور لليوم بالفعل." });

        var status = egyptNow.TimeOfDay <= new TimeSpan(8, 15, 0) ? "حاضر" : "متأخر";

        var attendance = new EmployeesAttendance
        {
            TenantId = _tenantContext.TenantId.Value,
            EmployeeId = employeeId,
            Date = today,
            ClockInTime = egyptNow,
            AttendanceStatus = status
        };

        _context.EmployeesAttendanceRecords.Add(attendance);
        await _context.SaveChangesAsync();

        return Ok(new { success = true, data = MapAttendance(attendance) });
    }

    [HttpPost("clock-out")]
    public async Task<IActionResult> ClockOut()
    {
        var egyptNow = GetEgyptTime();

        if (_tenantContext.TenantId == null)
            return BadRequest(new { success = false, message = "معرف الشركة غير متوفر" });

        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("id")?.Value;
        if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var employeeId))
            return Unauthorized(new { success = false, message = "معرف المستخدم غير موجود في التوكن" });

        var today = egyptNow.Date;

        var attendance = await _context.EmployeesAttendanceRecords
            .FirstOrDefaultAsync(a => a.EmployeeId == employeeId && a.TenantId == _tenantContext.TenantId.Value && a.Date == today);

        if (attendance == null)
            return BadRequest(new { success = false, message = "لم يتم تسجيل حضور لليوم بعد." });

        if (attendance.ClockOutTime != null)
            return BadRequest(new { success = false, message = "تم تسجيل الانصراف بالفعل." });

        attendance.ClockOutTime = egyptNow;

        if (egyptNow.Hour < 16)
            attendance.DepartureStatus = "انصرف بدري";
        else if (egyptNow.Hour >= 16 && egyptNow.Hour < 17)
            attendance.DepartureStatus = "في ميعاده";
        else
            attendance.DepartureStatus = "وقت إضافي";

        await _context.SaveChangesAsync();

        return Ok(new { success = true, data = MapAttendance(attendance) });
    }

    [HttpGet("my-history")]
    public async Task<IActionResult> GetMyHistory()
    {
        var egyptNow = GetEgyptTime();

        if (_tenantContext.TenantId == null)
            return BadRequest(new { success = false, message = "معرف الشركة غير متوفر" });

        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("id")?.Value;
        if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var employeeId))
            return Unauthorized(new { success = false, message = "معرف المستخدم غير موجود في التوكن" });

        await CheckAndSetAutomatedAbsence(employeeId, egyptNow);

        var currentYear = egyptNow.Year;

        var records = await _context.EmployeesAttendanceRecords
            .Where(a => a.EmployeeId == employeeId && a.TenantId == _tenantContext.TenantId.Value && a.Date.Year == currentYear)
            .OrderByDescending(a => a.Date)
            .Select(a => new
            {
                a.Id,
                a.EmployeeId,
                Date = a.Date.ToString("yyyy-MM-dd"),
                ClockInTime = a.ClockInTime.HasValue ? a.ClockInTime.Value.ToString("HH:mm") : null,
                ClockOutTime = a.ClockOutTime.HasValue ? a.ClockOutTime.Value.ToString("HH:mm") : null,
                a.AttendanceStatus,
                a.DepartureStatus
            })
            .ToListAsync();

        return Ok(new { success = true, data = records });
    }

    private async Task CheckAndSetAutomatedAbsence(int employeeId, DateTime egyptNow)
    {
        var today = egyptNow.Date;

        if (egyptNow.DayOfWeek == DayOfWeek.Friday || egyptNow.DayOfWeek == DayOfWeek.Saturday)
            return;

        var existingRecord = await _context.EmployeesAttendanceRecords
            .FirstOrDefaultAsync(a => a.EmployeeId == employeeId && a.TenantId == _tenantContext.TenantId!.Value && a.Date == today);

        if (existingRecord == null && egyptNow.Hour >= 17)
        {
            _context.EmployeesAttendanceRecords.Add(new EmployeesAttendance
            {
                TenantId = _tenantContext.TenantId!.Value,
                EmployeeId = employeeId,
                Date = today,
                ClockInTime = null,
                ClockOutTime = null,
                AttendanceStatus = "غائب",
                DepartureStatus = string.Empty
            });
            await _context.SaveChangesAsync();
        }
    }

    private static object MapAttendance(EmployeesAttendance a)
    {
        return new
        {
            a.Id,
            a.EmployeeId,
            Date = a.Date.ToString("yyyy-MM-dd"),
            ClockInTime = a.ClockInTime?.ToString("HH:mm"),
            ClockOutTime = a.ClockOutTime?.ToString("HH:mm"),
            a.AttendanceStatus,
            a.DepartureStatus
        };
    }

    [HttpGet("my-team/weekly-summary")]
    [Authorize(Roles = "EmployeeManager,Owner")]
    public async Task<IActionResult> GetMyTeamWeeklySummary([FromQuery] DateTime? date)
    {
        var egyptNow = GetEgyptTime();
        if (_tenantContext.TenantId == null)
            return BadRequest(new { success = false, message = "معرف الشركة غير متوفر" });

        var managerIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(managerIdClaim) || !int.TryParse(managerIdClaim, out var managerId))
            return Unauthorized(new { success = false, message = "معرف المستخدم غير موجود في التوكن" });

        var tenantId = _tenantContext.TenantId.Value;

        var employeeIds = await _context.Users
            .Where(u => u.ManagerId == managerId && u.TenantId == tenantId)
            .Select(u => u.Id)
            .ToListAsync();

        if (employeeIds.Count == 0)
        {
            return Ok(new { success = true, data = new
            {
                attendancePercentage = 100.0,
                totalEmployees = 0,
                dailyBreakdown = Array.Empty<object>()
            }});
        }

        var today = date?.Date ?? egyptNow.Date;
        var daysSinceSunday = (int)today.DayOfWeek;
        var weekStart = today.AddDays(-daysSinceSunday);
        var weekEnd = weekStart.AddDays(6);

        var weekRecords = await _context.EmployeesAttendanceRecords
            .Where(a => a.TenantId == tenantId
                        && employeeIds.Contains(a.EmployeeId)
                        && a.Date >= weekStart
                        && a.Date <= weekEnd)
            .ToListAsync();

        var recordsByDate = weekRecords.GroupBy(a => a.Date)
            .ToDictionary(g => g.Key, g => g.ToList());

        var workingDays = new List<DateTime>();
        for (var d = weekStart; d <= weekEnd; d = d.AddDays(1))
        {
            if (d.DayOfWeek >= DayOfWeek.Sunday && d.DayOfWeek <= DayOfWeek.Thursday)
                workingDays.Add(d);
        }

        string[] dayNamesArabic = { "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس" };

        var dailyBreakdown = new List<object>();
        double totalAttendanceEvents = 0;
        double totalPresentLate = 0;

        foreach (var day in workingDays.Where(d => d <= today))
        {
            var dayRecords = recordsByDate.TryGetValue(day, out var records) ? records : [];
            var presentCount = dayRecords.Count(r => r.AttendanceStatus == "حاضر");
            var lateCount = dayRecords.Count(r => r.AttendanceStatus == "متأخر");
            var absentFromRecords = dayRecords.Count(r => r.AttendanceStatus == "غائب");

            var recordedIds = dayRecords.Select(r => r.EmployeeId).ToHashSet();
            var absentCount = absentFromRecords + employeeIds.Count - recordedIds.Count;

            var dayRate = employeeIds.Count > 0
                ? Math.Round((double)(presentCount + lateCount) / employeeIds.Count * 100, 1)
                : 100.0;

            totalAttendanceEvents += employeeIds.Count;
            totalPresentLate += presentCount + lateCount;

            dailyBreakdown.Add(new
            {
                day = day.ToString("ddd"),
                dayArabic = dayNamesArabic[(int)day.DayOfWeek],
                rate = dayRate,
                presentCount,
                lateCount,
                absentCount
            });
        }

        var overallPercentage = totalAttendanceEvents > 0
            ? Math.Round(totalPresentLate / totalAttendanceEvents * 100, 1)
            : 100.0;

        return Ok(new { success = true, data = new
        {
            attendancePercentage = overallPercentage,
            totalEmployees = employeeIds.Count,
            dailyBreakdown
        }});
    }

    [HttpGet("my-team/today")]
    [Authorize(Roles = "EmployeeManager,Owner")]
    public async Task<IActionResult> GetMyTeamTodayLog([FromQuery] DateTime? date)
    {
        var egyptNow = GetEgyptTime();
        if (_tenantContext.TenantId == null)
            return BadRequest(new { success = false, message = "معرف الشركة غير متوفر" });

        var managerIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(managerIdClaim) || !int.TryParse(managerIdClaim, out var managerId))
            return Unauthorized(new { success = false, message = "معرف المستخدم غير موجود في التوكن" });

        var tenantId = _tenantContext.TenantId.Value;
        var today = (date?.Date ?? egyptNow.Date).Date;

        var employees = await _context.Users
            .Where(u => u.ManagerId == managerId && u.TenantId == tenantId)
            .Select(u => new { u.Id, u.FullName })
            .ToListAsync();

        if (employees.Count == 0)
            return Ok(new { success = true, data = Array.Empty<object>() });

        var employeeIds = employees.Select(e => e.Id).ToList();

        var todayRecords = await _context.EmployeesAttendanceRecords
            .Where(a => a.TenantId == tenantId
                        && a.Date == today
                        && employeeIds.Contains(a.EmployeeId))
            .ToListAsync();

        var recordsDict = todayRecords.ToDictionary(a => a.EmployeeId);

        var result = employees.Select(e =>
        {
            if (recordsDict.TryGetValue(e.Id, out var rec))
            {
                var statusKey = rec.AttendanceStatus switch
                {
                    "حاضر" => "present",
                    "متأخر" => "late",
                    _ => "absent"
                };
                return new
                {
                    employeeId = e.Id,
                    employeeName = e.FullName,
                    checkIn = rec.ClockInTime?.ToString("HH:mm"),
                    status = rec.AttendanceStatus,
                    statusKey
                };
            }
            return new
            {
                employeeId = e.Id,
                employeeName = e.FullName,
                checkIn = (string?)null,
                status = "غائب",
                statusKey = "absent"
            };
        }).ToList();

        return Ok(new { success = true, data = result });
    }
}
