import { isPlatformBrowser } from '@angular/common';
import { Component, DestroyRef, inject, input, PLATFORM_ID, signal } from '@angular/core';

const REST = 'TechCode';
const FULL = 'TechnologicalCode';
const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

@Component({
  selector: 'app-brand-mark',
  standalone: true,
  template: '{{ text() }}',
  styles: `
    :host {
      display: inline-block;
      white-space: nowrap;
    }
  `,
  host: {
    '(mouseenter)': 'onEnter()',
    '(mouseleave)': 'onLeave()',
  },
})
export class BrandMarkComponent {
  /** false cuando el padre (p. ej. el link del header) dispara enter/leave. */
  readonly hoverSelf = input(true);

  protected readonly text = signal(REST);

  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private timer: ReturnType<typeof setInterval> | null = null;
  private gen = 0;

  constructor() {
    this.destroyRef.onDestroy(() => this.stop());
  }

  enter(): void {
    this.morph(FULL);
  }

  leave(): void {
    this.morph(REST);
  }

  protected onEnter(): void {
    if (this.hoverSelf()) {
      this.enter();
    }
  }

  protected onLeave(): void {
    if (this.hoverSelf()) {
      this.leave();
    }
  }

  private morph(target: string): void {
    this.stop();

    if (!isPlatformBrowser(this.platformId)) {
      this.text.set(target);
      return;
    }

    const reduce =
      typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      this.text.set(target);
      return;
    }

    const gen = ++this.gen;
    let revealed = 0;
    let ticks = 0;

    this.timer = setInterval(() => {
      if (gen !== this.gen) {
        return;
      }

      ticks += 1;
      if (ticks % 2 === 0) {
        revealed += 1;
      }

      const current = this.text();
      const nextLen =
        current.length < target.length
          ? current.length + 1
          : current.length > target.length
            ? current.length - 1
            : target.length;

      let out = '';
      for (let i = 0; i < nextLen; i++) {
        if (i < revealed && i < target.length) {
          out += target[i];
        } else if (i < target.length) {
          out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
      }

      this.text.set(out);

      if (revealed >= target.length && nextLen === target.length) {
        this.text.set(target);
        this.stop();
      }
    }, 28);
  }

  private stop(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
