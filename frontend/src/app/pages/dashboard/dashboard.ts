import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AsyncPipe, DatePipe } from '@angular/common';
import { AuthService, User } from '../../services/auth.service';

interface DashboardData {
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
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [AsyncPipe, DatePipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class DashboardComponent implements OnInit {
  dashboardData$!: Observable<DashboardData>;
  user: User | null = null;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
  ) {}

  ngOnInit(): void {
    this.user = this.authService.currentUser;
    this.dashboardData$ = this.http.get<DashboardData>('http://localhost:3000/dashboard');
  }

  logout(): void {
    this.authService.logout();
  }
}
