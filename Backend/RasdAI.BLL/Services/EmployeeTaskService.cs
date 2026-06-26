using Microsoft.EntityFrameworkCore;
using RasdAI.BLL.DTOs.EmployeeTask;
using RasdAI.BLL.Interfaces;
using RasdAI.DAL;
using RasdAI.DAL.Entities;

namespace RasdAI.BLL.Services;

public class EmployeeTaskService : IEmployeeTaskService
{
    private readonly AppDbContext _context;

    public EmployeeTaskService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<List<EmployeeTaskDto>> GetEmployeeTasksAsync(Guid tenantId, int managerId)
    {
        return await _context.EmployeeTasks
            .AsNoTracking()
            .Where(et => et.TenantId == tenantId && et.ManagerId == managerId)
            .Include(et => et.Employee)
            .Include(et => et.Manager)
            .Select(et => new EmployeeTaskDto
            {
                Id = et.Id,
                EmployeeId = et.EmployeeId,
                EmployeeName = et.Employee.FullName,
                ManagerId = et.ManagerId,
                ManagerName = et.Manager.FullName,
                Title = et.Title,
                Description = et.Description,
                Priority = et.Priority,
                Status = et.Status,
                Deadline = et.Deadline,
                CreatedAt = et.CreatedAt
            })
            .ToListAsync();
    }

    public async Task<List<EmployeeTaskDto>> GetMyTeamTasksAsync(int managerId, Guid tenantId)
    {
        return await _context.EmployeeTasks
            .AsNoTracking()
            .Include(t => t.Employee)
            .Where(t => t.ManagerId == managerId && t.TenantId == tenantId)
            .Select(t => new EmployeeTaskDto
            {
                Id = t.Id,
                Title = t.Title,
                Description = t.Description,
                Priority = t.Priority,
                Status = t.Status,
                Deadline = t.Deadline,
                EmployeeName = t.Employee.FullName
            })
            .ToListAsync();
    }

    public async Task<List<EmployeeTaskDto>> GetMyTasksAsync(int employeeId, Guid tenantId)
    {
        var tasks = await _context.EmployeeTasks
            .Where(t => t.EmployeeId == employeeId && t.TenantId == tenantId)
            .ToListAsync();

        var now = DateTime.UtcNow;
        foreach (var task in tasks.Where(t => t != null && t.Status != "Completed"))
        {
            if (task.Deadline.HasValue && task.Deadline.Value < now)
                task.Status = "Delayed";
        }
        await _context.SaveChangesAsync();

        var orderedTasks = tasks
            .OrderBy(t => (t.Priority ?? "").Trim() == "عالية" ? 1 :
                          (t.Priority ?? "").Trim() == "متوسطة" ? 2 : 3)
            .ToList();

        return orderedTasks.Select(t => new EmployeeTaskDto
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
    }

    public async Task<bool> CompleteTaskAsync(int taskId, Guid tenantId)
    {
        var task = await _context.EmployeeTasks
            .FirstOrDefaultAsync(t => t.Id == taskId && t.TenantId == tenantId);

        if (task == null) return false;

        task.Status = "Completed";
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> UpdateTaskStatusAsync(int taskId, string status, Guid tenantId)
    {
        var task = await _context.EmployeeTasks
            .FirstOrDefaultAsync(t => t.Id == taskId && t.TenantId == tenantId);

        if (task == null) return false;

        task.Status = status;
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteEmployeeTaskAsync(int taskId, Guid tenantId)
    {
        var task = await _context.EmployeeTasks
            .FirstOrDefaultAsync(t => t.Id == taskId && t.TenantId == tenantId);

        if (task == null) return false;

        _context.EmployeeTasks.Remove(task);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> UpdateTaskDeadlineAsync(int taskId, DateTime deadline, Guid tenantId)
    {
        var task = await _context.EmployeeTasks
            .FirstOrDefaultAsync(t => t.Id == taskId && t.TenantId == tenantId);

        if (task == null) return false;

        task.Deadline = deadline.Date;
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<EmployeeTaskDto> CreateEmployeeTaskAsync(CreateEmployeeTaskDto dto, Guid tenantId, int managerId)
    {
        var isValidTeamMember = await _context.Users
            .AnyAsync(u => u.Id == dto.EmployeeId && u.ManagerId == managerId && u.TenantId == tenantId);

        if (!isValidTeamMember)
            throw new InvalidOperationException("This employee does not belong to your team.");

        var task = new EmployeeTask
        {
            TenantId = tenantId,
            EmployeeId = dto.EmployeeId,
            ManagerId = managerId,
            Title = dto.Title,
            Description = dto.Description,
            Priority = dto.Priority,
            Status = dto.Status,
            Deadline = dto.Deadline.HasValue ? dto.Deadline.Value.Date : null,
            CreatedAt = DateTime.UtcNow
        };

        _context.EmployeeTasks.Add(task);
        await _context.SaveChangesAsync();

        var employee = await _context.Users.FindAsync(dto.EmployeeId);
        var manager = await _context.Users.FindAsync(managerId);

        return new EmployeeTaskDto
        {
            Id = task.Id,
            EmployeeId = task.EmployeeId,
            EmployeeName = employee?.FullName ?? string.Empty,
            ManagerId = task.ManagerId,
            ManagerName = manager?.FullName ?? string.Empty,
            Title = task.Title,
            Description = task.Description,
            Priority = task.Priority,
            Status = task.Status,
            Deadline = task.Deadline,
            CreatedAt = task.CreatedAt
        };
    }
}
