import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  Component,
  DestroyRef,
  effect,
  EffectRef,
  ElementRef,
  inject,
  NgZone,
  PLATFORM_ID,
  signal,
  viewChild,
} from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { whatsappHref } from '../../../contact/whatsapp';
import { ActiveLanguage } from '../../../locale/active-language';
import { isSectionEnteringViewport, SCROLL_REVEAL_IO } from '../../scroll-reveal';

export type PricingTabId = 'web' | 'automation' | 'internal' | 'nfc' | 'menu3d' | 'ropa3d';

type PricingPlan = {
  id: string;
  featured: boolean;
  customQuote: boolean;
  nameKey: string;
  amountKey: string;
  bodyKey: string;
  waKey: string;
  metaKey?: string;
  itemKeys: readonly string[];
};

@Component({
  selector: 'app-pricing-section',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './pricing.html',
  styleUrl: './pricing.css',
})
export class PricingSectionComponent {
  protected readonly activeLang = inject(ActiveLanguage);
  private readonly translate = inject(TranslateService);
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly ngZone = inject(NgZone);

  protected readonly visible = signal(false);
  protected readonly tab = signal<PricingTabId>('web');
  private readonly sectionRef = viewChild<ElementRef<HTMLElement>>('pricingSection');
  private sectionIo: IntersectionObserver | null = null;
  private sectionFallbackScrollCleanup: (() => void) | null = null;
  private langEffectRef: EffectRef | null = null;
  private playStarted = false;

  protected readonly tabs: { id: PricingTabId; labelKey: string }[] = [
    { id: 'web', labelKey: 'homePricing.tabs.web' },
    { id: 'automation', labelKey: 'homePricing.tabs.automation' },
    { id: 'internal', labelKey: 'homePricing.tabs.internal' },
    { id: 'nfc', labelKey: 'homePricing.tabs.nfc' },
    { id: 'menu3d', labelKey: 'homePricing.tabs.menu3d' },
    { id: 'ropa3d', labelKey: 'homePricing.tabs.ropa3d' },
  ];

