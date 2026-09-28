import { isPlatformBrowser } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA, Component, PLATFORM_ID, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { whatsappHref } from '../../../contact/whatsapp';

@Component({
  selector: 'app-ropa-3d-section',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './ropa-3d.html',
  styleUrl: './ropa-3d.css',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class Ropa3dSectionComponent {
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly quoteHref = whatsappHref(
    'Hola, quiero cotizar ropa en 3D para mi tienda con TechnologicalCode.',
  );

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      void import('@google/model-viewer');
    }
  }
}
