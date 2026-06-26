import { Component, signal, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { I18nService } from '../../../services/i18n.service';
import { AuthService } from '../../../services/auth.service';
import { EmployeeTaskService } from '../../../services/employee-task.service';

interface EmployeeTask {
  id: number;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  status: string;
  employeeName: string;
  deadline?: string;
  isCompleted?: boolean;
}

@Component({
  selector: 'app-team-tasks-board',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './team-tasks-board.html',
  styleUrl: './team-tasks-board.css'
})
export class TeamTasksBoard implements OnInit {
  i18n = inject(I18nService);
  authService = inject(AuthService);
  employeeTaskService = inject(EmployeeTaskService);
  cdr = inject(ChangeDetectorRef);

  isLoading = signal(true);
  isSaving = signal(false);
  teamMembers = signal<{ id: number; name: string }[]>([]);
  
  // المصفوفة الأساسية لكل المهام
  allTasks = signal<EmployeeTask[]>([]);

  isModalOpen = signal(false);

  // Form Fields
  newTitle = '';
  newDesc = '';
  newEmployeeId: number | null = null;
  newPriority: 'high' | 'medium' | 'low' = 'medium';
  newDeadline = '';

  // Delete Modal
  isDeleteModalOpen = signal(false);
  taskToDelete: EmployeeTask | null = null;

  // Update Deadline Modal
  isUpdateDeadlineModalOpen = signal(false);
  taskToUpdate: EmployeeTask | null = null;
  updatedDeadline = '';

  ngOnInit() {
    this.loadTasks();
    this.loadTeamMembers();
  }

  loadTeamMembers() {
    this.authService.getMyTeam().subscribe({
      next: (res) => {
        if (res?.success && res.data) {
          this.teamMembers.set(
            (res.data as any[]).map((u: any) => ({ id: u.id, name: u.fullName }))
          );
        }
      }
    });
  }

  loadTasks() {
    this.isLoading.set(true);
    this.employeeTaskService.getMyTeamTasks().subscribe({
      next: (res) => {
        if (res?.success && res.data) {
          this.allTasks.set(res.data);
          // 🔥 إجبار أنجلر على تحديث الواجهة فوراً عند التحميل بعد الـ Login
          this.cdr.detectChanges();
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  // الـ Logic الديناميكي الكامل للحالات الـ 3 فقط
  getTaskStatusInfo(task: EmployeeTask): { text: string; classes: string; dotClass: string; key: 'completed' | 'overdue' | 'inprogress' } {
    // 1. حالة مكتملة
    if (task.status === 'Completed' || task.status === 'Done' || task.isCompleted) {
      return {
        text: 'مكتملة',
        key: 'completed',
        classes: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
        dotClass: 'bg-emerald-400'
      };
    }

    // قراءة الديدلاين
    const rawDeadline = task.deadline;
    if (rawDeadline) {
      const deadlineDate = new Date(rawDeadline);
      const today = new Date(); // ديناميكي بالكامل
      
      deadlineDate.setHours(0, 0, 0, 0);
      today.setHours(0, 0, 0, 0);

      // 2. حالة متأخرة
      if (deadlineDate < today) {
        return {
          text: 'متأخرة',
          key: 'overdue',
          classes: 'bg-rose-500/10 text-rose-400 border-rose-500/20 animate-pulse',
          dotClass: 'bg-rose-400'
        };
      }
    }

    // 3. حالة قيد التنفيذ
    return {
      text: 'قيد التنفيذ',
      key: 'inprogress',
      classes: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
      dotClass: 'bg-amber-400'
    };
  }

  openModal() {
    this.isModalOpen.set(true);
  }

  closeModal() {
    this.isModalOpen.set(false);
    this.resetForm();
  }

  addTask() {
    if (!this.newTitle || !this.newDesc || !this.newEmployeeId || !this.newDeadline) return;
    this.isSaving.set(true);

    this.employeeTaskService.createTask({
      employeeId: this.newEmployeeId,
      title: this.newTitle,
      description: this.newDesc,
      priority: this.newPriority,
      status: 'Pending',
      deadline: this.newDeadline
    }).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.loadTasks();
        this.closeModal();
      },
      error: () => this.isSaving.set(false)
    });
  }

  private resetForm() {
    this.newTitle = '';
    this.newDesc = '';
    this.newEmployeeId = null;
    this.newPriority = 'medium';
    this.newDeadline = '';
  }

  // ---- Delete Task ----
  openDeleteModal(task: EmployeeTask) {
    this.taskToDelete = task;
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal() {
    this.isDeleteModalOpen.set(false);
    this.taskToDelete = null;
  }

  confirmDelete() {
    if (!this.taskToDelete) return;
    this.isSaving.set(true);
    this.employeeTaskService.deleteTask(this.taskToDelete.id).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.closeDeleteModal();
        this.loadTasks();
      },
      error: () => {
        this.isSaving.set(false);
      }
    });
  }

  // ---- Update Deadline ----
  openUpdateDeadlineModal(task: EmployeeTask) {
    this.taskToUpdate = task;
    this.updatedDeadline = task.deadline ? task.deadline.substring(0, 10) : '';
    this.isUpdateDeadlineModalOpen.set(true);
  }

  closeUpdateDeadlineModal() {
    this.isUpdateDeadlineModalOpen.set(false);
    this.taskToUpdate = null;
    this.updatedDeadline = '';
  }

  confirmUpdateDeadline() {
    if (!this.taskToUpdate || !this.updatedDeadline) return;
    this.isSaving.set(true);
    this.employeeTaskService.updateTaskDeadline(this.taskToUpdate.id, this.updatedDeadline).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.closeUpdateDeadlineModal();
        this.loadTasks();
      },
      error: () => {
        this.isSaving.set(false);
      }
    });
  }

  isOverdueOrInProgress(task: EmployeeTask): boolean {
    const key = this.getTaskStatusInfo(task).key;
    return key === 'overdue' || key === 'inprogress';
  }
}