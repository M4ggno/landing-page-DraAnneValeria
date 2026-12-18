import { TestBed } from '@angular/core/testing';
import { App } from './app';

const FBEVENTS_SELECTOR = 'script[src="https://connect.facebook.net/en_US/fbevents.js"]';

type PixelWindow = Window & { fbq?: { queue: unknown[][] }; _fbq?: unknown };

describe('App', () => {
  const pixelWindow = window as unknown as PixelWindow;

  const cleanupPixel = (): void => {
    delete pixelWindow.fbq;
    delete pixelWindow._fbq;
    document.head.querySelectorAll(FBEVENTS_SELECTOR).forEach((script) => script.remove());
  };

  beforeEach(async () => {
    localStorage.clear();
    cleanupPixel();
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  afterEach(() => {
    cleanupPixel();
    localStorage.clear();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render the hero heading', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Dra. Anne');
  });

  it('não carrega o pixel da Meta antes do aceite', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(document.head.querySelector(FBEVENTS_SELECTOR)).toBeNull();
    expect(pixelWindow.fbq).toBeUndefined();
  });

  it('só instala o pixel e dispara o PageView depois de clicar em Aceitar', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();

    const accept = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button'),
    ).find((button) => button.textContent?.trim() === 'Aceitar');
    expect(accept).toBeTruthy();

    accept!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(localStorage.getItem('consentimento-anuncios-v1')).toBe('granted');
    expect(document.head.querySelector(FBEVENTS_SELECTOR)).toBeTruthy();
    expect(pixelWindow.fbq?.queue).toContainEqual([
      'set',
      'autoConfig',
      false,
      '1146034754661776',
    ]);
    expect(pixelWindow.fbq?.queue).toContainEqual(['track', 'PageView']);
  });
});
