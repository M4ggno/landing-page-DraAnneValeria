# Dra. Anne Valéria — site institucional

Landing page da Dra. Anne Valéria (Pneumologia, Alergia e Imunologia), feita com Angular 22,
Tailwind CSS 4 e Three.js. O deploy é 100% estático na Vercel.

## Requisitos

- Node.js 24+
- npm 12+

## Desenvolvimento

```bash
npm install
npm start
```

O servidor de desenvolvimento fica em `http://localhost:4200/`.

## Build de produção

```bash
npm run build
```

O script executa `ng build` e, em seguida, `node scripts/seo-inject.mjs`, que grava em
`dist/drAnnaValeria/browser`:

- `index.html` com title, description, Open Graph, Twitter, canonical e JSON-LD
  (Physician + FAQPage) em URLs absolutas;
- `sitemap.xml` e a linha `Sitemap:` em `robots.txt`, quando há domínio configurado;
- o ano corrente no copyright de `privacidade.html`.

Domínio do site: definido por `SITE_URL`. Na Vercel, sem `SITE_URL`, o pós-build usa
`VERCEL_PROJECT_PRODUCTION_URL` e depois `VERCEL_URL` como fallback. Sem nenhum deles, as tags
usam caminhos relativos.

```powershell
# PowerShell
$env:SITE_URL="https://annevaleria.aureaecosystem.com.br"; npm run build
```

```bash
# Bash
SITE_URL=https://annevaleria.aureaecosystem.com.br npm run build
```

Os headers de segurança (CSP, HSTS, Permissions-Policy) e o cache ficam em `vercel.json`.

## Testes

```bash
npx ng test --watch=false
```

A suíte usa Vitest com jsdom (`@angular/build:unit-test`).

## Auditoria de dependências

```bash
npm audit
```

## Estrutura

- `src/app/core/` — dados clínicos puros (`clinic-data.ts`), SEO (`seo.ts`), consentimento,
  pixel da Meta e serviço de WhatsApp;
- `src/app/components/` — seções da página (standalone, `OnPush`, signals);
- `public/` — fotos, ícones, fontes self-hosted, `privacidade.html` e `robots.txt`;
- `scripts/seo-inject.mjs` — pós-build de SEO/sitemap; `scripts/soft-alpha.mjs` e
  `scripts/upscale-cutout.mjs` — utilitários de imagem com `sharp`;
- `media-source/` — originais das fotos (não vão para o deploy).
