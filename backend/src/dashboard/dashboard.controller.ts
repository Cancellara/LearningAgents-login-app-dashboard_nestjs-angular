import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { User } from '../users/user.js';

@Controller('dashboard')
export class DashboardController {
  @Get()
  getDashboard(@CurrentUser() user: User) {
    return {
      user,
      stats: {
        totalUsers: 1,
        activeProjects: 5,
        pendingTasks: 12,
        completedTasks: 28,
      },
      recentActivity: [
        { id: '1', action: 'Logged in', timestamp: new Date().toISOString() },
        { id: '2', action: 'Updated profile', timestamp: new Date(Date.now() - 3600000).toISOString() },
        { id: '3', action: 'Created a new project', timestamp: new Date(Date.now() - 86400000).toISOString() },
      ],
    };
  }
}
