import { MaintenanceBanner } from "@/components/organisms/maintenance/maintenance-banner";
import ParticlesLayout from "@/components/organisms/layouts/particles-layout";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "next-themes";
import { Suspense } from "react";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      forcedTheme="light"
    >
      <ParticlesLayout backgroundClass="bg-la-nube-primary" forceTheme="dark">
        {/* Avisos «de miembros» (p. ej. la pausa de reservas): acá todavía no se sabe quién es. */}
        <MaintenanceBanner
          placement="auth"
          className="relative z-10 mx-auto w-full max-w-xl px-4 pt-4"
        />
        <Suspense>{children}</Suspense>
        <Toaster />
      </ParticlesLayout>
    </ThemeProvider>
  );
}
