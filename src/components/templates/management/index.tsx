"use client";

import Logo from "@/components/atoms/logos/lanube";
import { ManagementBreadcrumbs } from "@/components/molecules/management-breadcrumbs";
import { MaintenanceBanner } from "@/components/organisms/maintenance/maintenance-banner";
import { NotificationBell } from "@/components/molecules/notification-bell";
import { ThemeToggle } from "@/components/molecules/theme";
import UserProfile from "@/components/molecules/user-profile";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import useUser from "@/hooks/use-user";
import { getSpaceIcon } from "@/lib/constants/spaces";
import { hasPermission, isAdminRole, type Permission } from "@/lib/rbac";
import {
  BarChart3,
  Building2,
  Calendar,
  CalendarDays,
  CalendarRange,
  ChevronDown,
  FileText,
  Construction,
  Contact,
  History,
  LayoutDashboard,
  LucideProps,
  Menu,
  CalendarOff,
  DoorOpen,
  Newspaper,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  Tags,
  User,
  UserCheck,
  Users,
  Wrench,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ForwardRefExoticComponent,
  Fragment,
  RefAttributes,
  useMemo,
  useState,
} from "react";

/** A reservable space's sidebar link, resolved from the DB (icon by name) so slugs always match. */
export interface SpaceNavItem {
  name: string;
  href: string;
  iconName: string | null;
}

interface ManagementLayoutProps {
  children: React.ReactNode;
  userType: "user" | "admin";
  /** DB-driven space links for the user sidebar (ignored for admin). */
  spaceNav?: SpaceNavItem[];
}

interface NavigationItem {
  name: string;
  href?: string;
  icon: ForwardRefExoticComponent<
    Omit<LucideProps, "ref"> & RefAttributes<SVGSVGElement>
  >;
  children?: NavigationItem[];
  /** Admin items only: hidden unless the signed-in role has this permission
   * (defaults to "admin:access", i.e. shown to any admin-shell role). Lets a
   * narrow role like Comunicador see only what it can actually use. */
  permission?: Permission;
  /**
   * Sección del menú del panel (solo admin, 2026-11-17): los ítems se agrupan bajo un título
   * chico cada vez que cambia la sección, en el orden de la lista. Una sección cuyos ítems no
   * puede ver el rol no aparece (los títulos salen de los ítems visibles).
   */
  section?: string;
}

const navigation: Record<"user" | "admin", NavigationItem[]> = {
  // Fixed user items. Space links are inserted between these two from the DB (see navItems),
  // so a superadmin renaming/adding a space is reflected without touching this file.
  user: [
    {
      name: "Panel de control",
      href: "/user/dashboard",
      icon: LayoutDashboard,
    },
    {
      name: "Mis eventos",
      href: "/user/events",
      icon: CalendarDays,
    },
    // Milestone 32: calendario de actividades (solo lectura).
    {
      name: "Calendario",
      href: "/user/calendar",
      icon: CalendarRange,
    },
  ],
  admin: [
    { name: "Panel", href: "/admin/dashboard", icon: LayoutDashboard },
    {
      // Milestone 32: todo lo que pasa en La Nube. Va justo bajo el Panel y sin sección
      // propia: es una vista general, no una herramienta de «Reservas».
      name: "Calendario",
      href: "/admin/calendar",
      icon: CalendarRange,
      permission: "reservations:manage",
    },
    {
      name: "Usuarios",
      href: "/admin/users",
      section: "Personas",
      icon: Users,
      permission: "users:manage",
    },
    {
      name: "Cambios de datos",
      href: "/admin/profile-requests",
      section: "Personas",
      icon: UserCheck,
      permission: "users:profile-requests:review",
    },
    {
      name: "Reservas",
      href: "/admin/reservations",
      section: "Reservas",
      icon: Calendar,
      permission: "reservations:manage",
    },
    {
      name: "Días cerrados",
      href: "/admin/closed-days",
      section: "Reservas",
      icon: CalendarOff,
      permission: "closed-days:manage",
    },
    {
      name: "Eventos",
      href: "/admin/events",
      section: "Eventos",
      icon: CalendarDays,
      permission: "events:manage",
    },
    {
      // Milestone 30: la puerta. Aparte de «Eventos» para que un rol de recepción (solo
      // `events:checkin`) tenga por dónde entrar sin ver la gestión de eventos.
      name: "Check-in",
      href: "/admin/events/checkin",
      section: "Eventos",
      icon: DoorOpen,
      permission: "events:checkin",
    },
    {
      name: "Formularios",
      href: "/admin/forms",
      section: "Eventos",
      icon: FileText,
      permission: "forms:manage",
    },
    {
      name: "Noticias",
      href: "/admin/news",
      section: "Contenido",
      icon: Newspaper,
      permission: "news:manage",
    },
    {
      name: "Reportes",
      href: "/admin/reports",
      section: "Análisis",
      icon: BarChart3,
      permission: "reports:view",
    },
  ],
};

