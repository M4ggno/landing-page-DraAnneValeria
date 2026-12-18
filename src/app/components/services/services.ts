import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  QueryList,
  ViewChildren,
  inject,
  signal,
} from '@angular/core';
import { WhatsappService } from '../../core/whatsapp.service';

interface Service {
  title: string;
  description: string;
  modality: string;
  message: string;
  ariaLabel: string;
  /** Caminhos (`d`) de um SVG 24×24, só traço, para dar identidade a cada card. */
  icon: string[];
}

@Component({
  selector: 'app-services',
  styleUrl: './services.css',
  templateUrl: './services.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Services implements AfterViewInit, OnDestroy {
  protected readonly whatsapp = inject(WhatsappService);
  private readonly zone = inject(NgZone);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  @ViewChildren('card', { read: ElementRef }) private cardRefs?: QueryList<ElementRef<HTMLElement>>;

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
   * pilha cresce — o efeito de baralho. Roda fora do Angular e só enquanto a
   * seção está na viewport.
   */
  protected readonly services: Service[] = [
    {
      title: 'Consulta em Pneumologia',
      description:
        'Avaliação especializada da saúde respiratória — investigação dos sintomas, histórico clínico e conduta individualizada.',
      modality: 'Presencial & On-line',
      message: 'Olá! Gostaria de agendar uma Consulta em Pneumologia com a Dra. Anne Valéria.',
      ariaLabel: 'Agendar no WhatsApp: consulta em Pneumologia',
      icon: [
        'M12 3v7',
        'M12 6.5c-1.4-1.6-3.3-2.2-4.8-1.4C5.7 5.9 5 7.7 5 10v4.4C5 16.4 6.6 18 8.6 18c1.8 0 3.4-1.2 3.4-2.9',
        'M12 6.5c1.4-1.6 3.3-2.2 4.8-1.4C18.3 5.9 19 7.7 19 10v4.4c0 2-1.6 3.6-3.6 3.6-1.8 0-3.4-1.2-3.4-2.9',
      ],
    },
    {
      title: 'Avaliação de Alergias e Imunidade',
      description:
        'Investigação clínica de sintomas alérgicos recorrentes e condições relacionadas à resposta imunológica.',
      modality: 'Presencial & On-line',
      message: 'Olá! Gostaria de agendar uma Avaliação de Alergias com a Dra. Anne Valéria.',
      ariaLabel: 'Agendar no WhatsApp: avaliação de alergias',
      icon: [
        'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z',
        'm9 12 2 2 4-4',
      ],
    },
    {
      title: 'Espirometria',
      description:
        'Exame para avaliar a função pulmonar e auxiliar na investigação e acompanhamento de doenças respiratórias.',
      modality: 'Presencial',
      message: 'Olá! Gostaria de agendar uma Espirometria com a Dra. Anne Valéria.',
      ariaLabel: 'Agendar no WhatsApp: espirometria',
      icon: [
        'M12.8 19.6A2 2 0 1 0 14 16H2',
        'M17.5 8a2.5 2.5 0 1 1 2 4H2',
        'M9.8 4.4A2 2 0 1 1 11 8H2',
      ],
    },
    {
      title: 'Imunoterapia',
      description:
        'Tratamento individualizado para condições alérgicas específicas, conforme avaliação e protocolo da médica.',
      modality: 'Presencial',
      message: 'Olá! Gostaria de saber mais sobre Imunoterapia com a Dra. Anne Valéria.',
      ariaLabel: 'Agendar no WhatsApp: saber mais sobre imunoterapia',
      icon: ['m18 2 4 4', 'm17 7 3-3', 'M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5z', 'm9 11 4 4', 'm5 19-3 3', 'm14 4 6 6'],
    },
    {
      title: 'Acompanhamento Respiratório Crônico',
      description:
        'Controle e monitoramento contínuo de asma, bronquite, DPOC e outras condições que exijam acompanhamento periódico.',
      modality: 'Presencial',
      message: 'Olá! Gostaria de agendar um Acompanhamento de Doença Respiratória Crônica.',
      ariaLabel: 'Agendar no WhatsApp: acompanhamento respiratório',
      icon: ['M22 12h-4l-3 9L9 3l-3 9H2'],
    },
    {
      title: 'Avaliação de Risco Cirúrgico',
      description:
        'Avaliação clínica pré-operatória das condições gerais do paciente e dos possíveis riscos relacionados à cirurgia.',
      modality: 'Presencial',
      message: 'Olá! Gostaria de agendar uma Avaliação de Risco Cirúrgico com a Dra. Anne Valéria.',
      ariaLabel: 'Agendar no WhatsApp: avaliação de risco cirúrgico',
      icon: [
        'M9 2h6a1 1 0 0 1 1 1v2H8V3a1 1 0 0 1 1-1z',
        'M8 4H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2',
        'm9 13 2 2 4-4',
      ],
    },
    {
      title: 'Polissonografia',
      description:
        'Exame para avaliar a qualidade do sono e investigar alterações respiratórias ou distúrbios do sono.',
      modality: 'Presencial',
      message: 'Olá! Gostaria de agendar uma Polissonografia com a Dra. Anne Valéria.',
      ariaLabel: 'Agendar no WhatsApp: polissonografia',
      icon: ['M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z'],
    },
  ];

  ngAfterViewInit(): void {
    if (typeof window === 'undefined') return;
    // Com "reduzir movimento" o CSS já desliga o empilhamento; não vale rodar o rAF.
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    this.zone.runOutsideAngular(() => {
      if (typeof IntersectionObserver === 'undefined') {
        this.setActive(true);
        return;
      }

      const section =
        this.host.nativeElement.querySelector<HTMLElement>('#servicos') ?? this.host.nativeElement;
      const observer = new IntersectionObserver(
        (entries) => {
          const visible = entries.some((entry) => entry.isIntersecting);
          this.setActive(visible);
        },
        { threshold: 0 },
      );
      observer.observe(section);
      this.teardown.push(() => observer.disconnect());
    });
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
    const el = this.cardRefs?.get(index)?.nativeElement;
    const stack = el?.parentElement;
    if (!el || !stack) return;

    if (this.tops.length === 0) this.measure();
    const stickyTop = this.tops[index] ?? 0;
    if (stickyTop <= 0) return;

    const gap = parseFloat(getComputedStyle(stack).rowGap) || 0;
    let naturalTop = stack.getBoundingClientRect().top + window.scrollY;
    for (let i = 0; i < index; i++) {
      const prev = this.cardRefs?.get(i)?.nativeElement;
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
    return this.cardRefs ? this.cardRefs.toArray().map((c) => c.nativeElement) : [];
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
      this.zone.run(() => this.activeIndex.set(active));
    }
  }
}
