import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { computed, inject, Injectable, NgZone, PLATFORM_ID, signal } from '@angular/core';
import { HeaderZoneService } from '../layout/header-zone.service';

export const HOME_SLIDES = [
  { id: 'hero', hash: '' },
  { id: 'services', hash: 'services' },
  { id: 'modelado-3d', hash: 'modelado-3d' },
  { id: 'portfolio', hash: 'portfolio' },
  { id: 'process', hash: 'process' },
  { id: 'why', hash: 'why' },
  { id: 'pricing', hash: 'pricing' },
  { id: 'projects', hash: 'projects' },
  { id: 'hook', hash: 'hook' },
  { id: 'contact', hash: 'contact' },
] as const;

const SLIDE_MS = 1150;
const WHEEL_THRESHOLD = 42;
const SWIPE_THRESHOLD = 56;

/**
 * Flujo tipo Cowa / fullPage: una pantalla por sección.
 * La rueda, el swipe o las flechas pasan al siguiente bloque.
 */
@Injectable({ providedIn: 'root' })
export class HomeFlow {
  private readonly doc = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly ngZone = inject(NgZone);
  private readonly headerZone = inject(HeaderZoneService);

  readonly enabled = signal(false);
  readonly index = signal(0);
  readonly animating = signal(false);
  readonly instant = signal(false);

  readonly transform = computed(() => {
    if (!this.enabled()) {
      return 'none';
    }
    return `translate3d(0, ${-this.index() * 100}dvh, 0)`;
  });

  private attached = false;
  private wheelAcc = 0;
  private touchY: number | null = null;
  private animTimer: ReturnType<typeof setTimeout> | null = null;
  private cleanups: Array<() => void> = [];

