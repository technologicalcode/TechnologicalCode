import { isPlatformBrowser } from '@angular/common';
import {
  CUSTOM_ELEMENTS_SCHEMA,
  Component,
  DestroyRef,
  PLATFORM_ID,
  computed,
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
    void import('@google/model-viewer');

    const narrow = matchMedia('(max-width: 1099px)');
    const coarse = matchMedia('(pointer: coarse)');
    const sync = (): void => this.compact.set(narrow.matches || coarse.matches);
    sync();
    narrow.addEventListener('change', sync);
    coarse.addEventListener('change', sync);
    this.destroyRef.onDestroy(() => {
      narrow.removeEventListener('change', sync);
      coarse.removeEventListener('change', sync);
    });
  }

  protected pick(next: number): void {
    this.index.set(next);
  }
}
