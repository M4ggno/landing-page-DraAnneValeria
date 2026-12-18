import { Directive, ElementRef, inject, OnDestroy, OnInit } from '@angular/core';

let sharedObserver: IntersectionObserver | null = null;

function getSharedObserver(): IntersectionObserver | null {
  if (typeof IntersectionObserver === 'undefined') return null;
  if (sharedObserver) return sharedObserver;

  sharedObserver = new IntersectionObserver(
    (entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        // Anima só na primeira entrada; depois o conteúdo permanece visível.
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
  );
  return sharedObserver;
}

@Directive({
  selector: '[appFadeIn]',
})
export class FadeInDirective implements OnInit, OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private observed = false;

  ngOnInit(): void {
    const el = this.el.nativeElement;
    el.classList.add('fade-in');

    const observer = getSharedObserver();
    if (!observer) {
      el.classList.add('visible');
      return;
    }

    observer.observe(el);
    this.observed = true;
  }

  ngOnDestroy(): void {
    if (!this.observed) return;
    sharedObserver?.unobserve(this.el.nativeElement);
    this.observed = false;
  }
}