  enable(): void {
    if (!isPlatformBrowser(this.platformId) || this.enabled()) {
      return;
    }
    const reduce =
      typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      return;
    }
    this.enabled.set(true);
    this.doc.documentElement.classList.add('tc-flow');
    this.jumpToHash(true);
    this.syncHeaderZone();
  }

  disable(): void {
    this.enabled.set(false);
    this.doc.documentElement.classList.remove('tc-flow');
    this.animating.set(false);
    if (this.animTimer !== null) {
      clearTimeout(this.animTimer);
      this.animTimer = null;
    }
  }

  attach(): void {
    if (!isPlatformBrowser(this.platformId) || this.attached) {
      return;
    }
    this.attached = true;
    const win = this.doc.defaultView;
    if (!win) {
      return;
    }

    const onWheel = (event: WheelEvent): void => this.handleWheel(event);
    const onKey = (event: KeyboardEvent): void => this.handleKey(event);
    const onTouchStart = (event: TouchEvent): void => {
      this.touchY = event.changedTouches[0]?.clientY ?? null;
    };
    const onTouchEnd = (event: TouchEvent): void => this.handleTouchEnd(event);
    const onHash = (): void => this.jumpToHash(false);
    const onClick = (event: MouseEvent): void => this.handleHashClick(event);

    win.addEventListener('wheel', onWheel, { passive: false });
    win.addEventListener('keydown', onKey);
    win.addEventListener('touchstart', onTouchStart, { passive: true });
    win.addEventListener('touchend', onTouchEnd, { passive: true });
    win.addEventListener('hashchange', onHash);
    this.doc.addEventListener('click', onClick);

    this.cleanups.push(() => {
      win.removeEventListener('wheel', onWheel);
      win.removeEventListener('keydown', onKey);
      win.removeEventListener('touchstart', onTouchStart);
      win.removeEventListener('touchend', onTouchEnd);
      win.removeEventListener('hashchange', onHash);
      this.doc.removeEventListener('click', onClick);
    });
  }

  detach(): void {
    this.cleanups.forEach((fn) => fn());
    this.cleanups = [];
    this.attached = false;
    this.disable();
  }

  go(next: number, instant = false): void {
    const max = HOME_SLIDES.length - 1;
    const clamped = Math.max(0, Math.min(max, next));
    if (clamped === this.index() && !instant) {
      return;
    }

    this.ngZone.run(() => {
      this.instant.set(instant);
      this.index.set(clamped);
      this.animating.set(!instant);
      this.syncHeaderZone();
      this.syncHash();
    });

    if (this.animTimer !== null) {
      clearTimeout(this.animTimer);
    }
    this.animTimer = setTimeout(() => {
      this.ngZone.run(() => {
        this.animating.set(false);
        this.instant.set(false);
      });
    }, instant ? 20 : SLIDE_MS);
  }

  next(): void {
    this.go(this.index() + 1);
  }

  prev(): void {
    this.go(this.index() - 1);
  }

  private jumpToHash(instant: boolean): void {
    const raw = this.doc.defaultView?.location.hash.replace('#', '') ?? '';
    const i = HOME_SLIDES.findIndex((s) => s.hash && s.hash === raw);
    this.go(i >= 0 ? i : 0, instant);
  }

  private syncHash(): void {
    const win = this.doc.defaultView;
    if (!win) {
      return;
    }
    const hash = HOME_SLIDES[this.index()]?.hash ?? '';
    const next = hash ? `#${hash}` : win.location.pathname + win.location.search;
    if (hash) {
      if (win.location.hash !== `#${hash}`) {
        win.history.replaceState(null, '', `#${hash}`);
      }
    } else if (win.location.hash) {
      win.history.replaceState(null, '', next);
    }
  }

  private syncHeaderZone(): void {
    const id = HOME_SLIDES[this.index()]?.id;
    this.headerZone.inPortfolioSection.set(id === 'portfolio');
    this.headerZone.inGanchoSection.set(id === 'hook');
  }

  private handleWheel(event: WheelEvent): void {
    if (!this.enabled() || this.animating()) {
      if (this.enabled() && this.animating()) {
        event.preventDefault();
      }
      return;
    }
    if (this.isFormTarget(event.target) || this.isModelTarget(event.target)) {
      return;
    }
    if (this.slideCanScroll(event.target, event.deltaY)) {
      this.wheelAcc = 0;
      return;
    }

    this.wheelAcc += event.deltaY;
    if (Math.abs(this.wheelAcc) < WHEEL_THRESHOLD) {
      event.preventDefault();
      return;
    }

    event.preventDefault();
    const dir = this.wheelAcc > 0 ? 1 : -1;
    this.wheelAcc = 0;
    this.go(this.index() + dir);
  }

  private handleKey(event: KeyboardEvent): void {
    if (!this.enabled() || this.animating() || this.isFormTarget(event.target)) {
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
      case 'PageDown':
      case ' ':
        event.preventDefault();
        this.next();
        break;
      case 'ArrowUp':
      case 'PageUp':
        event.preventDefault();
        this.prev();
        break;
      case 'Home':
        event.preventDefault();
        this.go(0);
        break;
      case 'End':
        event.preventDefault();
        this.go(HOME_SLIDES.length - 1);
        break;
      default:
        break;
    }
  }

  private handleTouchEnd(event: TouchEvent): void {
    if (!this.enabled() || this.animating() || this.touchY === null || this.isModelTarget(event.target)) {
      this.touchY = null;
      return;
    }
    const y = event.changedTouches[0]?.clientY;
    if (y == null) {
      this.touchY = null;
      return;
    }
    const dy = this.touchY - y;
    this.touchY = null;
    if (Math.abs(dy) < SWIPE_THRESHOLD) {
      return;
    }
    if (this.slideCanScroll(event.target, dy)) {
      return;
    }
    this.go(this.index() + (dy > 0 ? 1 : -1));
  }

  private handleHashClick(event: MouseEvent): void {
    if (!this.enabled()) {
      return;
    }
    const el = (event.target as Element | null)?.closest?.('a[href^="#"]');
    if (!(el instanceof HTMLAnchorElement)) {
      return;
    }
    const hash = el.hash.replace('#', '');
    const i = HOME_SLIDES.findIndex((s) => s.hash === hash);
    if (i < 0) {
      return;
    }
    event.preventDefault();
    this.go(i);
  }

  private isModelTarget(target: EventTarget | null): boolean {
    return target instanceof Element && !!target.closest('model-viewer');
  }

  private isFormTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) {
      return false;
    }
    return !!target.closest('input, textarea, select, [contenteditable="true"]');
  }

  private slideCanScroll(target: EventTarget | null, deltaY: number): boolean {
    if (!(target instanceof Element)) {
      return false;
    }
    const slide = this.doc.querySelector(
      `.presentation--flow .presentation__main > :nth-child(${this.index() + 1})`,
    );
    if (!(slide instanceof HTMLElement)) {
      return false;
    }
    if (slide.scrollHeight <= slide.clientHeight + 2) {
      return false;
    }
    if (deltaY > 0) {
      return slide.scrollTop + slide.clientHeight < slide.scrollHeight - 2;
    }
    return slide.scrollTop > 2;
  }
}
