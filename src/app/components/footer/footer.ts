import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ConsentService } from '../../core/consent.service';
import { WhatsappService } from '../../core/whatsapp.service';

@Component({
  imports: [],
  selector: 'app-footer',
  styleUrl: './footer.css',
  templateUrl: './footer.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Footer {
  private readonly consent = inject(ConsentService);
  protected readonly whatsapp = inject(WhatsappService);

  protected readonly currentYear = new Date().getFullYear();

  protected openPreferences(): void {
    this.consent.reopen();
  }
}
