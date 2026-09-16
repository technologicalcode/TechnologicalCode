import { Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { whatsappHref } from '../../../contact/whatsapp';

@Component({
  selector: 'app-final-cta-section',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './final-cta.html',
  styleUrl: './final-cta.css',
})
export class FinalCtaSectionComponent {
  protected readonly whatsappHref = whatsappHref();
}
