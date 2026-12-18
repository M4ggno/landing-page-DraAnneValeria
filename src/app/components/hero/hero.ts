import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { WhatsappService } from '../../core/whatsapp.service';

@Component({
  imports: [],
  selector: 'app-hero',
  templateUrl: './hero.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Hero {
  protected readonly whatsapp = inject(WhatsappService);
}
