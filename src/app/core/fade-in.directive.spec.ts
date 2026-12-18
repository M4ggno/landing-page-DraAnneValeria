import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FadeInDirective } from './fade-in.directive';

@Component({
  imports: [FadeInDirective],
  template: '<p id="first" appFadeIn>Primeiro</p><p id="second" appFadeIn>Segundo</p>',
})
class FadeInHost {}

class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = [];
  readonly root = null;
  readonly rootMargin = '0px 0px -40px 0px';
  readonly thresholds = [0.12];
  readonly observe = vi.fn();
  readonly unobserve = vi.fn();
  readonly disconnect = vi.fn();
  readonly takeRecords = vi.fn(() => []);

  constructor(readonly callback: IntersectionObserverCallback) {
    FakeIntersectionObserver.instances.push(this);
  }
}

describe('FadeInDirective', () => {
  beforeEach(() => {
    FakeIntersectionObserver.instances = [];
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('compartilha um observador e anima cada elemento só na primeira interseção', async () => {
    await TestBed.configureTestingModule({ imports: [FadeInHost] }).compileComponents();
    const fixture = TestBed.createComponent(FadeInHost);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const [first, second] = Array.from(host.querySelectorAll<HTMLElement>('p'));
    expect(first.classList.contains('fade-in')).toBe(true);
    expect(first.classList.contains('visible')).toBe(false);

    expect(FakeIntersectionObserver.instances).toHaveLength(1);
    const observer = FakeIntersectionObserver.instances[0];
    expect(observer.observe).toHaveBeenCalledTimes(2);

    observer.callback(
      [{ isIntersecting: true, target: first } as unknown as IntersectionObserverEntry],
      observer as unknown as IntersectionObserver,
    );

    expect(first.classList.contains('visible')).toBe(true);
    expect(observer.unobserve).toHaveBeenCalledWith(first);
    expect(second.classList.contains('visible')).toBe(false);
  });

  it('desconecta o observador compartilhado quando o injetor é destruído', async () => {
    await TestBed.configureTestingModule({ imports: [FadeInHost] }).compileComponents();
    const fixture = TestBed.createComponent(FadeInHost);
    fixture.detectChanges();
    const observer = FakeIntersectionObserver.instances[0];

    TestBed.resetTestingModule();

    expect(observer.disconnect).toHaveBeenCalledTimes(1);
  });
});
