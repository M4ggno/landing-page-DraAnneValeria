import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ConsentService } from '../../core/consent.service';

@Component({
  selector: 'app-consent-banner',
  styleUrl: './consent-banner.css',
  templateUrl: './consent-banner.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsentBanner {
  protected readonly consent = inject(ConsentService);
}
