import { isPlatformBrowser } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA, Component, PLATFORM_ID, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { whatsappHref } from '../../../contact/whatsapp';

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
  protected readonly quoteHref = whatsappHref(
    'Hola, quiero cotizar modelado 3D de productos con TechnologicalCode.',
  );

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      void import('@google/model-viewer');
    }
  }
}
