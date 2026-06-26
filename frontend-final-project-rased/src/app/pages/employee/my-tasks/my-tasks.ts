import { Component, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TaskService } from '../../../services/task.service';
import { I18nService } from '../../../services/i18n.service';

interface EmployeeTask {
  id: number;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  status: string;
  deadline: string;
  createdAt: string;
}

@Component({
  selector: 'app-my-tasks',
  imports: [CommonModule, RouterModule],
  templateUrl: './my-tasks.html',
  styleUrl: './my-tasks.css'
})
export class MyTasks implements OnInit {
  taskService = inject(TaskService);
  i18n = inject(I18nService);

  isLoading = signal(true);
  tasks = signal<EmployeeTask[]>([]);
  activeFilter = signal<string>('all');

  stats = computed(() => [
    { title: this.i18n.currentLang() === 'ar' ? 'إجمالي المهام' : 'Total Tasks', value: this.tasks().length, color: 'primary', icon: 'tasks' },
    { title: this.i18n.currentLang() === 'ar' ? 'قيد التنفيذ' : 'In Progress', value: this.tasks().filter(t => t.status === 'InProgress').length, color: 'info', icon: 'progress' },
    { title: this.i18n.currentLang() === 'ar' ? 'مكتملة' : 'Completed', value: this.tasks().filter(t => t.status === 'Completed').length, color: 'success', icon: 'done' },
    { title: this.i18n.currentLang() === 'ar' ? 'متأخرة' : 'Delayed', value: this.tasks().filter(t => t.status === 'Delayed').length, color: 'danger', icon: 'late' },
  ]);

  ngOnInit() {
    this.loadTasks();
  }

  private loadTasks() {
    this.isLoading.set(true);
    this.taskService.getMyTasks().subscribe({
      next: (res) => {
        if (res?.success && res.data) {
          this.tasks.set(res.data);
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  setFilter(filter: string) {
    this.activeFilter.set(filter);
  }

  filteredTasks(): EmployeeTask[] {
    const filter = this.activeFilter();
    if (filter === 'all') return this.tasks();
    return this.tasks().filter(t => t.status === filter);
  }

  completeTask(taskId: number) {
    this.taskService.completeTask(taskId).subscribe({
      next: () => this.loadTasks(),
      error: () => {}
    });
  }

  statusLabel(status: string): string {
    const labels: Record<string, string> = {
      'Pending': 'معلقة',
      'InProgress': 'قيد التنفيذ',
      'Review': 'مراجعة',
      'Completed': 'مكتملة',
      'Delayed': 'متأخرة'
    };
    return labels[status] || status;
  }

  statusClass(status: string): string {
    const classes: Record<string, string> = {
      'Pending': 'warning',
      'InProgress': 'info',
      'Review': 'primary',
      'Completed': 'success',
      'Delayed': 'danger'
    };
    return classes[status] || 'secondary';
  }

  priorityClass(p: string): string {
    return p === 'high' ? 'danger' : p === 'medium' ? 'warning' : 'success';
  }

  formatDate(d: string): string {
    if (!d) return '';
    const date = new Date(d);
    return date.toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  isOverdue(deadline: string, status: string): boolean {
    if (status === 'Completed') return false;
    return new Date(deadline) < new Date();
  }
}
