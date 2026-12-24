import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { canViewManualPage } from "./access";
import { isPermission } from "@/lib/rbac";
import { allManualPages, getManualPage, MANUAL, manualPath } from "./registry";
import {
  manualAssetFile,
  manualAssetRefs,
  PRIVATE_IMG_PREFIX,
  manualPageLinks,
  splitManualBlocks,
  stripCover,
  stripEditorNotes,
} from "./text";

/**
 * Lo mecánico del manual (`/docs`): que el registro y los archivos coincidan y que ninguna
 * imagen ni enlace quede roto. Lo que **no** puede verificar un test —que el texto siga siendo
 * verdad— se cuida con la regla de CLAUDE.md §24 (toda funcionalidad actualiza su página).
 */

const ROOT = process.cwd();
const MANUAL_DIR = join(ROOT, "src/assets/manual");

function mdFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory()
      ? mdFiles(p)
      : name.endsWith(".md")
        ? [relative(MANUAL_DIR, p)]
        : [];
  });
}

const read = (file: string) => readFileSync(join(MANUAL_DIR, file), "utf8");

describe("registro del manual", () => {
  it("los slugs de sección y de página son únicos y en kebab-case", () => {
    const slug = /^[a-z0-9]+(-[a-z0-9]+)*$/;
    expect(new Set(MANUAL.map((s) => s.slug)).size).toBe(MANUAL.length);
    for (const s of MANUAL) {
      expect(s.slug).toMatch(slug);
      expect(new Set(s.pages.map((p) => p.slug)).size).toBe(s.pages.length);
      for (const p of s.pages) expect(p.slug).toMatch(slug);
    }
  });

  it("cada página registrada tiene su archivo, y cada archivo está registrado", () => {
    const registered = allManualPages().map(({ page }) => page.file);
    for (const file of registered) {
      expect(existsSync(join(MANUAL_DIR, file)), file).toBe(true);
      expect(read(file).trim().length, file).toBeGreaterThan(200);
    }
    expect(mdFiles(MANUAL_DIR).sort()).toEqual([...registered].sort());
  });

  it("cada página vive en la carpeta de su sección y lleva fecha de revisión válida", () => {
    for (const { section, page } of allManualPages()) {
      expect(page.file.startsWith(`${section.slug}/`)).toBe(true);
      expect(page.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(page.title.length).toBeGreaterThan(3);
      expect(page.summary.length).toBeGreaterThan(30);
    }
  });

  it("cada página empieza con su título y los comentarios de edición no sobreviven al render", () => {
    for (const { page } of allManualPages()) {
      const md = read(page.file);
      expect(md.startsWith("# "), page.file).toBe(true);
      expect(stripEditorNotes(md)).not.toContain("<!--");
    }
  });

  it("cada imagen, diagrama y PDF citado existe en public/manual", () => {
    for (const { page } of allManualPages()) {
      for (const ref of manualAssetRefs(read(page.file))) {
        expect(
          existsSync(join(ROOT, manualAssetFile(ref))),
          `${page.file} → ${ref}`,
        ).toBe(true);
      }
      if (page.pdf)
        expect(
          existsSync(join(ROOT, "public", page.pdf.href)),
          page.pdf.href,
        ).toBe(true);
    }
  });

  it("cada enlace interno del manual llega a una página que existe", () => {
    for (const { page } of allManualPages()) {
      for (const link of manualPageLinks(read(page.file))) {
        if (link === "/docs") continue;
        const [, , section, pageSlug] = link.split("/");
        expect(
          getManualPage(section, pageSlug),
          `${page.file} → ${link}`,
        ).not.toBeNull();
      }
    }
  });

  it("toda imagen lleva texto alternativo", () => {
    for (const { page } of allManualPages()) {
      const withoutAlt = [...read(page.file).matchAll(/!\[\s*\]\(/g)];
      expect(withoutAlt, page.file).toEqual([]);
    }
  });

  it("manualPath arma la URL pública", () => {
    expect(manualPath("guias", "x")).toBe("/docs/guias/x");
  });

  it("stripCover quita el título y la línea en cursiva, y nada más", () => {
    expect(stripCover("# Hola\n\n*sub*\n\n## Uno\ntexto")).toBe(
      "## Uno\ntexto",
    );
    expect(stripCover("# Hola\n\n## Uno")).toBe("## Uno");
  });
});

describe("cajas de pestañas", () => {
  it("parte el markdown en texto y pestañas", () => {
    const blocks = splitManualBlocks(
      "Antes\n\n:::tabs\n::tab Claude\nUno\n\n::tab ChatGPT\nDos\n:::\n\nDespués",
    );
    expect(blocks).toEqual([
      { type: "markdown", text: "Antes" },
      {
        type: "tabs",
        tabs: [
          { label: "Claude", text: "Uno" },
          { label: "ChatGPT", text: "Dos" },
        ],
      },
      { type: "markdown", text: "Después" },
    ]);
  });

  it("sin pestañas devuelve un solo trozo de markdown", () => {
    expect(splitManualBlocks("Solo texto")).toEqual([
      { type: "markdown", text: "Solo texto" },
    ]);
  });

  it("toda caja de pestañas de las páginas tiene al menos dos opciones con contenido", () => {
    for (const { page } of allManualPages()) {
      const raw = readFileSync(join(MANUAL_DIR, page.file), "utf8");
      for (const block of splitManualBlocks(raw)) {
        if (block.type !== "tabs") continue;
        expect(block.tabs.length, page.file).toBeGreaterThanOrEqual(2);
        for (const t of block.tabs) expect(t.text, page.file).not.toBe("");
      }
    }
  });
});

describe("acceso por permisos", () => {
  it("toda página de gestión declara permisos válidos; las demás son públicas", () => {
    for (const { section, page } of allManualPages()) {
      for (const p of page.requires ?? []) {
        expect(isPermission(p), `${page.slug}: ${p}`).toBe(true);
      }
      if (section.audience === "gestion") {
        expect(page.requires?.length, page.slug).toBeGreaterThan(0);
      } else {
        expect(page.requires, page.slug).toBeUndefined();
      }
    }
  });

  it("canViewManualPage: público, sin sesión, con permiso, sin permiso y superadmin", () => {
    const page = { requires: ["news:manage", "news:approve"] as const };
    const p = { requires: [...page.requires] };
    expect(canViewManualPage({}, null)).toBe(true);
    expect(canViewManualPage(p, null)).toBe(false);
    expect(
      canViewManualPage(p, {
        permissions: ["events:manage"],
        isSuperadmin: false,
      }),
    ).toBe(false);
    expect(
      canViewManualPage(p, {
        permissions: ["news:manage"],
        isSuperadmin: false,
      }),
    ).toBe(true);
    expect(canViewManualPage(p, { permissions: [], isSuperadmin: true })).toBe(
      true,
    );
  });
});

describe("contenido privado de la documentación", () => {
  it("las imágenes privadas solo las cita una página restringida y no están en public/", () => {
    for (const { page } of allManualPages()) {
      for (const ref of manualAssetRefs(read(page.file))) {
        if (!ref.startsWith(PRIVATE_IMG_PREFIX)) continue;
        expect(
          page.requires?.length,
          `${page.file} cita ${ref}`,
        ).toBeGreaterThan(0);
        expect(
          existsSync(
            join(
              ROOT,
              "public/manual/img",
              ref.slice(PRIVATE_IMG_PREFIX.length),
            ),
          ),
          `${ref} no debe estar también en public/`,
        ).toBe(false);
      }
    }
  });

  it("una página restringida no se genera en el build (no hay HTML público con su texto)", () => {
    const src = readFileSync(
      join(ROOT, "src/app/docs/[section]/[page]/page.tsx"),
      "utf8",
    );
    expect(src).toMatch(/!page\.requires/);
    const gated = readFileSync(
      join(ROOT, "src/app/docs/gestion/[page]/page.tsx"),
      "utf8",
    );
    // El texto solo se lee después de comprobar el permiso.
    expect(gated).toMatch(/canCurrentUserViewPage/);
    expect(gated).toMatch(/allowed\s*\?\s*await readManualMarkdown/);
    const guard = readFileSync(join(ROOT, "src/lib/manual/private.ts"), "utf8");
    expect(guard).toMatch(/\bauth\(\)/);
    expect(guard).toMatch(/canViewManualPage/);
    const img = readFileSync(
      join(ROOT, "src/app/docs/gestion/img/[name]/route.ts"),
      "utf8",
    );
    expect(img).toMatch(/canCurrentUserViewPrivateAsset/);
  });
});
