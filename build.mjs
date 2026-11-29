import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const source = path => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n?/g, '\n');

export function buildPage() {
  const logo = name => 'data:image/svg+xml;base64,' + readFileSync(new URL('./logo-fica/' + name + '.svg', import.meta.url)).toString('base64');
  const logos = {
    LOGO_INLINE: source('./logo-fica/fica-site-verde-animado.svg')
      .replace(/<style>[\s\S]*?<\/style>/, '')
      .replace('<svg ', '<svg class="wordmark-logo" '),
    LOGO_STATIC: logo('fica-site-verde'),
    FAVICON_32: logo('favicon-verde-32'),
    FAVICON_16: logo('favicon-verde-16'),
  };
  const embedLogos = content => content.replace(/\{\{(LOGO_INLINE|LOGO_STATIC|FAVICON_32|FAVICON_16)\}\}/g, (_, key) => logos[key]);
  const js = '\n' + ['core.js', 'charts.js', 'demo.js', 'xlsx.js', 'ui.js'].map(file =>
    embedLogos(source('./src/' + file)).replace(/^import [^\n]+\n/gm, '').replace(/^export /gm, '').trimEnd()).join('\n\n') + '\n';
  const font = name => 'data:font/woff2;base64,' + readFileSync(new URL('./src/fonts/' + name + '.woff2', import.meta.url)).toString('base64');
  const fonts = { FONT: font('display'), FONT_BODY: font('body'), FONT_HAND: font('hand') };
  const css = '\n' + source('./src/style.css').trimEnd().replace(/\{\{(FONT(?:_BODY|_HAND)?)\}\}/g, (_, key) => fonts[key]) + '\n';
  if (/<\/script/i.test(js) || /<\/style/i.test(css)) throw new Error('Bloco inline contém uma tag de fechamento.');
  const sha = value => 'sha256-' + createHash('sha256').update(value, 'utf8').digest('base64');
  const csp = `default-src 'none'; script-src '${sha(js)}'; style-src '${sha(css)}'; img-src data:; font-src data:; media-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'`;
  const blocks = { CSP: csp, CSS: css, JS: js };
  const page = embedLogos(source('./src/template.html')).replace(/\{\{(CSP|CSS|JS)\}\}/g, (_, key) => blocks[key]);
  writeFileSync(new URL('./index.html', import.meta.url), page, 'utf8');
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) buildPage();
