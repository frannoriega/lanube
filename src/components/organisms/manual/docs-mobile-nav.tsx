"use client";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Índice de la documentación en el teléfono y la tablet: un botón en la barra que abre el mismo
 * índice (`ManualNav`, llega como `children`, ya renderizado en el servidor) en un panel lateral.
 * Desde `lg` el índice está fijo a la izquierda y este botón no se ve. Se cierra solo al navegar.
 */
export function DocsMobileNav({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Navegar a otra página cierra el panel (el layout no se vuelve a montar entre páginas).
  useEffect(() => setOpen(false), [pathname]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label="Abrir el índice de la documentación"
        >
          <Menu className="size-5" aria-hidden />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-80 overflow-y-auto p-4">
        <SheetTitle className="mb-1">Documentación</SheetTitle>
        <SheetDescription className="sr-only">
          Índice de todas las páginas de la documentación.
        </SheetDescription>
        <div className="mt-4">{children}</div>
      </SheetContent>
    </Sheet>
  );
}
