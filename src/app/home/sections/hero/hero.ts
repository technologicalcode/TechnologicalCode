import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  NgZone,
  PLATFORM_ID,
  signal,
  viewChild,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { BrandMarkComponent } from '../../../layout/brand-mark/brand-mark';
import { whatsappHref } from '../../../contact/whatsapp';
import { IntroState } from '../../intro/intro-state';
import { MotionSync } from '../../motion-sync';
import { ActiveLanguage } from '../../../locale/active-language';
import { getHeroPhrases, type HeroPhraseOptionIndex } from '../../../i18n/translations';

type Phase = 'typing' | 'pause' | 'deleting';

@Component({
  selector: 'app-hero-section',
  imports: [TranslatePipe, BrandMarkComponent],
  templateUrl: './hero.html',
  styleUrl: './hero.css',
})
export class HeroSectionComponent {
  protected readonly activeLang = inject(ActiveLanguage);
  protected readonly quoteHref = whatsappHref();

  /** El hero entra escalonado justo cuando la cortina de la intro se funde. */
  protected readonly introDone = inject(IntroState).finished;
  private readonly motion = inject(MotionSync);
  private readonly doc = inject(DOCUMENT);
  private readonly ngZone = inject(NgZone);
  private readonly heroRef = viewChild<ElementRef<HTMLElement>>('heroSection');
  private readonly inView = signal(true);
  private heroIo: IntersectionObserver | null = null;

  /**
   * 0 = natural · 1 = startup · 2 = tech.
   */
  protected readonly phraseOptionIndex: HeroPhraseOptionIndex = 0;

  protected readonly typedLine = signal('');

  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  private timer: ReturnType<typeof setInterval> | null = null;
  private phraseIndex = 0;
  private phase: Phase = 'typing';
  private pauseTicks = 0;

  constructor() {
    effect(() => {
      this.activeLang.code();
      const ready = this.introDone();
      const visible = this.inView();
      const owner = this.motion.owner();
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }
      this.stopTimer();
      this.phraseIndex = 0;
      this.phase = 'typing';
      this.pauseTicks = 0;

      if (!ready) {
        this.typedLine.set('');
        return;
      }

      const reduce =
        typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      const first = this.getPhrases()[0] ?? '';

      if (reduce) {
        this.typedLine.set(first);
        return;
      }

      if (!visible || (owner !== null && owner !== 'hero')) {
        if (this.typedLine() === '') {
          this.typedLine.set(first);
        }
        if (!visible) {
          this.motion.release('hero');
        }
        return;
      }

      this.motion.claim('hero', false);
      this.typedLine.set('');
      this.timer = setInterval(() => this.step(), 40);
    });

    afterNextRender(() => this.observeHero());

    this.destroyRef.onDestroy(() => {
      this.stopTimer();
      this.heroIo?.disconnect();
      this.motion.release('hero');
    });
  }

  private observeHero(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const el = this.heroRef()?.nativeElement;
    const win = this.doc.defaultView;
    if (!el || !win || typeof IntersectionObserver === 'undefined') {
      this.inView.set(true);
      return;
    }

    this.heroIo = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) {
          return;
        }
        this.ngZone.run(() => this.inView.set(entry.isIntersecting));
      },
      { threshold: 0.32 },
    );
    this.heroIo.observe(el);
  }

  private stopTimer(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private getPhrases(): readonly string[] {
    return getHeroPhrases(this.activeLang.code(), this.phraseOptionIndex);
  }

  private step(): void {
    const phrases = this.getPhrases();
    const target = phrases[this.phraseIndex] ?? '';
    const current = this.typedLine();

    if (this.phase === 'typing') {
      if (current.length < target.length) {
        this.typedLine.set(target.slice(0, current.length + 1));
      } else {
        this.phase = 'pause';
        this.pauseTicks = 0;
      }
      return;
    }

    if (this.phase === 'pause') {
      this.pauseTicks += 1;
      if (this.pauseTicks >= 48) {
        this.phase = 'deleting';
      }
      return;
    }

    if (current.length > 0) {
      this.typedLine.set(current.slice(0, -1));
    } else {
      this.phraseIndex = (this.phraseIndex + 1) % phrases.length;
      this.phase = 'typing';
    }
  }
}