/**
 * Superadmin-only configuration section. Each child declares the permission that gates its
 * own middleware rule (ADMIN_PATH_PERMISSIONS in src/middleware.ts) — keep the two in sync.
 * Children are filtered individually rather than the whole section being all-or-nothing,
 * so a custom role granted just one config permission sees just that entry.
 */
const configNavigation: NavigationItem = {
  name: "Configuración",
  icon: Settings,
  section: "Sistema",
  children: [
    {
      name: "Espacios",
      href: "/admin/spaces",
      icon: Building2,
      permission: "spaces:manage",
    },
    {
      name: "Recursos",
      href: "/admin/resources",
      icon: Wrench,
      permission: "resources:manage",
    },
    {
      name: "Tipos de reserva",
      href: "/admin/reservation-types",
      icon: Tags,
      permission: "reservation-types:manage",
    },
    {
      name: "Contacto",
      href: "/admin/site",
      icon: Contact,
      permission: "site-config:manage",
    },
    {
      name: "Temas del landing",
      href: "/admin/themes",
      icon: Sparkles,
      permission: "landing-themes:manage",
    },
    {
      name: "Mantenimiento",
      href: "/admin/maintenance",
      icon: Construction,
      permission: "maintenance:manage",
    },
    {
      name: "Roles y permisos",
      href: "/admin/roles",
      icon: ShieldCheck,
      permission: "roles:manage",
    },
    {
      name: "Auditoría",
      href: "/admin/audit",
      icon: History,
      permission: "audit:view",
    },
  ],
};

