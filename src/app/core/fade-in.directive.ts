import { DestroyRef, Directive, ElementRef, Injectable, OnDestroy, OnInit, inject } from '@angular/core';

/**
 * Um único IntersectionObserver para todos os `[appFadeIn]` da página.
 * Fica no injetor raiz: em testes (que recriam o TestBed) e em remontagens
 * o observador é desconectado no destroy, sem estado global de módulo.
 */
@Injectable({ providedIn: 'root' })
export class FadeInObserver {
  private readonly observer: IntersectionObserver | null = null;

  constructor() {
    if (typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          // Anima só na primeira entrada; depois o conteúdo permanece visível.
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );
    this.observer = observer;
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }

  /** Retorna false quando o ambiente não suporta IntersectionObserver. */
  observe(el: HTMLElement): boolean {
    if (!this.observer) return false;
    this.observer.observe(el);
    return true;
  }

  unobserve(el: HTMLElement): void {
    this.observer?.unobserve(el);
  }
}

@Directive({
  selector: '[appFadeIn]',
})
export class FadeInDirective implements OnInit, OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly observer = inject(FadeInObserver);
  private observed = false;

  ngOnInit(): void {
    const el = this.el.nativeElement;
    el.classList.add('fade-in');

    this.observed = this.observer.observe(el);
    if (!this.observed) el.classList.add('visible');
  }

  ngOnDestroy(): void {
    if (!this.observed) return;
    this.observer.unobserve(this.el.nativeElement);
    this.observed = false;
  }
}
