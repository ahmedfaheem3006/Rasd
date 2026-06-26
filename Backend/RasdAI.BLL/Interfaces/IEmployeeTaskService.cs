using RasdAI.BLL.DTOs.EmployeeTask;

namespace RasdAI.BLL.Interfaces;

public interface IEmployeeTaskService
{
    Task<List<EmployeeTaskDto>> GetEmployeeTasksAsync(Guid tenantId, int managerId);
    Task<List<EmployeeTaskDto>> GetMyTeamTasksAsync(int managerId, Guid tenantId);
    Task<List<EmployeeTaskDto>> GetMyTasksAsync(int employeeId, Guid tenantId);
    Task<EmployeeTaskDto> CreateEmployeeTaskAsync(CreateEmployeeTaskDto dto, Guid tenantId, int managerId);
    Task<bool> UpdateTaskStatusAsync(int taskId, string status, Guid tenantId);
    Task<bool> CompleteTaskAsync(int taskId, Guid tenantId);
    Task<bool> DeleteEmployeeTaskAsync(int taskId, Guid tenantId);
    Task<bool> UpdateTaskDeadlineAsync(int taskId, DateTime deadline, Guid tenantId);
}
