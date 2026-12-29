import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs/operators';
import { environment } from '../../enviroments/enviroment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  showLoginModal = signal(false);
  openLoginModal(): void {
    this.showLoginModal.set(true);
  }

  closeLoginModal():void {
    this.showLoginModal.set(false);
  }

  login(credentials: { username: string; password: string }) {
    return this.http.post<{ access: string; refresh: string }>(`${this.apiUrl}/token/`, credentials)
      .pipe(
        tap(response => {
          localStorage.setItem('access_token', response.access);
          localStorage.setItem('refresh_token', response.refresh);
        })
      );
  }

  register(userData: { username: string; email?: string; password: string }) {
    return this.http.post<{ access: string; refresh: string }>(`${this.apiUrl}/register/`, userData)
      .pipe(
        tap(response => {
          localStorage.setItem('access_token', response.access);
          localStorage.setItem('refresh_token', response.refresh);
        })
      );
  }

  logout() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem('access_token');
  }
}