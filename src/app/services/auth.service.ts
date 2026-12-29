import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs/operators';
import { environment } from '../../enviroments/enviroment';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  showLoginModal = signal(false);
  private loggedIn = signal(!!localStorage.getItem('access_token'));
  currentUsername = signal<string | null>(localStorage.getItem('username'));

  openLoginModal(): void {
    this.showLoginModal.set(true);
  }

  closeLoginModal(): void {
    this.showLoginModal.set(false);
  }

  login(credentials: { username: string; password: string }) {
    return this.http
      .post<{
        access: string;
        refresh: string;
      }>(`${this.apiUrl}/token/`, credentials)
      .pipe(
        tap((response) => {
          localStorage.setItem('access_token', response.access);
          localStorage.setItem('refresh_token', response.refresh);
          localStorage.setItem('username', credentials.username);
          this.currentUsername.set(credentials.username);
          this.loggedIn.set(true);
        }),
      );
  }

  register(userData: { username: string; email?: string; password: string }) {
    return this.http
      .post<{
        access: string;
        refresh: string;
      }>(`${this.apiUrl}/register/`, userData)
      .pipe(
        tap((response) => {
          localStorage.setItem('access_token', response.access);
          localStorage.setItem('refresh_token', response.refresh);
          localStorage.setItem('username', userData.username);
          this.currentUsername.set(userData.username);
          this.loggedIn.set(true);
        }),
      );
  }

  logout(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('username');
    this.currentUsername.set(null);
    this.loggedIn.set(false);
  }

  isLoggedIn(): boolean {
    return this.loggedIn();
  }
}
