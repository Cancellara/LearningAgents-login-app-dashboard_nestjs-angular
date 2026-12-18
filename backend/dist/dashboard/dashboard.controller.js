var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
let DashboardController = class DashboardController {
    getDashboard(user) {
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
};
__decorate([
    Get(),
    __param(0, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], DashboardController.prototype, "getDashboard", null);
DashboardController = __decorate([
    Controller('dashboard')
], DashboardController);
export { DashboardController };
//# sourceMappingURL=dashboard.controller.js.map