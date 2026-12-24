# Resolver las reservas

_Tarea diaria de gestión: consultar las solicitudes, resolver las superposiciones y aprobar o rechazar. Versión abreviada; la explicación completa se encuentra en la guía._

Para una visión general (qué es una solicitud, qué visualiza cada persona y quién controla qué), se recomienda leer previamente [Cómo funcionan las reservas](/docs/guias/como-funcionan-las-reservas). La presente página describe el procedimiento operativo.

## Ubicación de las solicitudes

![El panel con los pendientes](/manual/img/gestion-panel-pendientes.png)

1. El contador **Reservas Pendientes** del panel indica cuántas solicitudes aguardan resolución.
2. El botón **Pendientes** conduce a ellas.

El panel contiene una sección por espacio, con la semana en curso y la siguiente. Cada día se presenta como una tarjeta que indica la cantidad de reservas, cuántas están pendientes y si existen **superposiciones**.

![Línea de tiempo del día](/manual/img/gestion-linea-de-tiempo.png)

1. **Se pisan**: dos o más solicitudes pretenden el mismo horario. Señala que debe adoptarse una decisión.
2. y 3. Los bloques con borde punteado son solicitudes **pendientes**; los bloques llenos, solicitudes ya aprobadas.

Para visualizarlas en forma de lista, la opción **Reservas** del menú muestra todas, con filtros por fecha, espacio y estado.

![La lista de reservas](/manual/img/gestion-lista-reservas.png)

## Revisar una solicitud

Al seleccionar el bloque se abre una ventana contigua a la solicitud, con los siguientes datos: quién la realizó y su contacto, el horario, la cantidad de personas, el título, la descripción y la fecha de la solicitud. Allí mismo se encuentran las opciones **Aprobar** y **Rechazar**.

![Detalle de un pedido](/manual/img/gestion-detalle-pedido.png)

## Aprobar

- Si la solicitud **no** se superpone con otra, se aprueba de forma directa.
- Si su aprobación **implicara el rechazo automático de otras** solicitudes, el sistema muestra previamente cada una de las afectadas y el motivo. Solo entonces se solicita confirmación.

![Aviso de conflicto](/manual/img/gestion-conflicto-aprobar.png)

Un espacio **exclusivo** admite una única reserva aprobada a la vez. Un espacio **compartido** admite reservas hasta alcanzar su capacidad.

## Rechazar

El rechazo **exige consignar un motivo**, que es comunicado a la persona solicitante.

![Rechazar con motivo](/manual/img/gestion-rechazar-motivo.png)

> **Advertencia:** cuando una solicitud se rechaza _únicamente_ porque se aprobó otra que se superponía, la persona recibe el aviso de rechazo **sin un motivo escrito**. Si fuera necesario brindarle una explicación, deberá comunicarse con ella por separado.

## Consideraciones

- Solo pueden resolverse solicitudes **pendientes**. Una vez aprobada o rechazada, la decisión no puede revertirse desde el panel.
- Las reservas de **eventos** no se gestionan desde esta pantalla: se generan aprobadas junto con el evento y se modifican desde el propio evento.
- El sistema no notifica el ingreso de solicitudes nuevas: se visualizan en el panel. Se recomienda consultarlo diariamente.
- Una solicitud pendiente **no vence ni se aprueba automáticamente**.
- Todo queda registrado en la auditoría: quién resolvió cada solicitud y cuándo, incluidos los rechazos automáticos.
