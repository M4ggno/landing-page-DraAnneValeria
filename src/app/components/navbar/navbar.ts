import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { WhatsappService } from '../../core/whatsapp.service';

@Component({
  imports: [],
  selector: 'app-navbar',
  styleUrl: './navbar.css',
  templateUrl: './navbar.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Navbar implements OnInit {
  protected readonly whatsapp = inject(WhatsappService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly scrolled = signal(false);

  protected readonly links = [
    { href: '#servicos', label: 'Serviços' },
    { href: '#sobre', label: 'Sobre' },
    { href: '#localizacao', label: 'Localização' },
    { href: '#faq', label: 'Dúvidas' },
  ];

  ngOnInit(): void {
    if (typeof window === 'undefined') return;
    // Listener nativo e passivo fora do ciclo do Angular; só atualiza ao cruzar o limiar.
    const onScroll = (): void => this.syncScrolled();
    window.addEventListener('scroll', onScroll, { passive: true });
    this.destroyRef.onDestroy(() => window.removeEventListener('scroll', onScroll));
    this.syncScrolled();
  }

  private syncScrolled(): void {
    const next = window.scrollY > 60;
    if (this.scrolled() !== next) this.scrolled.set(next);
  }
}