  protected readonly plansByTab: Record<PricingTabId, PricingPlan[]> = {
    web: [
      {
        id: 'basic',
        featured: false,
        customQuote: false,
        nameKey: 'homePricing.web.basic.name',
        amountKey: 'homePricing.web.basic.amount',
        bodyKey: 'homePricing.web.basic.body',
        waKey: 'homePricing.web.basic.wa',
        metaKey: 'homePricing.web.basic.meta',
        itemKeys: [
          'homePricing.web.basic.items.a',
          'homePricing.web.basic.items.b',
          'homePricing.web.basic.items.c',
        ],
      },
      {
        id: 'full',
        featured: true,
        customQuote: false,
        nameKey: 'homePricing.web.full.name',
        amountKey: 'homePricing.web.full.amount',
        bodyKey: 'homePricing.web.full.body',
        waKey: 'homePricing.web.full.wa',
        metaKey: 'homePricing.web.full.meta',
        itemKeys: [
          'homePricing.web.full.items.a',
          'homePricing.web.full.items.b',
          'homePricing.web.full.items.c',
        ],
      },
      {
        id: 'store',
        featured: false,
        customQuote: false,
        nameKey: 'homePricing.web.store.name',
        amountKey: 'homePricing.web.store.amount',
        bodyKey: 'homePricing.web.store.body',
        waKey: 'homePricing.web.store.wa',
        metaKey: 'homePricing.web.store.meta',
        itemKeys: [
          'homePricing.web.store.items.a',
          'homePricing.web.store.items.b',
          'homePricing.web.store.items.c',
        ],
      },
      {
        id: 'pay',
        featured: false,
        customQuote: false,
        nameKey: 'homePricing.web.pay.name',
        amountKey: 'homePricing.web.pay.amount',
        bodyKey: 'homePricing.web.pay.body',
        waKey: 'homePricing.web.pay.wa',
        metaKey: 'homePricing.web.pay.meta',
        itemKeys: [
          'homePricing.web.pay.items.a',
          'homePricing.web.pay.items.b',
          'homePricing.web.pay.items.c',
        ],
      },
    ],
    automation: [
      {
        id: 'auto',
        featured: true,
        customQuote: true,
        nameKey: 'homePricing.automation.card.name',
        amountKey: 'homePricing.customAmount',
        bodyKey: 'homePricing.automation.card.body',
        waKey: 'homePricing.automation.card.wa',
        itemKeys: [
          'homePricing.automation.card.items.a',
          'homePricing.automation.card.items.b',
          'homePricing.automation.card.items.c',
        ],
      },
    ],
    internal: [
      {
        id: 'sys',
        featured: true,
        customQuote: true,
        nameKey: 'homePricing.internal.card.name',
        amountKey: 'homePricing.customAmount',
        bodyKey: 'homePricing.internal.card.body',
        waKey: 'homePricing.internal.card.wa',
        itemKeys: [
          'homePricing.internal.card.items.a',
          'homePricing.internal.card.items.b',
          'homePricing.internal.card.items.c',
        ],
      },
    ],
    nfc: [
      {
        id: 'chip',
        featured: true,
        customQuote: false,
        nameKey: 'homePricing.nfc.card.name',
        amountKey: 'homePricing.nfc.card.amount',
        bodyKey: 'homePricing.nfc.card.body',
        waKey: 'homePricing.nfc.card.wa',
        metaKey: 'homePricing.nfc.card.meta',
        itemKeys: [
          'homePricing.nfc.card.items.a',
          'homePricing.nfc.card.items.b',
          'homePricing.nfc.card.items.c',
        ],
      },
    ],
    menu3d: [
      {
        id: 'menu',
        featured: true,
        customQuote: true,
        nameKey: 'homePricing.menu3d.card.name',
        amountKey: 'homePricing.customAmount',
        bodyKey: 'homePricing.menu3d.card.body',
        waKey: 'homePricing.menu3d.card.wa',
        itemKeys: [
          'homePricing.menu3d.card.items.a',
          'homePricing.menu3d.card.items.b',
          'homePricing.menu3d.card.items.c',
        ],
      },
    ],
    ropa3d: [
      {
        id: 'ropa',
        featured: true,
        customQuote: true,
        nameKey: 'homePricing.ropa3d.card.name',
        amountKey: 'homePricing.customAmount',
        bodyKey: 'homePricing.ropa3d.card.body',
        waKey: 'homePricing.ropa3d.card.wa',
        itemKeys: [
          'homePricing.ropa3d.card.items.a',
          'homePricing.ropa3d.card.items.b',
          'homePricing.ropa3d.card.items.c',
        ],
      },
    ],
  };

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.disconnectObserver();
      this.langEffectRef?.destroy();
      this.langEffectRef = null;
    });

    afterNextRender(() => {
      queueMicrotask(() => this.setupObserver(0));
      this.langEffectRef = effect(() => {
        this.activeLang.code();
        this.playStarted = false;
        this.visible.set(false);
        this.ngZone.run(() => queueMicrotask(() => this.setupObserver(0)));
      });
    });
  }

  protected plans(): PricingPlan[] {
    return this.plansByTab[this.tab()];
  }

  protected selectTab(id: PricingTabId): void {
    this.tab.set(id);
  }

  protected quoteHref(plan: PricingPlan): string {
    this.activeLang.code();
    return whatsappHref(this.translate.instant(plan.waKey));
  }

  protected noteKey(): string {
    return `homePricing.notes.${this.tab()}`;
  }

  private disconnectObserver(): void {
    this.sectionIo?.disconnect();
    this.sectionIo = null;
    this.sectionFallbackScrollCleanup?.();
    this.sectionFallbackScrollCleanup = null;
  }

  private setupObserver(attempt: number): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const el = this.sectionRef()?.nativeElement;
    if (!el) {
      if (attempt < 24) {
        this.doc.defaultView?.requestAnimationFrame(() => this.setupObserver(attempt + 1));
      }
      return;
    }
    this.disconnectObserver();

    if (typeof IntersectionObserver === 'undefined') {
      const win = this.doc.defaultView;
      if (!win) {
        return;
      }
      const onScroll = (): void => {
        if (this.playStarted) {
          return;
        }
        if (isSectionEnteringViewport(el.getBoundingClientRect(), win.innerHeight)) {
          this.ngZone.run(() => this.onEntered());
        }
      };
      win.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
      this.sectionFallbackScrollCleanup = () => win.removeEventListener('scroll', onScroll);
      return;
    }

    this.sectionIo = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          this.ngZone.run(() => this.onEntered());
          return;
        }
      }
    }, SCROLL_REVEAL_IO);
    this.sectionIo.observe(el);
  }

  private onEntered(): void {
    if (this.playStarted) {
      return;
    }
    this.playStarted = true;
    this.disconnectObserver();
    this.visible.set(true);
  }
}
