import { Component, EventEmitter, inject, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);
  @Input() isModal = false;
  @Output() loginSuccess = new EventEmitter<void>();

  isRegisterMode = false;
  username = '';
  email = '';
  password = '';
  confirmPassword = '';
  loading = false;
  errorMessage = '';

  toggleMode(): void {
    this.isRegisterMode = !this.isRegisterMode;
    this.errorMessage = '';
    this.confirmPassword = '';
  }

  onSubmit(): void {
    if (this.isRegisterMode) {
      this.onRegister();
    } else {
      this.onLogin();
    }
  }

  onLogin(): void {
    if (!this.username || !this.password) return;

    this.loading = true;
    this.errorMessage = '';

    this.authService
      .login({ username: this.username.trim(), password: this.password })
      .subscribe({
        next: () => {
          this.loading = false;
          this.handleSuccess();
        },
        error: () => {
          this.loading = false;
          this.errorMessage = 'Usuario o contraseña incorrectos.';
        },
      });
  }

  onRegister(): void {
    if (!this.username || !this.password) return;

    if (this.password.length < 6) {
      this.errorMessage = 'La contraseña debe tener al menos 6 caracteres.';
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'Las contraseñas no coinciden.';
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.authService
      .register({
        username: this.username.trim(),
        email: this.email.trim(),
        password: this.password,
      })
      .subscribe({
        next: () => {
          this.loading = false;
          this.handleSuccess();
        },
        error: (err) => {
          this.loading = false;
          this.errorMessage =
            err.error?.username?.[0] ||
            err.error?.email?.[0] ||
            err.error?.password?.[0] ||
            'No se pudo crear la cuenta. Probá con otro usuario.';
        },
      });
  }

  private handleSuccess(): void {
    if (this.isModal) {
      this.loginSuccess.emit();
    } else {
      this.router.navigate(['/board']);
    }
  }
}
