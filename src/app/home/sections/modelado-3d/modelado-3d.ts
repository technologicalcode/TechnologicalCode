import { isPlatformBrowser } from '@angular/common';
import {
  CUSTOM_ELEMENTS_SCHEMA,
  Component,
  DestroyRef,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { whatsappHref } from '../../../contact/whatsapp';
import { HOME_SLIDES, HomeFlow } from '../../home-flow';

type ProductModel = {
  src: string;
  labelKey: string;
  poster?: string;
  orbit?: string;
  tone: 'light' | 'dark';
  shadow: string;
  exposure: string;
};

@Component({
  selector: 'app-modelado-3d-section',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './modelado-3d.html',
  styleUrl: './modelado-3d.css',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class Modelado3dSectionComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly flow = inject(HomeFlow);

  protected readonly quoteHref = whatsappHref(
    'Hola, quiero cotizar modelado 3D de productos con TechnologicalCode.',
  );

  /** En móvil un solo visor: cuatro WebGL a la vez tumban la pestaña y recargan la página. */
  protected readonly compact = signal(true);
  protected readonly index = signal(0);
  /** Se apaga un instante al cambiar de modelo para poder soltar el anterior. */
  protected readonly shownReady = signal(true);

  private swapTimer: ReturnType<typeof setTimeout> | null = null;
  private sweepTimer: ReturnType<typeof setInterval> | null = null;
  private loaderApi: Promise<ModelCache> | null = null;

  protected readonly models: readonly ProductModel[] = [
    {
      src: 'Meshy_AI_logo_black_3d.glb',
      labelKey: 'modelado3d.items.logoBlack',
      poster: 'image-logo/logo_negro_sin_fondo.png',
      orbit: '90deg 80deg auto',
      tone: 'light',
      shadow: '0.55',
      exposure: '1.05',
    },
    {
      src: 'Meshy_AI_logo_white_3d.glb',
      labelKey: 'modelado3d.items.logoWhite',
      poster: 'image-logo/logo_blanco_sin_fondo.png',
      orbit: '90deg 80deg auto',
      tone: 'dark',
      shadow: '0.3',
      exposure: '1.15',
    },
    {
      src: 'polera_negra_3D.glb',
      labelKey: 'modelado3d.items.polera',
      tone: 'light',
      shadow: '0.65',
      exposure: '1.1',
    },
    {
      src: 'gorra_negra_3D.glb',
      labelKey: 'modelado3d.items.gorra',
      tone: 'light',
      shadow: '0.65',
      exposure: '1.1',
    },
  ];

  /** Solo monta el visor en esta pantalla, para soltar la memoria al salir. */
  protected readonly live = computed(() => {
    if (!this.flow.enabled()) {
      return true;
    }
    return HOME_SLIDES[this.flow.index()]?.id === 'modelado-3d';
  });

  protected readonly shown = computed(() =>
    this.compact() ? [this.models[this.index()]] : this.models,
  );

  constructor() {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    void this.modelCache();

    const narrow = matchMedia('(max-width: 1099px)');
    const coarse = matchMedia('(pointer: coarse)');
    const sync = (): void => this.compact.set(narrow.matches || coarse.matches);
    sync();
    narrow.addEventListener('change', sync);
    coarse.addEventListener('change', sync);
    this.sweepTimer = setInterval(() => {
      if (this.compact() && this.live()) {
        void this.purge(false);
      }
    }, 15_000);

    effect(() => {
      const onSlide = this.live();
      if (onSlide) {
        return;
      }
      queueMicrotask(() => void this.purge(true));
    });

    this.destroyRef.onDestroy(() => {
      narrow.removeEventListener('change', sync);
      coarse.removeEventListener('change', sync);
      if (this.swapTimer !== null) {
        clearTimeout(this.swapTimer);
      }
      if (this.sweepTimer !== null) {
        clearInterval(this.sweepTimer);
      }
      void this.purge(true);
    });
  }

  protected pick(next: number): void {
    if (next === this.index()) {
      return;
    }
    this.index.set(next);
    if (!this.compact()) {
      return;
    }
    this.shownReady.set(false);
    if (this.swapTimer !== null) {
      clearTimeout(this.swapTimer);
    }
    this.swapTimer = setTimeout(() => {
      void this.purge(true).finally(() => this.shownReady.set(true));
    }, 120);
  }

  /** Suelta geometría y texturas que model-viewer deja en memoria. */
  private async purge(all: boolean): Promise<void> {
    const cache = await this.modelCache();
    const stale = cache.keys().filter((url) => !this.keeps(url, all));
    await Promise.all(stale.map((url) => cache.delete(url)));
    if (all) {
      cache.reset();
    }
  }

  private keeps(url: string, all: boolean): boolean {
    if (all) {
      return false;
    }
    const src = this.models[this.index()]?.src;
    return !!src && (url === src || url.includes(src));
  }

  private modelCache(): Promise<ModelCache> {
    this.loaderApi ??= import('@google/model-viewer').then(async () => {
      const mod = await import(
        '@google/model-viewer/lib/three-components/CachingGLTFLoader.js'
      );
      mod.CachingGLTFLoader[mod.$evictionPolicy].evictionThreshold = 0;
      return {
        keys: () => [...mod.CachingGLTFLoader.cache.keys()],
        delete: (url: string) => mod.CachingGLTFLoader.delete(url),
        reset: () => mod.CachingGLTFLoader[mod.$evictionPolicy].reset(),
      };
    });
    return this.loaderApi;
  }
}

type ModelCache = {
  keys: () => string[];
  delete: (url: string) => Promise<void>;
  reset: () => void;
};
