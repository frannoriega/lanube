// Genera el PDF de una guía del manual a partir de su Markdown.
//
// Uso:  node scripts/manual/build-pdf.mjs [slug]      (por defecto: como-funcionan-las-reservas)
//   - Lee   `src/assets/manual/guias/<slug>.md`
//   - Escribe `public/manual/pdf/<slug>.pdf` (se versiona: es una guía que cualquier persona puede descargar;
//     la página de la guía en /docs lo ofrece para descargar).
//
// Es la **misma fuente** que se ve en la web: el Markdown no se duplica. Pandoc lo pasa a HTML y
// Chromium (el de Playwright, ya instalado para las capturas) lo imprime. Las rutas `/manual/…` de
// las imágenes se reescriben a archivos locales.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const require = createRequire(path.join(REPO, "package.json"));
const { chromium } = require("playwright");

const slug = process.argv[2] ?? "como-funcionan-las-reservas";
const SRC = path.join(REPO, "src/assets/manual/guias", `${slug}.md`);
const OUT_DIR = path.join(REPO, "public/manual/pdf");
const OUT = path.join(OUT_DIR, `${slug}.pdf`);
fs.mkdirSync(OUT_DIR, { recursive: true });

let md = fs.readFileSync(SRC, "utf8");
md = md.replace(/<!--[\s\S]*?-->/g, ""); // notas para quien edita: no van al PDF

// Portada: el H1 y la línea en cursiva que lo sigue.
const m = md.match(/^# (.+)\n+[*_](.+)[*_]\n/);
if (!m)
  throw new Error(
    "La guía tiene que empezar con «# Título» y una línea en cursiva",
  );
const [head, title, subtitle] = m;
md = md.slice(head.length);

const html = execFileSync(
  "pandoc",
  ["-f", "gfm", "-t", "html5", "--wrap=none"],
  {
    input: md,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  },
).replaceAll('src="/manual/', `src="file://${REPO}/public/manual/`);

const logo = `file://${REPO}/public/images/lanube-logo.svg`;
const page = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${title}</title>
<style>
  @page { size: A4; margin: 18mm 16mm 20mm; }
  * { box-sizing: border-box; }
  body { font: 11.5pt/1.55 Helvetica, Arial, sans-serif; color: #1f2937; margin: 0; }
  .cover { height: 250mm; display: flex; flex-direction: column; justify-content: center; page-break-after: always; }
  .cover img { width: 70mm; margin-bottom: 28mm; }
  .cover h1 { font-size: 34pt; line-height: 1.15; color: #0e2a47; margin: 0 0 8mm; }
  .cover p { font-size: 14pt; color: #4b5563; margin: 0; }
  .cover .bar { width: 28mm; height: 3mm; background: #1d4f91; margin-bottom: 8mm; }
  h2 { font-size: 20pt; color: #0e2a47; margin: 10mm 0 3mm; padding-bottom: 2mm; border-bottom: 2px solid #1d4f91; break-after: avoid; }
  h3 { font-size: 14pt; color: #1d4f91; margin: 7mm 0 2mm; break-after: avoid; }
  p, li { orphans: 3; widows: 3; }
  img { max-width: 100%; height: auto; display: block; margin: 4mm auto; border: 1px solid #d1d5db; border-radius: 3px; break-inside: avoid; }
  img[src$=".svg"] { border: 0; }
  blockquote { margin: 5mm 0; padding: 3mm 5mm; background: #fef3c7; border-left: 4px solid #f59e0b; border-radius: 3px; break-inside: avoid; }
  blockquote p { margin: 1mm 0; }
  table { border-collapse: collapse; width: 100%; margin: 4mm 0; font-size: 10.5pt; break-inside: avoid; }
  th, td { border: 1px solid #d1d5db; padding: 2mm 3mm; text-align: left; vertical-align: top; }
  th { background: #e5edf7; color: #0e2a47; }
  ol, ul { padding-left: 7mm; }
  li { margin: 1.2mm 0; }
  em { color: #4b5563; }
  strong { color: #111827; }
</style></head><body>
<section class="cover"><img src="${logo}" alt="La Nube"><div class="bar"></div><h1>${title}</h1><p>${subtitle}</p></section>
${html}
</body></html>`;

const tmp = path.join(OUT_DIR, `.${slug}.html`);
fs.writeFileSync(tmp, page);
const browser = await chromium.launch();
const p = await browser.newPage();
await p.goto(`file://${tmp}`, { waitUntil: "load" });
await p.evaluate(() =>
  Promise.all([...document.images].map((i) => i.decode().catch(() => {}))),
);
await p.pdf({
  path: OUT,
  format: "A4",
  printBackground: true,
  displayHeaderFooter: true,
  headerTemplate: "<span></span>",
  footerTemplate:
    '<div style="width:100%;font:8pt Helvetica,Arial,sans-serif;color:#6b7280;padding:0 16mm;display:flex;justify-content:space-between"><span>La Nube · Cómo funcionan las reservas</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
  margin: { top: "18mm", bottom: "20mm", left: "16mm", right: "16mm" },
});
await browser.close();
fs.rmSync(tmp);
console.log("PDF:", path.relative(REPO, OUT));
