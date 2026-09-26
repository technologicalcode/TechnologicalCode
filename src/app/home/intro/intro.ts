import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  Component,
  DestroyRef,
  inject,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { IntroState } from './intro-state';

/** "TechnologicalCode" = Tech + nological + Code; al reducir se borra el centro. */
const PREFIX = 'Tech';
const MIDDLE = 'nological';
const SUFFIX = 'Code';
const FULL_NAME = PREFIX + MIDDLE + SUFFIX;

const TYPE_MS = 70;
const SHRINK_MS = 60;

/** Solo una vez por carga completa (recarga sí; navegación interna de vuelta al home, no). */
let introPlayed = false;

@Component({
  selector: 'app-intro-splash',
  standalone: true,
  templateUrl: './intro.html',
  styleUrl: './intro.css',
})
export class IntroSplashComponent {
  private readonly doc = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly introState = inject(IntroState);

  protected readonly visible = signal(false);
  protected readonly leaving = signal(false);
  protected readonly logoOn = signal(false);
  protected readonly caretOn = signal(false);
  /** true cuando ya quedó "TechCode": aplica el degradado final. */
  protected readonly finalOn = signal(false);
  protected readonly text = signal('');

  private readonly timeouts: ReturnType<typeof setTimeout>[] = [];

  constructor() {
    if (isPlatformBrowser(this.platformId) && !introPlayed) {
      introPlayed = true;
      this.visible.set(true);
    } else {
      // No hay intro (SSR o ya se vio): el resto de la página entra de inmediato.
      this.introState.finished.set(true);
    }

    this.destroyRef.onDestroy(() => {
      this.timeouts.forEach(clearTimeout);
      this.introState.finished.set(true);
    });

    afterNextRender(() => {
      if (!this.visible()) {
        return;
      }
      this.bindSkip();

      const reduce =
        typeof matchMedia !== 'undefined' &&
        matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) {
        this.logoOn.set(true);
        this.text.set(PREFIX + SUFFIX);
        this.finalOn.set(true);
        this.after(600, () => this.exit());
        return;
      }

      this.after(150, () => this.logoOn.set(true));
      this.after(1600, () => {
        this.caretOn.set(true);
        this.typeStep(1);
      });
    });
  }

  /** Clic, rueda o tecla: se puede seguir sin esperar la intro. */
  protected skip(): void {
    if (!this.visible() || this.leaving()) {
      return;
    }
    this.timeouts.forEach(clearTimeout);
    this.timeouts.length = 0;
    this.logoOn.set(true);
    this.text.set(PREFIX + SUFFIX);
    this.finalOn.set(true);
    this.caretOn.set(false);
    this.exit(280);
  }

  /** Escribe "TechnologicalCode" letra por letra. */
  private typeStep(len: number): void {
    this.text.set(FULL_NAME.slice(0, len));
    if (len < FULL_NAME.length) {
      this.after(TYPE_MS, () => this.typeStep(len + 1));
      return;
    }
    // 3) Pausa y reducción a "TechCode".
    this.after(700, () => this.shrinkStep(MIDDLE.length));
  }

  /** Borra el tramo central "nological" hasta dejar "TechCode". */
  private shrinkStep(middleLen: number): void {
    this.text.set(PREFIX + MIDDLE.slice(0, middleLen) + SUFFIX);
    if (middleLen > 0) {
      this.after(SHRINK_MS, () => this.shrinkStep(middleLen - 1));
      return;
    }
    this.caretOn.set(false);
    this.finalOn.set(true);
    this.after(1000, () => this.exit());
  }

  private exit(fadeMs = 520): void {
    this.leaving.set(true);
    this.introState.finished.set(true);
    this.after(fadeMs, () => this.visible.set(false));
  }

  private after(ms: number, fn: () => void): void {
    this.timeouts.push(setTimeout(fn, ms));
  }

  private bindSkip(): void {
    const win = this.doc.defaultView;
    if (!win) {
      return;
    }

    const onWheel = (): void => this.skip();
    const onTouch = (): void => this.skip();
    const onKey = (event: KeyboardEvent): void => {
      if (['Escape', 'Enter', ' ', 'ArrowDown', 'PageDown'].includes(event.key)) {
        this.skip();
      }
    };

    win.addEventListener('wheel', onWheel, { passive: true });
    win.addEventListener('touchstart', onTouch, { passive: true });
    win.addEventListener('keydown', onKey);
    this.destroyRef.onDestroy(() => {
      win.removeEventListener('wheel', onWheel);
      win.removeEventListener('touchstart', onTouch);
      win.removeEventListener('keydown', onKey);
    });
  }
}
