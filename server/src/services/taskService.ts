// server/src/services/taskService.ts
import { prisma } from '../lib/prisma.js';
import { z } from 'zod';
import { TaskStatus, Priority, Role } from '@prisma/client';

export const createTaskSchema = z.object({
  title: z.string().min(3, 'Task title must have at least 3 characters'),
  description: z.string().optional(),
  status: z.nativeEnum(TaskStatus).default(TaskStatus.TODO),
  priority: z.nativeEnum(Priority).default(Priority.MEDIUM),
  dueDate: z.string().datetime().optional(),
  projectId: z.string().uuid(),
  assigneeId: z.string().uuid().optional(),
  teamId: z.string().uuid(), // Required for RBAC check during creation
});

export const updateTaskSchema = z.object({
  title: z.string().min(3, 'Task title must have at least 3 characters').optional(),
  description: z.string().optional(),
  status: z.nativeEnum(TaskStatus).optional(),
  priority: z.nativeEnum(Priority).optional(),
  dueDate: z.string().datetime().optional(),
  assigneeId: z.string().uuid().optional(),
});

export class TaskService {
  static async getTasks(filters: { teamId: string; projectId?: string; status?: TaskStatus; assigneeId?: string }) {
    return prisma.task.findMany({
      where: {
        project: { teamId: filters.teamId },
        projectId: filters.projectId,
        status: filters.status,
        assigneeId: filters.assigneeId,
      },
      include: {
        assignee: {
          select: { id: true, name: true, email: true },
        },
        project: {
          select: { id: true, name: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async createTask(data: z.infer<typeof createTaskSchema>) {
    // Spec: Due date cannot be set in the past during creation
    if (data.dueDate && new Date(data.dueDate) < new Date()) {
      throw new Error('Due date cannot be in the past');
    }

    // The user's role was checked in data.teamId, so the project must belong to that team
    const project = await prisma.project.findFirst({
      where: { id: data.projectId, teamId: data.teamId },
    });
    if (!project) {
      throw new Error('Project not found in this team');
    }

    if (data.assigneeId) {
      await TaskService.requireTeamMember(data.assigneeId, data.teamId);
    }

    const { teamId, ...taskData } = data;
    return prisma.task.create({
      data: {
        ...taskData,
        dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
      },
    });
  }

  static async updateTask(id: string, userId: string, data: z.infer<typeof updateTaskSchema>) {
    const task = await prisma.task.findUnique({
      where: { id },
      include: { project: true },
    });

    if (!task) {
      throw new Error('Task not found');
    }

    const membership = await prisma.teamMember.findUnique({
      where: {
        userId_teamId: {
          userId,
          teamId: task.project.teamId,
        },
      },
    });

    if (!membership) {
      throw new Error('Not authorized to update this task');
    }

    // RBAC: Member can only update status of their OWN tasks
    if (membership.role === Role.MEMBER) {
      if (task.assigneeId !== userId) {
        throw new Error('Members can only update tasks assigned to them');
      }

      // Check if they are trying to update fields other than status
      const keys = Object.keys(data);
      if (keys.length > 1 || (keys.length === 1 && keys[0] !== 'status')) {
        throw new Error('Members can only update the status of their assigned tasks');
      }
    }

    if (data.assigneeId) {
      await TaskService.requireTeamMember(data.assigneeId, task.project.teamId);
    }

    return prisma.task.update({
      where: { id },
      data: {
        ...data,
        dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
      },
    });
  }

  static async deleteTask(id: string, teamId: string) {
    const { count } = await prisma.task.deleteMany({
      where: { id, project: { teamId } },
    });
    if (count === 0) {
      throw new Error('Task not found');
    }
  }

  private static async requireTeamMember(userId: string, teamId: string) {
    const membership = await prisma.teamMember.findUnique({
      where: { userId_teamId: { userId, teamId } },
    });
    if (!membership) {
      throw new Error('Assignee must be a member of the team');
    }
  }
}
