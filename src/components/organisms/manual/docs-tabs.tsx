"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/**
 * Caja de pestañas de la documentación (ver `splitManualBlocks`): una opción por pestaña —cada
 * asistente de IA, cada sistema— para que quien lee vea solo la que le toca. El contenido de
 * cada pestaña llega ya dibujado desde el servidor (`panels`), así que esto solo elige cuál
 * mostrar. Con una sola pestaña elegida a la vez, el resto no ocupa lugar.
 */
export function DocsTabs({
  tabs,
}: {
  tabs: Array<{ label: string; content: React.ReactNode }>;
}) {
  return (
    <Tabs
      defaultValue="0"
      className="my-8 gap-0 overflow-hidden rounded-xl border border-border/50 bg-card/60"
    >
      <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-none border-b border-border/50 bg-muted/50 p-1.5">
        {tabs.map((t, i) => (
          <TabsTrigger
            key={t.label}
            value={String(i)}
            className="flex-none px-4 data-[state=active]:bg-background data-[state=active]:text-la-nube-ink data-[state=active]:shadow-sm dark:data-[state=active]:bg-card dark:data-[state=active]:text-foreground"
          >
            {t.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((t, i) => (
        <TabsContent
          key={t.label}
          value={String(i)}
          className="space-y-3 p-6 text-base leading-7"
        >
          {t.content}
        </TabsContent>
      ))}
    </Tabs>
  );
}
