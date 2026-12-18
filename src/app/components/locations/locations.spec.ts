import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Locations } from './locations';

const preconnects = (): HTMLLinkElement[] =>
  Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[rel="preconnect"]'));

const panelHrefs = (element: HTMLElement): Array<string | null> =>
  Array.from(element.querySelectorAll<HTMLAnchorElement>('.loc-panel a[href]')).map((link) =>
    link.getAttribute('href'),
  );

describe('Locations', () => {
  let fixture: ComponentFixture<Locations>;
  let element: HTMLElement;

  const triggers = (): HTMLButtonElement[] =>
    Array.from(element.querySelectorAll<HTMLButtonElement>('button[aria-controls^="loc-panel-"]'));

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
    expect(element.querySelector('.map-skeleton')).toBeNull();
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

  it('só remove o skeleton e a opacidade depois que o iframe termina de carregar', () => {
    triggers()[0].click();
    fixture.detectChanges();

    const iframe = element.querySelector('iframe')!;
    expect(iframe.classList.contains('opacity-0')).toBe(true);
    expect(element.querySelectorAll('.map-skeleton')).toHaveLength(1);

    iframe.dispatchEvent(new Event('load'));
    fixture.detectChanges();

    expect(iframe.classList.contains('opacity-0')).toBe(false);
    expect(element.querySelector('.map-skeleton')).toBeNull();
  });

  it('codifica coordenadas e busca nos links de embed e do Google Maps', () => {
    triggers()[0].click();
    fixture.detectChanges();

    expect(element.querySelector('iframe')?.getAttribute('src')).toBe(
      'https://www.google.com/maps?q=-7.023823%2C-37.274273&z=15&output=embed',
    );
    expect(panelHrefs(element)).toContain(
      'https://www.google.com/maps/search/?api=1&query=-7.023823%2C-37.274273',
    );

    triggers()[1].click();
    fixture.detectChanges();

    expect(element.querySelectorAll('iframe')[1]?.getAttribute('src')).toBe(
      'https://www.google.com/maps?q=Instituto%20YSO%20Sousa%20PB&z=15&output=embed',
    );
    expect(panelHrefs(element)).toContain(
      'https://www.google.com/maps/search/?api=1&query=Instituto%20YSO%20Sousa%20PB',
    );
  });
});

describe('Locations em iPad (iPadOS com UA de Mac e toque)', () => {
  let fixture: ComponentFixture<Locations>;
  let element: HTMLElement;

  beforeEach(async () => {
    vi.spyOn(Navigator.prototype, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
    );
    // jsdom não implementa maxTouchPoints; define na instância do navigator.
    Object.defineProperty(window.navigator, 'maxTouchPoints', {
      configurable: true,
      get: () => 5,
    });
    preconnects().forEach((link) => link.remove());

    await TestBed.configureTestingModule({
      imports: [Locations],
    }).compileComponents();

    fixture = TestBed.createComponent(Locations);
    element = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete (window.navigator as unknown as { maxTouchPoints?: number }).maxTouchPoints;
    fixture?.destroy();
    preconnects().forEach((link) => link.remove());
  });

  it('usa o Apple Maps com coordenadas e nome da clínica', () => {
    element.querySelector<HTMLButtonElement>('button[aria-controls="loc-panel-0"]')!.click();
    fixture.detectChanges();

    expect(panelHrefs(element)).toContain(
      'https://maps.apple.com/?ll=-7.023823,-37.274273&q=CLINAP%20%E2%80%94%20Medical%20Empresarial%20Center',
    );
  });
});
