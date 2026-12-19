import { DOCUMENT, Injectable, inject } from '@angular/core';

/** Pixel da Dra. Anne Valéria no Meta Ads. */
const PIXEL_ID = '1146034754661776';

const FBEVENTS_URL = 'https://connect.facebook.net/en_US/fbevents.js';

/** Cookies gravados pelo pixel no domínio do site. */
const PIXEL_COOKIES = ['_fbp', '_fbc'];

/** Mesma forma do stub oficial: enfileira chamadas até o fbevents.js chegar. */
type Fbq = {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: Fbq;
  loaded: boolean;
  version: string;
};

type FacebookWindow = Window & { fbq?: Fbq; _fbq?: Fbq };

/**
 * Pixel de anúncios da Meta.
 *
 * Só é instalado depois do aceite (ver ConsentService). Antes disso `fbq` não existe,
 * nenhuma requisição sai para a Meta e `track()` não faz nada. Se o consentimento for
 * revogado, os eventos param e os cookies do pixel são apagados.
 */
@Injectable({ providedIn: 'root' })
export class FacebookPixelService {
  private readonly document = inject(DOCUMENT);
  private initialized = false;
  private enabled = false;

  /** Idempotente: chamadas seguintes só religam o envio de eventos. */
  init(): void {
    const win = this.document.defaultView as FacebookWindow | null;
    if (!win) return;

    if (this.initialized) {
      this.setEnabled(true);
      return;
    }

    const fbq = this.installStub(win);
    this.injectScript(win);
    // Evita a coleta automática de metadados (botões, microdados) fora do escopo consentido.
    fbq('set', 'autoConfig', false, PIXEL_ID);
    fbq('init', PIXEL_ID);
    fbq('track', 'PageView');

    this.initialized = true;
    this.enabled = true;
  }

  /** Encerra o envio de eventos e descarta os cookies do pixel. */
  disable(): void {
    if (this.initialized) this.setEnabled(false);
    // Limpa mesmo sem init nesta sessão: cookies _fbp/_fbc de 90 dias podem ter
    // sobrado de uma sessão anterior com consentimento (ou localStorage apagado).
    this.clearCookies();
  }

  /** Dispara um evento padrão da Meta; ignorado sem consentimento. */
  track(event: string, params?: Record<string, unknown>): void {
    if (!this.enabled) return;
    const win = this.document.defaultView as FacebookWindow | null;
    win?.fbq?.('track', event, params);
  }

  private setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    const win = this.document.defaultView as FacebookWindow | null;
    win?.fbq?.('consent', enabled ? 'grant' : 'revoke');
  }

  private clearCookies(): void {
    let host = '';
    try {
      host = this.document.location?.hostname ?? '';
    } catch {
      host = '';
    }
    const domains = new Set<string>(['']);
    if (host && !/^\d+(\.\d+){3}$/.test(host) && !host.includes(':')) {
      domains.add(host);
      domains.add(`.${host}`);
      const parts = host.split('.');
      // Também expira nos domínios-pai (ex.: .dominio.com quando o host é www.dominio.com.br).
      // Sufixos públicos como .com.br são rejeitados pelo próprio navegador (PSL).
      for (let i = 1; i <= parts.length - 2; i++) {
        const parent = parts.slice(i).join('.');
        domains.add(parent);
        domains.add(`.${parent}`);
      }
    }
    for (const name of PIXEL_COOKIES) {
      for (const domain of domains) {
        const domainAttr = domain ? ` domain=${domain};` : '';
        try {
          this.document.cookie = `${name}=; path=/; max-age=0;${domainAttr} SameSite=Lax`;
        } catch {
          // Ambientes sandbox/restritos podem bloquear acesso a cookies.
        }
      }
    }
  }

  private installStub(win: FacebookWindow): Fbq {
    if (win.fbq) return win.fbq;

    const fbq = ((...args: unknown[]) => {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue.push(args);
    }) as Fbq;

    fbq.push = fbq;
    fbq.queue = [];
    fbq.loaded = true;
    fbq.version = '2.0';

    win.fbq = fbq;
    win._fbq = fbq;
    return fbq;
  }

  private injectScript(win: FacebookWindow): void {
    const script = win.document.createElement('script');
    script.async = true;
    script.src = FBEVENTS_URL;
    win.document.head.appendChild(script);
  }
}