export default function ManagementLayout({
  children,
  userType,
  spaceNav = [],
}: ManagementLayoutProps) {
  const user = useUser();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Groups whose child is the current page start expanded.
  const [expandedItems, setExpandedItems] = useState<string[]>(() =>
    configNavigation.children?.some((c) => c.href && pathname === c.href)
      ? [configNavigation.name]
      : [],
  );
  const toggleExpanded = (itemName: string) => {
    setExpandedItems((prev) =>
      prev.includes(itemName)
        ? prev.filter((item) => item !== itemName)
        : [...prev, itemName],
    );
  };
  const isActive = (href?: string) => {
    if (!href) return false;
    if (pathname === href) return true;
    if (
      href === "/admin/reservations" &&
      pathname.startsWith("/admin/reservations")
    )
      return true;
    // La pantalla de check-in de un evento cuelga de «Check-in de eventos», no de «Eventos».
    if (
      href === "/admin/events/checkin" &&
      /^\/admin\/events\/[^/]+\/checkin$/.test(pathname)
    )
      return true;
    return false;
  };

  const hasActiveChild = (children: NavigationItem[]) => {
    return children.some((child) => isActive(child.href));
  };

  const recursiveRender = (item: NavigationItem) => {
    if (item.children) {
      const Icon = item.icon;
      const isExpanded = expandedItems.includes(item.name);
      const hasActive = hasActiveChild(item.children);

      return (
        <div key={item.name}>
          <button
            onClick={() => toggleExpanded(item.name)}
            className={`group flex w-full items-center rounded-md px-2 py-2 text-sm font-medium ${
              hasActive && !item.children
                ? "bg-la-nube-primary text-white"
                : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white"
            }`}
          >
            <Icon className="mr-3 h-5 w-5" />
            {item.name}
            <ChevronDown
              className={`ml-auto h-4 w-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
            />
          </button>
          {isExpanded && (
            <div className="ml-6 space-y-1">
              {item.children.map((child) => {
                return recursiveRender(child);
              })}
            </div>
          )}
        </div>
      );
    } else {
      const Icon = item.icon;
      if (item.href) {
        return (
          <Link
            key={item.name}
            href={item.href}
            className={`group flex items-center rounded-md px-2 py-2 text-sm font-medium ${
              isActive(item.href)
                ? "bg-(--sidebar-selected) text-white"
                : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white"
            }`}
            onClick={() => setSidebarOpen(false)}
          >
            <Icon className="mr-3 h-5 w-5" />
            {item.name}
          </Link>
        );
      } else {
        return (
          <div key={item.name}>
            <Icon className="mr-3 h-5 w-5" />
            {item.name}
          </div>
        );
      }
    }
  };

  /**
   * Los ítems con el título de su sección delante cada vez que la sección cambia (milestone
   * 30, 2026-11-17: el menú del panel se agrupó en secciones). Los títulos salen de los ítems
   * ya filtrados por permiso, así que una sección sin ítems visibles no aparece.
   */
  const renderNav = (items: NavigationItem[]) =>
    items.map((item, i) => {
      const startsSection =
        item.section && item.section !== items[i - 1]?.section;
      return (
        <Fragment key={item.name}>
          {startsSection && (
            <p className="px-2 pt-4 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {item.section}
            </p>
          )}
          {recursiveRender(item)}
        </Fragment>
      );
    });

  const navItems = useMemo(() => {
    if (userType !== "admin") {
      const spaceItems: NavigationItem[] = spaceNav.map((s) => ({
        name: s.name,
        href: s.href,
        icon: getSpaceIcon(s.iconName ?? ""),
      }));
      // Panel de control · reservable spaces (from DB) · Mis eventos.
      const [panel, ...tail] = navigation.user;
      return [panel, ...spaceItems, ...tail];
    }
    const visibleAdminItems = navigation.admin.filter((item) =>
      hasPermission(user, item.permission ?? "admin:access"),
    );
    const visibleConfigChildren = (configNavigation.children ?? []).filter(
      (child) => hasPermission(user, child.permission ?? "admin:access"),
    );
    return visibleConfigChildren.length
      ? [
          ...visibleAdminItems,
          { ...configNavigation, children: visibleConfigChildren },
        ]
      : visibleAdminItems;
    // `permissions` is the resolved list the layout passed down; re-filter when it changes.
  }, [userType, user, spaceNav]);

  if (!user) {
    return <ManagementLayoutSkeleton />;
  }

  return (
    <div>
      <div className={`min-h-screen bg-slate-100 dark:bg-slate-800`}>
        {/*
         * Menú móvil (milestone 14, hallazgos 5 / C / H). Antes era un `div` fijo hecho a
         * mano en `z-50`, y el header sticky (`z-100`) le pintaba encima: el logo y el botón
         * de cerrar quedaban tapados. Ahora es un `Sheet` (Radix Dialog), que además trae
         * gratis el focus trap, el cierre con Esc y el bloqueo del scroll del body.
         *   - `z-[120]` en contenido + overlay: por encima del header (`z-100`) y del
         *     popover de notificaciones (`z-[110]`). Hoy es el default de `Sheet`.
         *   - Fondo sólido `bg-background` en vez del `glass-sidebar` translúcido: sobre el
         *     overlay gris, el vidrio dejaba los ítems inactivos gris sobre gris.
         *   - El `<nav>` scrollea en vertical (`overflow-y-auto`) para que, con
         *     "Configuración" expandido en un teléfono bajo, los últimos ítems sigan siendo
         *     alcanzables, y recorta en horizontal (`overflow-x-hidden`) para eliminar la
         *     barra de scroll horizontal que asomaba al pie del panel.
         */}
        <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
          <SheetContent
            side="left"
            showCloseButton={false}
            overlayClassName="lg:hidden"
            className="w-72 max-w-[85vw] gap-0 p-0 lg:hidden print:hidden"
          >
            <SheetTitle className="sr-only">Menú de navegación</SheetTitle>
            <SheetDescription className="sr-only">
              Secciones disponibles para tu cuenta.
            </SheetDescription>
            <div className="flex h-16 shrink-0 items-center justify-between border-b px-4">
              <Link
                href="/"
                aria-label="Ir al inicio de La Nube"
                onClick={() => setSidebarOpen(false)}
              >
                <Logo />
              </Link>
              <SheetClose asChild>
                <Button variant="ghost" size="sm" aria-label="Cerrar menú">
                  <X className="h-5 w-5" />
                </Button>
              </SheetClose>
            </div>
            <nav className="min-h-0 flex-1 space-y-1 overflow-x-hidden overflow-y-auto px-2 py-4">
              {renderNav(navItems)}
            </nav>
          </SheetContent>
        </Sheet>

        {/* Desktop sidebar */}
        <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col print:hidden">
          <div className="flex min-h-0 flex-1 flex-col glass-sidebar dark:glass-sidebar-dark shadow">
            <div className="flex h-16 items-center px-4">
              <div className="flex items-center space-x-2">
                <Link href="/" aria-label="Ir al inicio de La Nube">
                  <Logo />
                </Link>
              </div>
            </div>
            {/* Con los títulos de sección el menú es más alto: en una ventana baja scrollea en
                vez de cortar los últimos ítems. */}
            <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 py-4">
              {renderNav(navItems)}
            </nav>
          </div>
        </div>

        {/* Main content */}
        <div className="lg:pl-64 print:pl-0">
          {/* Header */}
          <div className="sticky top-0 z-100 flex h-16 shrink-0 items-center gap-x-4 glass-header dark:glass-header-dark px-4 sm:gap-x-6 sm:px-6 lg:px-8 print:hidden">
            <Button
              variant="ghost"
              size="sm"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir menu"
            >
              <Menu className="h-5 w-5" />
            </Button>

            <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
              <div className="flex flex-1" />
              <div className="flex items-center gap-x-4 lg:gap-x-6">
                {isAdminRole(user) && (
                  <nav
                    aria-label="Cambiar de vista"
                    className="flex items-center gap-0.5 rounded-full border border-gray-200 dark:border-gray-700 bg-white/60 dark:bg-slate-900/60 p-0.5 text-sm font-medium"
                  >
                    <Link
                      href="/user/dashboard"
                      aria-current={userType === "user" ? "page" : undefined}
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors ${
                        userType === "user"
                          ? "bg-la-nube-primary text-white shadow-sm"
                          : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                      }`}
                    >
                      <User className="h-4 w-4" />
                      <span className="hidden sm:inline">Usuario</span>
                    </Link>
                    <Link
                      href="/admin/dashboard"
                      aria-current={userType === "admin" ? "page" : undefined}
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors ${
                        userType === "admin"
                          ? "bg-la-nube-primary text-white shadow-sm"
                          : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                      }`}
                    >
                      <Shield className="h-4 w-4" />
                      <span className="hidden sm:inline">Administración</span>
                    </Link>
                  </nav>
                )}
                {/* Notifications */}
                <NotificationBell />

                {/* Theme toggle */}
                <div className="flex items-center gap-x-2">
                  <ThemeToggle />
                </div>

                {/* User menu */}
                <UserProfile />
              </div>
            </div>
          </div>

          {/* Page content */}
          <main id="main-content" className="py-6">
            <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:px-6 lg:px-8">
              <MaintenanceBanner placement="management" />
              <ManagementBreadcrumbs userType={userType} spaceNav={spaceNav} />
              {children}
            </div>
          </main>
        </div>
      </div>
      <Toaster />
    </div>
  );
}

export function ManagementLayoutSkeleton() {
  return (
    <div>
      <div className={`min-h-screen bg-slate-100 dark:bg-slate-800`}>
        {/* Desktop sidebar skeleton */}
        <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col">
          <div className="flex min-h-0 flex-1 flex-col glass-sidebar dark:glass-sidebar-dark shadow">
            <div className="flex h-16 items-center px-4">
              <div className="h-8 w-8 rounded bg-gray-300 dark:bg-gray-600 animate-pulse" />
            </div>
            <nav className="flex-1 space-y-1 px-2 py-4">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="h-10 rounded-md bg-gray-300 dark:bg-gray-600 animate-pulse"
                  style={{ animationDelay: `${i * 100}ms` }}
                />
              ))}
            </nav>
          </div>
        </div>

        {/* Main content skeleton */}
        <div className="lg:pl-64">
          {/* Header skeleton */}
          <div className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 glass-header dark:glass-header-dark px-4 sm:gap-x-6 sm:px-6 lg:px-8">
            <div className="h-8 w-8 rounded bg-gray-300 dark:bg-gray-600 animate-pulse lg:hidden" />
            <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
              <div className="flex flex-1" />
              <div className="flex items-center gap-x-4 lg:gap-x-6">
                <div className="h-6 w-6 rounded-full bg-gray-300 dark:bg-gray-600 animate-pulse" />
                <div className="h-8 w-8 rounded-full bg-gray-300 dark:bg-gray-600 animate-pulse" />
              </div>
            </div>
          </div>

          {/* Page content skeleton */}
          <main id="main-content" className="py-6">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="space-y-6">
                {/* Title skeleton */}
                <div className="h-8 w-64 rounded bg-gray-300 dark:bg-gray-600 animate-pulse" />

                {/* Content cards skeleton */}
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {[...Array(6)].map((_, i) => (
                    <div
                      key={i}
                      className="h-32 rounded-lg bg-gray-300 dark:bg-gray-600 animate-pulse"
                      style={{ animationDelay: `${i * 100}ms` }}
                    />
                  ))}
                </div>

                {/* Table/List skeleton */}
                <div className="space-y-3">
                  <div className="h-12 w-full rounded bg-gray-300 dark:bg-gray-600 animate-pulse" />
                  {[...Array(5)].map((_, i) => (
                    <div
                      key={i}
                      className="h-16 w-full rounded bg-gray-300 dark:bg-gray-600 animate-pulse"
                      style={{ animationDelay: `${(i + 6) * 100}ms` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
