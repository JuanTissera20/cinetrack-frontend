import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, NgClass } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MediaService } from '../../services/media.service';
import { AuthService } from '../../services/auth.service';
import { SearchComponent } from '../search/search.component';
import { LoginComponent } from '../login/login.component';

@Component({
  selector: 'app-board',
  standalone: true,
  imports: [
    CommonModule,
    NgClass,
    FormsModule,
    SearchComponent,
    LoginComponent,
  ],
  templateUrl: './board.component.html',
  styleUrl: './board.component.css',
})
export class BoardComponent implements OnInit {
  private mediaService = inject(MediaService);
  public authService = inject(AuthService); // 👈 Público para usarlo en board.component.html
  private router = inject(Router);

  library: any[] = [];
  loading = false; // 👈 Arranca en false para no trabar la vista de invitados
  activeTab: 'board' | 'stats' = 'board';
  typeFilter: 'all' | 'movie' | 'tv' = 'all';

  // Estado del Modal de Detalle
  selectedItem: any = null;
  detailData: any = null;
  loadingDetail = false;
  savingReview = false;
  editNotes = '';
  editRating: number | null = null;
  editFavorite = false;
  showIntro = true;

  ngOnInit(): void {
    // Si tiene sesión iniciada, cargamos su biblioteca.
    // Si es invitado, no hace nada y solo se muestra <app-search> en el HTML.

    this.showIntro = localStorage.getItem('cinetrack_hide_intro') !== 'true';

    if (this.authService.isLoggedIn()) {
      this.loadLibrary();
    }
  }
  private readonly EXIT_ANIMATION_MS = 280;
  private readonly DELETE_ANIMATION_MS = 320;
  private readonly STATUS_ORDER: Record<string, number> = {
    pending: 0,
    watching: 1,
    finished: 2,
  };

  exitingItems = new Map<number, 'right' | 'left'>();
  enteringItems = new Map<number, 'right' | 'left'>();
  deletingItems = new Set<number>();

  getCardAnimationClass(id: number): Record<string, boolean> {
    const exitDir = this.exitingItems.get(id);
    const enterDir = this.enteringItems.get(id);

    return {
      'card-exit-right': exitDir === 'right',
      'card-exit-left': exitDir === 'left',
      'card-enter': !!enterDir,
      'enter-from-left': enterDir === 'right',
      'enter-from-right': enterDir === 'left',
      'card-deleting': this.deletingItems.has(id),
    };
  }

