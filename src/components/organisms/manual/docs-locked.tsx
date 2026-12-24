import { Button } from "@/components/ui/button";
import { Lock } from "lucide-react";
import Link from "next/link";

/**
 * Lo que ve quien abre una página de gestión sin acceso. Es un componente de servidor: la
 * decisión se toma antes de leer el texto de la página, que ni siquiera se carga.
 */
export function DocsLocked({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="mt-8 flex max-w-xl flex-col items-start gap-4 rounded-lg border p-6">
      <Lock className="size-6 text-muted-foreground" aria-hidden />
      {signedIn ? (
        <p>
          Esta página describe una función que{" "}
          <strong>su rol no incluye</strong>, por lo que no se muestra. Si
          considera que le corresponde, solicite al equipo de La Nube la
          revisión de sus permisos.
        </p>
      ) : (
        <>
          <p>
            Esta página está destinada al <strong>equipo de gestión</strong>.
            Inicie sesión con su cuenta para consultar la documentación de las
            funciones habilitadas para su rol.
          </p>
          <Button asChild variant="brand">
            <Link href="/auth/signin?callbackUrl=/docs">Iniciar sesión</Link>
          </Button>
        </>
      )}
    </div>
  );
}
