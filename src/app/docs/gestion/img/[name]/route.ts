import { auth } from "@/lib/auth";
import { canCurrentUserViewPrivateAsset } from "@/lib/manual/private";
import { PRIVATE_IMG_PREFIX } from "@/lib/manual/text";
import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Capturas de las páginas de gestión de la documentación. No están en `public/`: este es el único
 * camino, y responde **solo** con la sesión iniciada y alguno de los permisos de las páginas que
 * citan la imagen. Cualquier otra cosa —sin sesión, sin permiso, nombre inválido, no citada— es
 * un 404 igual, para que no se pueda saber qué archivos existen.
 */
export const dynamic = "force-dynamic";

const NAME = /^[a-z0-9][a-z0-9-]*\.png$/;

const NOT_FOUND = () =>
  new Response("Not found", {
    status: 404,
    headers: { "Cache-Control": "private, no-store" },
  });

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  if (!NAME.test(name)) return NOT_FOUND();
  // `auth()` acá deja explícito que la ruta lee la sesión; la decisión completa está en el helper.
  await auth();
  if (!(await canCurrentUserViewPrivateAsset(`${PRIVATE_IMG_PREFIX}${name}`))) {
    return NOT_FOUND();
  }
  try {
    const bytes = await readFile(
      path.join(process.cwd(), "src/assets/manual/private/img", name),
    );
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "image/png",
        // Nunca en una caché compartida: el mismo URL da 404 a otra persona.
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NOT_FOUND();
  }
}
