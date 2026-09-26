import { Injectable, signal } from '@angular/core';

/**
 * Estado global de la intro: el hero (y quien lo necesite) espera
 * a que la cortina empiece a fundirse para hacer su entrada.
 */
@Injectable({ providedIn: 'root' })
export class IntroState {
  readonly finished = signal(false);
}
