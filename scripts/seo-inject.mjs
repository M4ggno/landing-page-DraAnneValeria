// Pós-build: escreve as tags de SEO/compartilhamento (de src/app/core/seo.ts) no index.html final.
// Crawlers de prévia (WhatsApp, Instagram, Facebook, LinkedIn, X) não executam JavaScript,
// então as tags precisam estar no HTML estático, com URLs absolutas.
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const coreDir = join(root, 'src/app/core');
const indexPath = join(root, 'dist/drAnnaValeria/browser/index.html');
const browserDir = dirname(indexPath);

/** Escapa texto para conteúdo XML (usado no sitemap.xml). */
const escapeXml = (value) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

// Transpila os módulos puros de src/app/core (funciona em qualquer versão de Node,
// sem depender de type-stripping). `seo.ts` importa `./clinic-data`; os dois vão para o
// mesmo diretório temporário com os imports relativos apontando para `.mjs`.
const CORE_MODULES = ['clinic-data.ts', 'seo.ts'];
const tmp = await mkdtemp(join(tmpdir(), 'seo-'));
let seoModule;
try {
  for (const file of CORE_MODULES) {
    const source = await readFile(join(coreDir, file), 'utf8');
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    // ESM exige extensão explícita em imports relativos (`./clinic-data` -> `./clinic-data.mjs`).
    const resolved = outputText.replace(
      /(from\s+['"])(\.\.?\/[^'"]+)(['"])/g,
      (_match, start, spec, end) => `${start}${spec.replace(/\.(ts|mjs|js)$/, '')}.mjs${end}`,
    );
    await writeFile(join(tmp, file.replace(/\.ts$/, '.mjs')), resolved);
  }
  seoModule = await import(pathToFileURL(join(tmp, 'seo.mjs')).href);
} finally {
  await rm(tmp, { recursive: true, force: true });
}
const { SEO, normalizeSiteUrl, renderSeoHead } = seoModule;

// Tenta cada candidato em ordem: um SITE_URL inválido não pode descartar os fallbacks da Vercel.
const siteUrl =
  [process.env.SITE_URL, SEO.siteUrl, process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.VERCEL_URL]
    .map((candidate) => normalizeSiteUrl(candidate))
    .find(Boolean) ?? '';
if (!siteUrl) {
  console.warn('[seo] Nenhuma URL definida (SITE_URL / VERCEL_PROJECT_PRODUCTION_URL): usando caminhos relativos.');
}

const html = await readFile(indexPath, 'utf8');
const pattern = /[ \t]*<!-- SEO:START[\s\S]*?<!-- SEO:END -->/;
if (!pattern.test(html)) {
  throw new Error('[seo] Marcadores <!-- SEO:START --> / <!-- SEO:END --> não encontrados em index.html');
}
await writeFile(indexPath, html.replace(pattern, () => renderSeoHead(siteUrl)));
console.log(`[seo] Tags injetadas em index.html (${siteUrl || 'sem domínio'})`);

// Sitemap + linha Sitemap: no robots.txt (a página é única; âncoras não são URLs de sitemap).
if (siteUrl) {
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${escapeXml(siteUrl)}/</loc>
    <changefreq>monthly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
  await writeFile(join(browserDir, 'sitemap.xml'), sitemap);
  try {
    const robotsPath = join(browserDir, 'robots.txt');
    let robots = await readFile(robotsPath, 'utf8');
    if (!/^\s*Sitemap:/im.test(robots)) {
      robots = `${robots.trimEnd()}\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
      await writeFile(robotsPath, robots);
    }
  } catch {
    // robots.txt ausente: ignora
  }
  console.log(`[seo] sitemap.xml gerado (${siteUrl}/sitemap.xml)`);
}

// Mantém o ano do copyright de privacidade.html alinhado ao ano do build.
try {
  const privacyPath = join(browserDir, 'privacidade.html');
  const privacyHtml = await readFile(privacyPath, 'utf8');
  const updated = privacyHtml.replace(/(&copy;\s*)\d{4}/, `$1${new Date().getFullYear()}`);
  if (updated !== privacyHtml) await writeFile(privacyPath, updated);
} catch {
  // privacidade.html ausente no dist: ignora
}

