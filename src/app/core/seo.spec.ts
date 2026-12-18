import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { CLINICS, CRMS, SERVICES, WHATSAPP_NUMBER } from './clinic-data';
import {
  FAQS,
  renderSeoHead,
  applySeo,
  normalizeSiteUrl,
  seoJsonLd,
} from './seo';

describe('clinic-data', () => {
  it('mantém os registros, unidades e serviços esperados', () => {
    expect(CRMS).toEqual(['CRM PB 3738', 'CRM PE 20972', 'CRM BA 28449', 'CRM RN 2940']);
    expect(WHATSAPP_NUMBER).toBe('5583982349308');
    expect(WHATSAPP_NUMBER).toMatch(/^[1-9]\d{11,14}$/);
    expect(CLINICS).toHaveLength(6);
    expect(CLINICS.find((clinic) => clinic.state === 'BA')?.city).toBe('Bahia');
    expect(SERVICES).toHaveLength(7);
    expect(SERVICES.every((service) => service.icon.length > 0)).toBe(true);
  });
});

describe('normalizeSiteUrl', () => {
  it('aceita domínios válidos e devolve apenas a origem', () => {
    expect(normalizeSiteUrl('https://annevaleria.aureaecosystem.com.br')).toBe(
      'https://annevaleria.aureaecosystem.com.br',
    );
    expect(normalizeSiteUrl('https://annevaleria.aureaecosystem.com.br/privacidade.html?x=1')).toBe(
      'https://annevaleria.aureaecosystem.com.br',
    );
    expect(normalizeSiteUrl('  https://example.com  ')).toBe('https://example.com');
    expect(normalizeSiteUrl('annevaleria.aureaecosystem.com.br')).toBe(
      'https://annevaleria.aureaecosystem.com.br',
    );
    expect(normalizeSiteUrl('example.com:8080')).toBe('https://example.com:8080');
  });

  it('rejeita valores vazios, esquemas inválidos e payloads de injeção', () => {
    const invalid = [
      undefined,
      null,
      '',
      '   ',
      '//evil.com',
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'ftp://example.com',
      'com.app://x',
      'https://user:pass@example.com',
      'https://example.com/"><script>alert(1)</script>',
      "https://example.com/'>",
      'https://example.com/\nSet-Cookie: x=1',
      'https://example.com\\@evil.com',
      'not a url',
    ];
    for (const input of invalid) {
      expect(normalizeSiteUrl(input)).toBe('');
    }
  });
});

describe('renderSeoHead', () => {
  it('gera title, meta tags, canonical e JSON-LD com URLs absolutas', () => {
    const html = renderSeoHead('https://annevaleria.aureaecosystem.com.br');

    expect(html).toContain('<title>Dra. Anne Valéria');
    expect(html).toContain('<link rel="canonical" href="https://annevaleria.aureaecosystem.com.br/">');
    expect(html).toContain(
      '<meta property="og:url" content="https://annevaleria.aureaecosystem.com.br/">',
    );
    expect(html).toContain(
      '<meta property="og:image" content="https://annevaleria.aureaecosystem.com.br/og-image.jpg">',
    );

    const jsonLds = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
      (match) => JSON.parse(match[1]) as Record<string, unknown>,
    );
    const physician = jsonLds.find((entry) => entry['@type'] === 'Physician');
    const faq = jsonLds.find((entry) => entry['@type'] === 'FAQPage');

    expect(physician?.['telephone']).toBe('+5583982349308');
    expect(physician?.['url']).toBe('https://annevaleria.aureaecosystem.com.br/');
    expect(physician?.['areaServed']).toContain('Bahia');
    expect(physician?.['areaServed']).toHaveLength(CLINICS.length);
    expect(physician?.['availableService']).toHaveLength(SERVICES.length);
    expect(faq?.['mainEntity']).toHaveLength(FAQS.length);
  });

  it('omite canonical e og:url quando não há domínio', () => {
    const html = renderSeoHead('');
    expect(html).not.toContain('rel="canonical"');
    expect(html).not.toContain('property="og:url"');
    const jsonLd = seoJsonLd('');
    expect(jsonLd['url']).toBeUndefined();
    expect(jsonLd['image']).toBe('/og-image.jpg');
  });

  it('escapa caracteres perigosos na URL ao montar as tags', () => {
    const html = renderSeoHead('https://example.com/"><script>alert(1)</script>');
    expect(html).not.toContain('"><script>');
    expect(html).toContain(
      'href="https://example.com/&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;/"',
    );
    expect(html.match(/<script type="application\/ld\+json">/g)).toHaveLength(2);
  });
});

describe('applySeo', () => {
  let originalHead: string;

  const canonicalHref = (): string | null | undefined =>
    document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.getAttribute('href');
  const ogUrl = (): string | null | undefined =>
    document.head
      .querySelector<HTMLMetaElement>('meta[property="og:url"]')
      ?.getAttribute('content');

  beforeEach(() => {
    originalHead = document.head.innerHTML;
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    document.head.innerHTML = originalHead;
  });

  it('substitui canonical e og:url inválidos pela origem segura da página', () => {
    document.head.innerHTML =
      '<link rel="canonical" href="javascript:alert(1)"><meta property="og:url" content="//evil.com">';
    const meta = TestBed.inject(Meta);
    const title = TestBed.inject(Title);

    applySeo(meta, title, document);

    const origin = document.location.origin;
    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const ogUrl = document.head.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    expect(canonical?.getAttribute('href')).toBe(`${origin}/`);
    expect(canonical?.getAttribute('href')).not.toContain('javascript:');
    expect(ogUrl?.getAttribute('content')).toBe(`${origin}/`);
    expect(title.getTitle()).toContain('Dra. Anne Valéria');
  });

  it('ignora canonical protocol-relative e usa a origem da página', () => {
    document.head.innerHTML =
      '<link rel="canonical" href="//evil.com"><meta property="og:url" content="https://annevaleria.aureaecosystem.com.br/">';
    const meta = TestBed.inject(Meta);
    const title = TestBed.inject(Title);

    applySeo(meta, title, document);

    const origin = document.location.origin;
    expect(canonicalHref()).toBe(`${origin}/`);
    expect(ogUrl()).toBe(`${origin}/`);
    expect(canonicalHref()).not.toContain('evil.com');
    expect(ogUrl()).not.toContain('evil.com');
  });

  it('não reescreve title nem metatags quando o build já deixou canonical e og:url válidos', () => {
    document.head.innerHTML =
      '<link rel="canonical" href="https://annevaleria.aureaecosystem.com.br/"><meta property="og:url" content="https://annevaleria.aureaecosystem.com.br/">';
    const meta = TestBed.inject(Meta);
    const title = TestBed.inject(Title);
    const setTitle = vi.spyOn(title, 'setTitle');
    const updateTag = vi.spyOn(meta, 'updateTag');

    applySeo(meta, title, document);

    expect(setTitle).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://annevaleria.aureaecosystem.com.br/',
    );
  });
});
