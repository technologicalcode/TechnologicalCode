import { Injectable, signal } from '@angular/core';

/**
 * Un solo typewriter a la vez. Si el usuario cambia de sección,
 * la anterior se cierra al instante: no se pisan ni obligan a esperar.
 */
@Injectable({ providedIn: 'root' })
export class MotionSync {
  readonly owner = signal<string | null>(null);

  claim(id: string, snap: boolean): 'play' | 'snap' {
    if (snap) {
      if (this.owner() === id) {
        this.owner.set(null);
      }
      return 'snap';
    }
    this.owner.set(id);
    return 'play';
  }

  release(id: string): void {
    if (this.owner() === id) {
      this.owner.set(null);
    }
  }
}
