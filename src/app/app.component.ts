import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from './services/auth.service'; // Copiá la ruta exacta que ya usás en board.component.ts

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, FormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  title = 'gestor-cine-frontend';

  isLoggedIn = false;
  username = 'Juan';

  loginData = {
    email: '',
    password: ''
  };

  constructor(private authService: AuthService) {}

  get mostrarLoginModal(): boolean {
    return this.authService.showLoginModal();
  }

  abrirModalLogin() {
    this.authService.openLoginModal();
  }

  cerrarModalLogin() {
    this.authService.closeLoginModal();
  }

  iniciarSesion() {
    // Acá conectás con tu servicio de autenticación actual
    if (this.loginData.email && this.loginData.password) {
      this.isLoggedIn = true;
      this.authService.closeLoginModal();
    }
  }

  cerrarSesion() {
    this.isLoggedIn = false;
  }
}