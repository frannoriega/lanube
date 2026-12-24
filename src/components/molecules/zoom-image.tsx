"use client";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";

/**
 * Imagen que se agranda al tocarla (las capturas de la documentación): abre un visor encima de la
 * página, sin cambiar de pestaña. Dentro del visor la imagen se ve entera, ajustada a la ventana;
 * tocarla (o el botón +/−) alterna con su **tamaño real**, que se recorre con scroll — lo que
 * hace falta para leer el texto chico de una captura de pantalla completa. Esc, tocar fuera o la
 * cruz lo cierran.
 *
 * Es un visor, no un detalle: las capturas son material de lectura y el visor no esconde nada
 * que la página no muestre ya (el criterio de «no abrir modales para ver detalles» es para datos
 * del sistema).
 */
export function ZoomImage({ src, alt }: { src: string; alt: string }) {
  const [open, setOpen] = useState(false);
  const [actualSize, setActualSize] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Ampliar: ${alt || "imagen"}`}
        className="group relative my-6 block w-full cursor-zoom-in overflow-hidden rounded-xl transition-shadow hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- capturas estáticas de /public */}
        <img src={src} alt={alt} loading="lazy" className="!my-0" />
        <span className="pointer-events-none absolute bottom-2 right-2 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
          Ampliar imagen
        </span>
      </button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setActualSize(false);
        }}
      >
        <DialogContent
          overlayClassName="bg-black/85"
          className="h-[94svh] w-[96vw] max-w-none gap-0 overflow-hidden border-0 bg-transparent p-0 shadow-none sm:max-w-none"
          showCloseButton={false}
        >
          <DialogTitle className="sr-only">{alt || "Imagen"}</DialogTitle>
          <div className="absolute right-3 top-3 z-10 flex gap-2">
            <button
              type="button"
              onClick={() => setActualSize((v) => !v)}
              aria-label={actualSize ? "Ajustar a la ventana" : "Tamaño real"}
              className="flex size-10 items-center justify-center rounded-full bg-white/90 text-black shadow hover:bg-white"
            >
              {actualSize ? (
                <Minus className="size-5" aria-hidden />
              ) : (
                <Plus className="size-5" aria-hidden />
              )}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar"
              className="flex size-10 items-center justify-center rounded-full bg-white/90 text-xl leading-none text-black shadow hover:bg-white"
            >
              ×
            </button>
          </div>
          <div
            className={cn(
              "size-full overflow-auto",
              !actualSize && "flex items-center justify-center",
            )}
            onClick={(e) => {
              // Tocar el fondo cierra; tocar la imagen alterna el zoom.
              if (e.target === e.currentTarget) setOpen(false);
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- capturas estáticas de /public */}
            <img
              src={src}
              alt={alt}
              onClick={() => setActualSize((v) => !v)}
              className={cn(
                "rounded-lg bg-white",
                actualSize
                  ? "max-w-none cursor-zoom-out"
                  : "max-h-full max-w-full cursor-zoom-in object-contain",
              )}
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