  goHome(): void {
    this.activeTab = 'board';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  openLogin(): void {
    this.authService.openLoginModal();
  }

  get isLoggedIn(): boolean {
    return this.authService.isLoggedIn();
  }

  dismissIntro(): void {
    this.showIntro = false;
    localStorage.setItem('cinetrack_hide_intro', 'true');
  }

  toggleIntro(): void {
    this.showIntro = !this.showIntro;
    if (this.showIntro) {
      localStorage.removeItem('cinetrack_hide_intro');
    }
  }

  loadLibrary(): void {
    this.loading = true;
    this.mediaService.getLibrary().subscribe({
      next: (data) => {
        this.library = data;
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        if (err.status === 401) {
          this.logout();
        }
      },
    });
  }

  mostrarLoginModal = false;
  loginError = '';
  isSubmitting = false;

  loginData = {
    username: '',
    password: '',
  };

  get username(): string {
    return this.authService.currentUsername() ?? '';
  }

  abrirModalLogin(): void {
    this.loginError = '';
    this.mostrarLoginModal = true;
  }

  cerrarModalLogin(): void {
    this.loginError = '';
    this.mostrarLoginModal = false;
  }

  iniciarSesion(): void {
    if (!this.loginData.username.trim() || !this.loginData.password) {
      this.loginError = 'Completá tu usuario y contraseña.';
      return;
    }

    this.isSubmitting = true;
    this.loginError = '';

    this.authService
      .login({
        username: this.loginData.username.trim(),
        password: this.loginData.password,
      })
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          this.loginData = { username: '', password: '' };
          this.mostrarLoginModal = false;
          this.loadLibrary();
        },
        error: (err) => {
          this.isSubmitting = false;
          this.loginError =
            err.status === 401
              ? 'Usuario o contraseña incorrectos.'
              : 'No se pudo iniciar sesión. Intentá de nuevo.';
        },
      });
  }

  cerrarSesion(): void {
    this.authService.logout();
    // Si querés limpiar el tablero al salir, vaciá acá tu array de biblioteca
  }

  // Filtrado por columna y tipo (Película / Serie / Todos)
  getItemsByStatus(status: string): any[] {
    return this.library.filter((item) => {
      const matchesStatus = item.status === status;
      const matchesType =
        this.typeFilter === 'all' ||
        item.media_item.media_type === this.typeFilter;
      return matchesStatus && matchesType;
    });
  }

  // Cambiar estado (pending -> watching -> finished)
  changeStatus(item: any, newStatus: string): void {
    if (
      item.status === newStatus ||
      this.exitingItems.has(item.id) ||
      this.deletingItems.has(item.id)
    ) {
      return;
    }

    const fromOrder = this.STATUS_ORDER[item.status] ?? 0;
    const toOrder = this.STATUS_ORDER[newStatus] ?? 0;
    const direction: 'right' | 'left' = toOrder >= fromOrder ? 'right' : 'left';

    // Inicia la animación de salida en paralelo con el request a Django
    this.exitingItems.set(item.id, direction);
    const startTime = Date.now();

    this.mediaService
      .updateLibraryItem(item.id, { status: newStatus })
      .subscribe({
        next: (updated) => {
          const elapsed = Date.now() - startTime;
          const remaining = Math.max(0, this.EXIT_ANIMATION_MS - elapsed);

          setTimeout(() => {
            this.exitingItems.delete(item.id);
            item.status = updated.status;
            this.enteringItems.set(item.id, direction);

            // Limpia la clase al terminar la entrada para no interferir con hover
            setTimeout(() => {
              this.enteringItems.delete(item.id);
            }, 450);
          }, remaining);
        },
        error: () => {
          // Si falla la API, cancelamos la salida y la tarjeta vuelve a mostrarse
          this.exitingItems.delete(item.id);
        },
      });
  }

  // Cambiar prioridad (low, medium, high)
  changePriority(item: any, newPriority: string): void {
    this.mediaService
      .updateLibraryItem(item.id, { priority: newPriority })
      .subscribe({
        next: (updated) => {
          item.priority = updated.priority;
        },
      });
  }

  // Incrementar/decrementar episodio o temporada en series
  updateProgress(
    item: any,
    field: 'current_season' | 'current_episode',
    delta: number,
  ): void {
    const currentValue = item[field] || 1;
    const nextValue = Math.max(1, currentValue + delta);

    this.mediaService
      .updateLibraryItem(item.id, { [field]: nextValue })
      .subscribe({
        next: (updated) => {
          item[field] = updated[field];
        },
      });
  }

  // Eliminar del backlog
  deleteItem(id: number): void {
    if (this.deletingItems.has(id) || this.exitingItems.has(id)) {
      return;
    }

    if (!confirm('¿Seguro que querés eliminar este título de tu lista?')) {
      return;
    }

    this.deletingItems.add(id);
    const startTime = Date.now();

    this.mediaService.removeFromLibrary(id).subscribe({
      next: () => {
        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, this.DELETE_ANIMATION_MS - elapsed);

        setTimeout(() => {
          this.library = this.library.filter((item) => item.id !== id);
          this.deletingItems.delete(id);

          if (this.selectedItem?.id === id) {
            this.closeModal();
          }
        }, remaining);
      },
      error: () => {
        // Si falla la API, cancelamos el borrado y la tarjeta reaparece
        this.deletingItems.delete(id);
      },
    });
  }

  // --- MÉTODOS DEL MODAL DE DETALLE ---

  openDetailModal(item: any): void {
    this.selectedItem = item;
    this.detailData = null;
    this.loadingDetail = true;

    this.editNotes = item.review || '';
    this.editRating = item.personal_rating ?? null;
    this.editFavorite = !!item.is_favorite;

    const type = item.media_item.media_type;
    const tmdbId = item.media_item.tmdb_id;

    this.mediaService.getDetails(type, tmdbId, 'AR').subscribe({
      next: (details) => {
        this.detailData = details;
        this.loadingDetail = false;
      },
      error: () => {
        this.loadingDetail = false;
      },
    });
  }

  saveReview(): void {
    if (!this.selectedItem) return;
    this.savingReview = true;

    const ratingVal =
      this.editRating === null || this.editRating === 0
        ? null
        : Number(this.editRating);

    const payload = {
      review: this.editNotes,
      personal_rating: ratingVal,
      is_favorite: this.editFavorite,
    };

    this.mediaService
      .updateLibraryItem(this.selectedItem.id, payload)
      .subscribe({
        next: (updated) => {
          this.selectedItem.review = updated.review;
          this.selectedItem.personal_rating = updated.personal_rating;
          this.selectedItem.is_favorite = updated.is_favorite;
          this.savingReview = false;
          this.closeModal();
        },
        error: () => {
          this.savingReview = false;
        },
      });
  }

  closeModal(): void {
    this.selectedItem = null;
    this.detailData = null;
  }

  logout(): void {
    this.authService.logout();
    this.library = []; // 👈 Limpiamos la lista en memoria sin expulsar al usuario a /login
  }

  // --- ESTADÍSTICAS ---

  get totalItems(): number {
    return this.library.length;
  }

  get completedMovies(): number {
    return this.library.filter(
      (i) => i.status === 'finished' && i.media_item.media_type === 'movie',
    ).length;
  }

  get completedSeries(): number {
    return this.library.filter(
      (i) => i.status === 'finished' && i.media_item.media_type === 'tv',
    ).length;
  }

  get favoriteItems(): any[] {
    return this.library.filter((i) => i.is_favorite);
  }

  get averageRating(): string {
    const rated = this.library.filter(
      (i) => i.personal_rating !== null && i.personal_rating > 0,
    );
    if (rated.length === 0) return '—';
    const sum = rated.reduce((acc, curr) => acc + curr.personal_rating, 0);
    return (sum / rated.length).toFixed(1);
  }

  get totalEpisodesWatched(): number {
    return this.library
      .filter(
        (i) =>
          i.media_item.media_type === 'tv' &&
          (i.status === 'watching' || i.status === 'finished'),
      )
      .reduce((acc, curr) => acc + (curr.current_episode || 1), 0);
  }

  get completionRate(): number {
    if (this.totalItems === 0) return 0;
    const completedTotal = this.completedMovies + this.completedSeries;
    return Math.round((completedTotal / this.totalItems) * 100);
  }

  get topRatedItems(): any[] {
    return [...this.library]
      .filter((i) => i.personal_rating !== null && i.personal_rating > 0)
      .sort((a, b) => b.personal_rating - a.personal_rating)
      .slice(0, 5);
  }
  showLoginModal = false; // 👈 Controla el modal de login

  openLoginModal(): void {
    this.showLoginModal = true;
  }

  closeLoginModal(): void {
    this.showLoginModal = false;
  }

  onLoginSuccess(): void {
    this.showLoginModal = false;
    this.loadLibrary(); // 👈 Apenas inicia sesión, carga tu tablero encima sin recargar la página
  }
}
