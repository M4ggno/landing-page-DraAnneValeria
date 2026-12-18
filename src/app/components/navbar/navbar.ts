import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { WhatsappService } from '../../core/whatsapp.service';

@Component({
  imports: [],
  selector: 'app-navbar',
  styleUrl: './navbar.css',
  templateUrl: './navbar.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:scroll)': 'onScroll()' },
})
export class Navbar {
  protected readonly whatsapp = inject(WhatsappService);

  protected readonly scrolled = signal(false);

  protected readonly links = [
    { href: '#servicos', label: 'Serviços' },
    { href: '#sobre', label: 'Sobre' },
    { href: '#localizacao', label: 'Localização' },
    { href: '#faq', label: 'Dúvidas' },
  ];

  onScroll(): void {
    this.scrolled.set(window.scrollY > 60);
  }
}
