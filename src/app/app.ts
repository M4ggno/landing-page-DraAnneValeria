import { ChangeDetectionStrategy, Component, DOCUMENT, effect, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { applySeo } from './core/seo';
import { ConsentService } from './core/consent.service';
import { FacebookPixelService } from './core/facebook-pixel.service';
import { Loader } from './components/loader/loader';
import { ConsentBanner } from './components/consent-banner/consent-banner';
import { ThreeBackground } from './components/three-background/three-background';
import { Navbar } from './components/navbar/navbar';
import { Hero } from './components/hero/hero';
import { Differentials } from './components/differentials/differentials';
import { Services } from './components/services/services';
import { About } from './components/about/about';
import { Locations } from './components/locations/locations';
import { Faq } from './components/faq/faq';
import { Cta } from './components/cta/cta';
import { Footer } from './components/footer/footer';

@Component({
  imports: [
    Loader,
    ThreeBackground,
    Navbar,
    Hero,
    Differentials,
    Services,
    About,
    Locations,
    Faq,
    Cta,
    Footer,
    ConsentBanner,
  ],
  selector: 'app-root',
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly consent = inject(ConsentService);
  private readonly pixel = inject(FacebookPixelService);

  constructor() {
    applySeo(inject(Meta), inject(Title), inject(DOCUMENT));

    // O pixel só entra no documento depois do aceite. Se o consentimento for revogado,
    // os eventos param e os cookies do pixel são apagados.
    effect(() => {
      if (this.consent.granted()) this.pixel.init();
      else this.pixel.disable();
    });
  }
}
