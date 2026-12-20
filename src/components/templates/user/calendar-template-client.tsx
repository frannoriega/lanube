"use client";
import { WeekCalendar } from "@/components/organisms/calendar";
import { useAreaWriteBlock } from "@/components/providers/maintenance";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useMediaQuery } from "@/hooks/use-media-query";
import useUser from "@/hooks/use-user";
import { getSpaceIcon } from "@/lib/constants/spaces";
import { userReservationsPausedMessage } from "@/lib/maintenance/evaluate";
import { bookingHorizonDaysFor } from "@/lib/reservations/booking-horizon";
import { LayoutGrid } from "lucide-react";

export function CalendarTemplateClient({
  title,
  description,
  iconName,
  apiEndpoint,
}: {
  title: string;
  description: string;
  iconName?: string;
  apiEndpoint: string;
}) {
  const Icon = iconName ? getSpaceIcon(iconName) : LayoutGrid;
  // Provided server-side by the layout — available on first render.
  const user = useUser();
  // Puntero "grueso" = pantalla táctil como entrada principal (teléfonos, tablets).
  // Pausa de reservas de usuarios (milestone 47): solo la ve quien pertenece a la audiencia
  // (un admin o un superadmin no). El servidor la aplica igual; acá solo no se ofrece reservar.
  // El motivo completo ya lo muestra el aviso de arriba de la página (`MaintenanceBanner`): no se
  // repite acá.
  const pause = useAreaWriteBlock("user-reservations");
  const isTouch = useMediaQuery("(pointer: coarse)");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          {title}
        </h1>
        <p className="text-gray-600 dark:text-gray-300">{description}</p>
      </div>

      <Card className="glass-card dark:glass-card-dark">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Icon className="h-5 w-5" />
            Calendario de Reservas
          </CardTitle>
          {/* Indicación según el tipo de puntero (hallazgo G): en táctil no hay arrastre,
              se reserva tocando un horario libre. */}
          <CardDescription>
            {pause
              ? "Las reservas nuevas están en pausa; tus reservas siguen ahí."
              : isTouch
                ? "Tocá un horario libre para reservar"
                : "Hacé clic y arrastrá para reservar"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <WeekCalendar
            apiEndpoint={apiEndpoint}
            userId={user?.id}
            horizonDays={bookingHorizonDaysFor(user)}
            bookingPausedMessage={
              pause ? userReservationsPausedMessage(pause) : null
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
