import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  inject,
  signal,
  viewChildren,
} from '@angular/core';
import { SERVICES } from '../../core/clinic-data';
import { WhatsappService } from '../../core/whatsapp.service';

@Component({
  selector: 'app-services',
  styleUrl: './services.css',
  templateUrl: './services.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Services implements AfterViewInit, OnDestroy {
  protected readonly whatsapp = inject(WhatsappService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly cardRefs = viewChildren<ElementRef<HTMLElement>>('card');

  /** Índice do card que está no topo do "baralho" — alimenta o indicador de progresso. */
  protected readonly activeIndex = signal(0);

  private tops: number[] = [];
  private depths: number[] = [];
  private stickyActive = false;
  private listening = false;
  private frame = 0;
  private teardown: Array<() => void> = [];

  private readonly onScroll = (): void => this.schedule();
  private readonly onResize = (): void => {
    this.measure();
    this.update();
  };

  /**
   * Os cards "empilham" de baixo pra cima: cada um é `sticky` num `top` um pouco
   * maior que o anterior (ver `services.css` + `--i`), então o próximo sobe e
   * cobre o de trás. Um `requestAnimationFrame` marca a "profundidade" de cada
   * card (`--depth`) para os de trás recuarem (escala + camada escura) conforme a
   * pilha cresce — o efeito de baralho. Catálogo em `clinic-data.ts`.
   */
  protected readonly services = SERVICES;

  ngAfterViewInit(): void {
    if (typeof window === 'undefined') return;
    // Com "reduzir movimento" o CSS já desliga o empilhamento; não vale rodar o rAF.
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    if (typeof IntersectionObserver === 'undefined') {
      this.setActive(true);
      return;
    }

    const section =
      this.host.nativeElement.querySelector<HTMLElement>('#servicos') ?? this.host.nativeElement;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.at(-1)?.isIntersecting ?? false;
        this.setActive(visible);
      },
      { threshold: 0 },
    );
    observer.observe(section);
    this.teardown.push(() => observer.disconnect());
  }

  ngOnDestroy(): void {
    this.setActive(false);
    for (const off of this.teardown) off();
    if (this.frame) cancelAnimationFrame(this.frame);
  }

  protected pad(index: number): string {
    return String(index + 1).padStart(2, '0');
  }

  /**
   * Foco por teclado em um card que já passou do ponto de empilhamento: volta a
   * janela ao offset natural do card na pilha para o CTA não ficar encoberto
   * pelos cards seguintes (WCAG 2.2 SC 2.4.11 - Focus Not Obscured).
   */
  protected onCtaFocus(event: FocusEvent, index: number): void {
    const target = event.target as HTMLElement | null;
    if (!target || typeof window === 'undefined') return;
    try {
      if (!target.matches(':focus-visible')) return;
    } catch {
      // Ambiente sem suporte ao seletor: segue com a correção preventiva.
    }
    const el = this.cardRefs()[index]?.nativeElement;
    const stack = el?.parentElement;
    if (!el || !stack) return;

    // Remede sempre: zoom/resize fora da viewport pode ter desligado o sticky
    // (ex.: @media max-height: 700px) antes de o IntersectionObserver reagir.
    this.measure();
    if (!this.stickyActive) return;
    const stickyTop = this.tops[index] ?? 0;
    if (stickyTop <= 0) return;

    const gap = parseFloat(getComputedStyle(stack).rowGap) || 0;
    let naturalTop = stack.getBoundingClientRect().top + window.scrollY;
    for (let i = 0; i < index; i++) {
      const prev = this.cardRefs()[i]?.nativeElement;
      naturalTop += (prev?.offsetHeight ?? 0) + gap;
    }
    const targetScroll = Math.max(0, naturalTop - stickyTop);
    if (window.scrollY > targetScroll + 1) {
      // `instant` ignora o scroll-behavior: smooth global para o foco nunca ficar encoberto.
      window.scrollTo({ top: targetScroll, behavior: 'instant' });
    }
  }

  /**
   * Liga/desliga os listeners de scroll conforme a seção entra ou sai da viewport:
   * fora dela (hero/rodapé) não há card sticky para acompanhar.
   */
  private setActive(active: boolean): void {
    if (active === this.listening) return;
    this.listening = active;

    if (active) {
      window.addEventListener('scroll', this.onScroll, { passive: true });
      window.addEventListener('resize', this.onResize, { passive: true });
      this.measure();
      this.update();
    } else {
      window.removeEventListener('scroll', this.onScroll);
      window.removeEventListener('resize', this.onResize);
      if (this.frame) {
        cancelAnimationFrame(this.frame);
        this.frame = 0;
      }
    }
  }

  private cards(): HTMLElement[] {
    return this.cardRefs().map((c) => c.nativeElement);
  }

  /** Lê o `top` já resolvido de cada card (inclui o `min()` com `dvh`) em vez
   * de recalcular a partir das variáveis CSS, para ser robusto ao clamp.
   */
  private measure(): void {
    const els = this.cards();
    if (els.length === 0) return;

    let allSticky = true;
    this.tops = els.map((el) => {
      const style = getComputedStyle(el);
      if (style.position !== 'sticky') allSticky = false;
      const num = parseFloat(style.top);
      return Number.isFinite(num) ? num : 0;
    });
    this.stickyActive = allSticky && this.tops.some((top) => top > 0);
    this.depths = [];
  }

  private schedule(): void {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.update();
    });
  }

  private update(): void {
    const els = this.cards();
    if (els.length === 0) return;
    if (this.tops.length !== els.length) this.measure();

    // Os cards travam em ordem, então o "stuck" forma um prefixo: o último que
    // travou é o topo do baralho. Os de trás recebem `--depth` = distância até ele.
    let topmost = -1;
    if (this.stickyActive) {
      for (let i = 0; i < els.length; i++) {
        const rect = els[i].getBoundingClientRect();
        const stuck = rect.top <= (this.tops[i] ?? 0) + 1 && rect.bottom > 0;
        if (!stuck) break;
        topmost = i;
      }
    }

    for (let i = 0; i < els.length; i++) {
      const depth = topmost < 0 ? 0 : Math.max(0, topmost - i);
      if (this.depths[i] !== depth) {
        this.depths[i] = depth;
        els[i].style.setProperty('--depth', String(depth));
      }
    }

    const active = Math.max(0, topmost);
    if (this.activeIndex() !== active) {
      this.activeIndex.set(active);
    }
  }
}
