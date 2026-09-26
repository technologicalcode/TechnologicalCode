import { Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { BrandMarkComponent } from '../../../layout/brand-mark/brand-mark';
import { whatsappHref } from '../../../contact/whatsapp';

@Component({
  selector: 'app-final-cta-section',
  standalone: true,
  imports: [TranslatePipe, BrandMarkComponent],
  templateUrl: './final-cta.html',
  styleUrl: './final-cta.css',
})
export class FinalCtaSectionComponent {
  protected readonly whatsappHref = whatsappHref();
}
