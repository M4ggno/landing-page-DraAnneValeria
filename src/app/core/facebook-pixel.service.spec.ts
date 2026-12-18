import { TestBed } from '@angular/core/testing';
import { FacebookPixelService } from './facebook-pixel.service';

const PIXEL_ID = '1146034754661776';
const FBEVENTS_SELECTOR = 'script[src="https://connect.facebook.net/en_US/fbevents.js"]';

interface FbqStub {
  (...args: unknown[]): void;
  queue: unknown[][];
}

type FacebookWindow = Window & { fbq?: FbqStub; _fbq?: FbqStub };

describe('FacebookPixelService', () => {
  let service: FacebookPixelService;
  const fbWindow = window as unknown as FacebookWindow;

  const scripts = (): HTMLScriptElement[] =>
    Array.from(document.head.querySelectorAll<HTMLScriptElement>(FBEVENTS_SELECTOR));

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FacebookPixelService);

    delete fbWindow.fbq;
    delete fbWindow._fbq;
    scripts().forEach((script) => script.remove());
    document.cookie = '_fbp=; path=/; max-age=0';
    document.cookie = '_fbc=; path=/; max-age=0';
  });

  afterEach(() => {
    delete fbWindow.fbq;
    delete fbWindow._fbq;
    scripts().forEach((script) => script.remove());
    document.cookie = '_fbp=; path=/; max-age=0';
    document.cookie = '_fbc=; path=/; max-age=0';
  });

  it('não instala o pixel nem envia eventos antes do init', () => {
    expect(fbWindow.fbq).toBeUndefined();
    expect(scripts()).toHaveLength(0);
    expect(() => service.track('Contact')).not.toThrow();
    expect(fbWindow.fbq).toBeUndefined();
  });

  it('instala o stub, carrega o fbevents e desliga o autoConfig antes do PageView', () => {
    service.init();

    const fbq = fbWindow.fbq;
    expect(fbq).toBeTypeOf('function');
    expect(fbWindow._fbq).toBe(fbq);
    expect(scripts()).toHaveLength(1);
    expect(scripts()[0].async).toBe(true);

    const calls = fbq!.queue.map((args) => [args[0], args[1]]);
    expect(calls.slice(0, 3)).toEqual([
      ['set', 'autoConfig'],
      ['init', PIXEL_ID],
      ['track', 'PageView'],
    ]);
    expect(fbq!.queue[0]).toEqual(['set', 'autoConfig', false, PIXEL_ID]);
  });

  it('é idempotente no init e só religa o envio em chamadas seguintes', () => {
    service.init();
    service.init();

    expect(scripts()).toHaveLength(1);
    const fbq = fbWindow.fbq!;
    expect(fbq.queue.filter((args) => args[0] === 'init')).toHaveLength(1);
    expect(fbq.queue).toContainEqual(['consent', 'grant']);
  });

  it('envia eventos personalizados com parâmetros somente após o init', () => {
    service.init();
    service.track('Contact', { origem: 'whatsapp' });
    expect(fbWindow.fbq!.queue).toContainEqual(['track', 'Contact', { origem: 'whatsapp' }]);
  });

  it('revoga o consentimento, limpa _fbp/_fbc e bloqueia novos eventos', () => {
    service.init();
    document.cookie = '_fbp=fb.1.123; path=/';
    document.cookie = '_fbc=fb.1.456; path=/';
    expect(document.cookie).toContain('_fbp=');
    expect(document.cookie).toContain('_fbc=');

    service.disable();

    const fbq = fbWindow.fbq!;
    expect(fbq.queue).toContainEqual(['consent', 'revoke']);
    expect(document.cookie).not.toContain('_fbp=');
    expect(document.cookie).not.toContain('_fbc=');

    const queueLength = fbq.queue.length;
    service.track('Contact');
    expect(fbq.queue).toHaveLength(queueLength);
  });

  it('limpa cookies remanescentes mesmo sem init nesta sessão', () => {
    document.cookie = '_fbp=fb.1.123; path=/';
    document.cookie = '_fbc=fb.1.456; path=/';
    expect(document.cookie).toContain('_fbp=');

    service.disable();

    expect(document.cookie).not.toContain('_fbp=');
    expect(document.cookie).not.toContain('_fbc=');
    expect(fbWindow.fbq).toBeUndefined();
  });

  it('volta a enviar eventos se o consentimento for concedido novamente', () => {
    service.init();
    service.disable();
    service.init();

    const fbq = fbWindow.fbq!;
    expect(fbq.queue).toContainEqual(['consent', 'grant']);
    service.track('Contact');
    expect(fbq.queue).toContainEqual(['track', 'Contact', undefined]);
  });
});
