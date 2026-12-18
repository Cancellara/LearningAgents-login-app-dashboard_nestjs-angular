import type { User } from '../users/user.js';
export declare class DashboardController {
    getDashboard(user: User): {
        user: User;
        stats: {
            totalUsers: number;
            activeProjects: number;
            pendingTasks: number;
            completedTasks: number;
        };
        recentActivity: {
            id: string;
            action: string;
            timestamp: string;
        }[];
    };
}
