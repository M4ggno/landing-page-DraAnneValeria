import { ComponentFixture, TestBed } from '@angular/core/testing';
import { App } from './app';

const FBEVENTS_SELECTOR = 'script[src="https://connect.facebook.net/en_US/fbevents.js"]';

type PixelWindow = Window & { fbq?: { queue: unknown[][] }; _fbq?: unknown };

describe('App', () => {
  const pixelWindow = window as unknown as PixelWindow;
  let fixture: ComponentFixture<App> | undefined;
  let originalHead: string;

  const createApp = (): ComponentFixture<App> => {
    fixture = TestBed.createComponent(App);
    return fixture;
  };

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
    originalHead = document.head.innerHTML;
  });

  afterEach(() => {
    fixture?.destroy();
    fixture = undefined;
    // applySeo() altera o head; restaurar evita curto-circuito nos testes seguintes.
    document.head.innerHTML = originalHead;
    cleanupPixel();
    localStorage.clear();
  });

  it('should create the app', () => {
    const app = createApp();
    expect(app.componentInstance).toBeTruthy();
  });

  it('should render the hero heading', async () => {
    const app = createApp();
    await app.whenStable();
    const compiled = app.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Dra. Anne');
  });

  it('não carrega o pixel da Meta antes do aceite', async () => {
    const app = createApp();
    app.detectChanges();
    await app.whenStable();

    expect(document.head.querySelector(FBEVENTS_SELECTOR)).toBeNull();
    expect(pixelWindow.fbq).toBeUndefined();
  });

  it('só instala o pixel e dispara o PageView depois de clicar em Aceitar', async () => {
    const app = createApp();
    app.detectChanges();
    await app.whenStable();

    const accept = Array.from(
      (app.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button'),
    ).find((button) => button.textContent?.trim() === 'Aceitar');
    expect(accept).toBeTruthy();

    accept!.click();
    app.detectChanges();
    await app.whenStable();
    app.detectChanges();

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
