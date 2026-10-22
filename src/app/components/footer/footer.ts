import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ConsentService } from '../../core/consent.service';
import { FacebookPixelService } from '../../core/facebook-pixel.service';

@Component({
  imports: [],
  selector: 'app-footer',
  styleUrl: './footer.css',
  templateUrl: './footer.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Footer {
  private readonly consent = inject(ConsentService);
  private readonly pixel = inject(FacebookPixelService);

  protected readonly currentYear = new Date().getFullYear();

  /** O link do rodapé abre o WhatsApp direto (sem passar pelo WhatsappService). */
  protected trackWhatsapp(): void {
    this.pixel.track('Contact');
  }

  protected openPreferences(): void {
    this.consent.reopen();
  }
}
