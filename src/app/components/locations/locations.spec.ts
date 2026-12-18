import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Locations } from './locations';

describe('Locations', () => {
  let fixture: ComponentFixture<Locations>;
  let element: HTMLElement;

  const triggers = (): HTMLButtonElement[] =>
    Array.from(element.querySelectorAll<HTMLButtonElement>('button[aria-controls^="loc-panel-"]'));

  const preconnects = (): HTMLLinkElement[] =>
    Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[rel="preconnect"]'));

  beforeEach(async () => {
    preconnects().forEach((link) => link.remove());
    await TestBed.configureTestingModule({
      imports: [Locations],
    }).compileComponents();

    fixture = TestBed.createComponent(Locations);
    element = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    preconnects().forEach((link) => link.remove());
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renderiza as seis unidades, preservando o rótulo validado "Bahia — BA"', () => {
    expect(triggers()).toHaveLength(6);
    expect(element.textContent).toContain('Patos — PB');
    expect(element.textContent).toContain('Bahia — BA');
    expect(element.textContent).not.toContain('Paulo Afonso');
  });

  it('não carrega iframe nem pede preconnect ao Google antes do clique', () => {
    expect(element.querySelector('iframe')).toBeNull();
    expect(preconnects()).toHaveLength(0);
    expect(element.querySelectorAll('[aria-expanded="true"]')).toHaveLength(0);
    expect(triggers().every((button) => button.getAttribute('aria-expanded') === 'false')).toBe(true);
  });

  it('abre o mapa somente no clique, com sandbox restrito e preconnect', () => {
    const first = triggers()[0];
    first.click();
    fixture.detectChanges();

    expect(first.getAttribute('aria-expanded')).toBe('true');
    const iframe = element.querySelector('iframe');
    expect(iframe).toBeTruthy();
    expect(iframe?.getAttribute('src')).toContain('https://www.google.com/maps?q=');
    expect(iframe?.getAttribute('sandbox')).toBe('allow-scripts allow-same-origin');
    expect(iframe?.getAttribute('tabindex')).toBe('-1');

    const origins = preconnects()
      .map((link) => link.getAttribute('href'))
      .sort();
    expect(origins).toEqual([
      'https://maps.googleapis.com',
      'https://maps.gstatic.com',
      'https://www.google.com',
    ]);

    // Fechar mantém o iframe montado para a animação, mas o painel fica inerte.
    first.click();
    fixture.detectChanges();
    expect(first.getAttribute('aria-expanded')).toBe('false');
    expect(element.querySelector('iframe')?.closest('.loc-panel')?.hasAttribute('inert')).toBe(true);
  });

  it('não duplica preconnect ao abrir outra cidade', () => {
    triggers()[0].click();
    fixture.detectChanges();
    triggers()[1].click();
    fixture.detectChanges();

    expect(triggers()[1].getAttribute('aria-expanded')).toBe('true');
    expect(triggers()[0].getAttribute('aria-expanded')).toBe('false');
    expect(preconnects()).toHaveLength(3);
    expect(element.querySelectorAll('iframe')).toHaveLength(2);
  });
});
