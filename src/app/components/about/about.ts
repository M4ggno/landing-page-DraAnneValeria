import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CRMS } from '../../core/clinic-data';
import { FadeInDirective } from '../../core/fade-in.directive';

@Component({
  imports: [FadeInDirective],
  selector: 'app-about',
  styleUrl: './about.css',
  templateUrl: './about.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class About {
  protected readonly crms = CRMS;
}
