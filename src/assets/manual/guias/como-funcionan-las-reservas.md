# Cómo funcionan las reservas en La Nube

_Guía sobre el sistema de reservas · Diciembre de 2026_

<!--
Notas para quien edite este documento (no se ven en la página ni en el PDF):
- Las capturas salen de `node scripts/manual/shots.mjs` y los diagramas de `node scripts/manual/diagrams.mjs`.
  Las personas y los datos son de demostración (scripts/manual/demo-data.mjs): ninguna es real.
- El cuadro «Antes» describe los problemas típicos de coordinar por correo, mensajes o un calendario
  compartido. Ajustarlo a lo que realmente ocurría en La Nube si difiere.
- Cada afirmación de este texto se verificó contra el código y la pantalla (diciembre de 2026). Si cambia
  una regla de reservas, actualizar también la sección que la menciona.
- Registro: formal e institucional (tratamiento de «usted» o forma impersonal), sin voseo.
-->

## 1. Principio general

> **En La Nube nadie reserva por cuenta propia: las personas _solicitan_ una reserva y el equipo de gestión _decide_.**
> Un horario solo queda reservado cuando una persona de gestión lo aprueba.

Esto significa que **el control corresponde a la gestión**. El sistema no confirma nada por sí mismo:

- Cuando una persona solicita un horario, la solicitud queda **pendiente**. El horario **aún no está reservado**.
- Una persona de gestión la revisa y **la aprueba o la rechaza**. En caso de rechazo, debe **consignar el motivo**.
- Recién entonces se notifica a la persona solicitante. Si la solicitud fue aprobada, el horario queda asignado.

El sistema contribuye a que esa decisión sea más ágil y ordenada, pero no la reemplaza.

## 2. Problema que resuelve

Anteriormente, solicitar un espacio por correo, por mensaje o en un calendario compartido obligaba a
consultar, esperar, volver a consultar y confiar en que nadie hubiera solicitado lo mismo. Con el sistema,
todo el trámite se realiza en un único lugar:

![Comparación entre solicitar reservas por correo o mensajes y solicitarlas en el sistema](/manual/diagrams/antes-ahora.svg)

En concreto, el sistema resuelve cuatro cuestiones:

1. **La persona no necesita consultar si hay disponibilidad.** Visualiza en el calendario qué horarios
   están ocupados y cuáles están libres, sin necesidad de escribirle a nadie.
2. **La gestión no necesita buscar las solicitudes.** Llegan ordenadas a un único panel, con la
   identificación de quien las solicita, la fecha y la finalidad.
3. **La gestión detecta las superposiciones antes de decidir.** Si dos personas solicitan el mismo
   horario, el panel lo señala.
4. **Todo queda registrado.** Cada aprobación y cada rechazo conserva quién lo realizó y cuándo.

## 3. Recorrido de una solicitud

![Los cuatro pasos de una solicitud: la persona solicita, queda pendiente, la gestión decide y se envía el aviso](/manual/diagrams/recorrido-solicitud.svg)

Una solicitud puede concluir de tres maneras. Solo la **aprobada** constituye una reserva:

![Estados de una reserva: pendiente, aprobada, rechazada y cancelada](/manual/diagrams/estados.svg)

## 4. Perspectiva de la persona solicitante

### 4.1. Consulta de los horarios disponibles

Cada espacio reservable dispone de un calendario semanal.

![Calendario de la sala de reuniones con un horario ocupado y el botón Reservar](/manual/img/reservas-calendario-libre-ocupado.png)

1. **Rayado gris: horario ocupado.** Corresponde a una reserva aprobada y no puede solicitarse. No se
   indica a quién pertenece: las demás personas no visualizan los datos ajenos.
2. **Botón «Reservar»:** abre el formulario para solicitar un horario de ese día.
3. **Referencias de colores.** Verde, reserva propia aprobada; naranja, solicitud propia pendiente; gris,
   ocupado. El rayado violeta aparece cuando la persona ya posee otra reserva propia, en otro espacio, en
   ese mismo horario.

> **Aspecto importante:** el calendario solo marca como ocupado lo que **ya fue aprobado**. Las solicitudes
> pendientes de otras personas no se visualizan. Por ese motivo, dos personas pueden solicitar el mismo
> horario, y por ese motivo **decide la gestión** (ver el punto 5.4).

### 4.2. Presentación de la solicitud

Al seleccionar «Reservar» (o arrastrando sobre el calendario) se abre un formulario breve:

![Formulario para solicitar una reserva, con título, horario y descripción](/manual/img/reservas-formulario.png)

1. **El título** es el único dato obligatorio. Es lo que leerá la gestión y lo que se muestra en el calendario.
2. **El horario** de inicio y de fin, en tramos de 15 minutos.
3. **El botón de envío.** Al enviarlo, la solicitud queda en estado **Pendiente**.

La descripción es opcional, pero facilita que quien decide comprenda la finalidad de la solicitud.

**El sistema rechaza automáticamente lo que no corresponde**, antes de que llegue a la gestión:

- Fuera del horario: las reservas se admiten **de lunes a viernes, de 8 a 19**.
- Horarios pasados o con **más de dos semanas** de anticipación.
- En un **día cerrado** (feriados, vacaciones, cierres por mantenimiento). El calendario informa el motivo.
- Las personas **suspendidas** no pueden solicitar reservas.

De este modo, a la gestión solo llegan solicitudes que cumplen las reglas básicas. Lo que resta decidir es
aquello que solo una persona puede resolver: si corresponde o no asignar ese horario a esa solicitud.

### 4.3. Consulta del estado

En su panel, la persona visualiza todas sus reservas con su estado:

![Lista de reservas de una persona, con estados Aprobada y Pendiente](/manual/img/reservas-mis-reservas.png)

1. **Aprobada** (verde): confirmada. El horario queda asignado.
2. **Pendiente** (amarillo): enviada, a la espera de la decisión de la gestión.

En el calendario del espacio también se distinguen: la aprobada en verde y la pendiente en naranja.

![Calendario con una reserva aprobada en verde y una solicitud pendiente en naranja](/manual/img/reservas-calendario-propio.png)

1. Reserva **aprobada**.
2. Solicitud **pendiente**.

### 4.4. Notificación de la decisión

Cuando la gestión resuelve, la persona recibe **dos avisos**: uno dentro del sistema (la campanita) y otro por correo electrónico.

![Campanita de notificaciones con una reserva aprobada y una rechazada con su motivo](/manual/img/reservas-campana-aviso.png)

1. La campanita muestra un punto rojo cuando existen avisos nuevos.
2. Cuando la gestión rechaza una solicitud, **siempre explica el motivo**, para que la persona pueda
   actuar en consecuencia (por ejemplo, solicitar otro día).

El correo electrónico comunica lo mismo:

![Correo de reserva aprobada](/manual/img/correo-reserva-aprobada.png)

![Correo de reserva rechazada, con el motivo](/manual/img/correo-reserva-rechazada.png)

### 4.5. Cancelación

Si ya no la necesita, la persona puede **cancelar su propia reserva** (pendiente o aprobada). El sistema
solicita una confirmación en el mismo lugar, a fin de evitar errores:

![Confirmación para cancelar una reserva](/manual/img/reservas-cancelar.png)

1. La pregunta de confirmación.
2. «Sí, cancelar» efectúa la cancelación. «Volver» deja todo como estaba.

## 5. Perspectiva de la gestión

Las personas de gestión ingresan al panel de administración, donde se dispone de todo lo necesario para decidir.

### 5.1. El panel: solicitudes en espera

![Panel de administración con el contador de reservas pendientes](/manual/img/gestion-panel-pendientes.png)

1. **Reservas pendientes:** total de solicitudes que aguardan una decisión.
2. **El botón «Pendientes»** filtra el panel para mostrar únicamente lo que resta decidir.

> **Responsabilidad de la gestión:** actualmente el sistema **no envía un correo cada vez que ingresa una
> solicitud nueva**: las solicitudes se visualizan al abrir el panel. Se recomienda acordar quién lo revisa y
> con qué periodicidad (por ejemplo, una vez por mañana). Una solicitud **no vence ni se aprueba por sí sola**:
> permanece pendiente hasta que alguien decida.

### 5.2. Cada espacio, hora por hora

Debajo, el panel muestra cada espacio y cada día como una **línea de tiempo**: quién solicitó qué y en qué horario.

![Línea de tiempo de la sala de reuniones con dos solicitudes que se superponen](/manual/img/gestion-linea-de-tiempo.png)

1. **«Se pisan»:** el sistema informa cuando dos solicitudes pretenden el mismo horario en un espacio que
   admite una sola reserva a la vez.
2. Una de las dos solicitudes en conflicto (borde punteado: pendiente).
3. La otra. En rojo se marca la franja en la que se superponen.

Las solicitudes aprobadas se muestran en azul, con borde sólido. Las pendientes, con borde punteado.

### 5.3. Resolución de una solicitud

Al seleccionar una solicitud se abre su detalle, con la información necesaria para decidir:

![Detalle de una solicitud pendiente con botones Aprobar y Rechazar](/manual/img/gestion-detalle-pedido.png)

1. **Quién la solicita** y cómo contactarlo.
2. **Aviso de superposición:** si se superpone con otra solicitud, lo indica e identifica cuál es.
3. **Aprobar:** el horario queda reservado para esa persona.
4. **Rechazar:** requiere consignar el motivo (ver más abajo).

### 5.4. Solicitudes superpuestas

Es el caso que mayor atención requiere, y el sistema lo resuelve **sin que nada se decida automáticamente**:

![Dos solicitudes que se superponen: la gestión elige cuál aprobar y la otra se rechaza con aviso](/manual/diagrams/dos-piden-lo-mismo.svg)

Antes de aprobar una solicitud que se superpone con otras, **el sistema solicita confirmación y muestra
exactamente qué ocurrirá**:

![Aviso: aprobar esta reserva rechaza otra, con todos los datos de la que se rechaza](/manual/img/gestion-conflicto-aprobar.png)

1. Informa que la otra solicitud será rechazada y que se notificará a quien la presentó. Muestra sus
   datos: quién es, qué solicitó y por qué se superpone.
2. **«Aprobar y rechazar 1»** confirma ambas acciones en conjunto.
3. **«Cancelar»** no modifica nada: permite reflexionar con tranquilidad.

Si una solicitud no se superpone con ninguna otra, se aprueba directamente, sin pantalla de confirmación.

> **Debe tenerse en cuenta:** a la persona cuya solicitud se rechaza automáticamente se le envía el aviso
> de rechazo, pero este **no incluye un motivo escrito** (el motivo es obligatorio únicamente cuando la
> gestión rechaza manualmente). Se aconseja comunicárselo por otro medio, o rechazar manualmente esa
> solicitud, con su explicación, antes de aprobar la otra.

### 5.5. Rechazo, siempre con motivo

Para rechazar, el sistema **exige consignar el motivo**. Es el texto que la persona recibe en su aviso y en el correo electrónico.

![Rechazo de una solicitud: campo para el motivo y botón para confirmar](/manual/img/gestion-rechazar-motivo.png)

1. **Motivo del rechazo:** obligatorio. Una explicación breve y cordial evita consultas posteriores.
2. **Confirmar rechazo:** envía el aviso a la persona.

### 5.6. Lista de reservas

Para consultar los próximos días ordenados por fecha, se dispone de la sección **Reservas**:

![Lista de reservas de los próximos días con resumen de pendientes, aprobadas y conflictos](/manual/img/gestion-lista-reservas.png)

Al abrir un día se visualiza cuántas solicitudes están pendientes, cuántas aprobadas, si existen espacios
con conflicto y qué porcentaje de ocupación presenta el día.

> **Una decisión no se revierte desde el panel.** Una vez aprobada o rechazada, la solicitud no vuelve a
> decidirse. Si fuera necesario liberar un horario aprobado, lo cancela la persona que lo solicitó (la
> gestión puede requerírselo). Por ello es relevante la pantalla de confirmación previa a aprobar una
> superposición.

## 6. Responsabilidades y controles

El control no depende de un único punto: existen tres capas.

![Tres capas de control: reglas automáticas, aprobación de la gestión y registro de decisiones](/manual/diagrams/capas-de-control.svg)

| Quién                                    | Qué puede hacer                                                                | Qué no puede hacer                                                                                                      |
| ---------------------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| **Persona que utiliza los espacios**     | Solicitar reservas, consultar el estado de las propias y cancelarlas.          | Confirmar su propia reserva, aprobar las de otras personas, ingresar al panel de gestión, visualizar datos de terceros. |
| **Gestión (rol Administrador)**          | Ver todas las solicitudes, aprobarlas o rechazarlas (con motivo), cerrar días. | Modificar las reglas del sistema ni los roles de las personas.                                                          |
| **Equipo técnico (Superadministración)** | Configurar espacios, roles y reglas; consultar el registro completo.           | —                                                                                                                       |

### Registro de decisiones

El sistema conserva **quién aprobó o rechazó cada reserva y en qué momento**, incluidas las que se rechazaron
automáticamente al aprobarse otra con la que se superponían:

![Registro de auditoría con las aprobaciones y rechazos, quién y cuándo](/manual/img/gestion-auditoria.png)

El registro es consultado por el equipo técnico. Si la dirección desea que otra persona pueda visualizarlo,
puede crearse un rol específico para ella.

### Solicitudes realizadas mediante un asistente de inteligencia artificial

Una persona puede solicitar una reserva por medio de un asistente (por ejemplo, Claude) conectado a su
cuenta. El procedimiento es **idéntico**: la solicitud queda pendiente, la gestión la visualiza identificada
como «Vía asistente» y decide de la misma manera. El asistente no puede aprobar nada.

## 7. Preguntas frecuentes

**¿Qué ocurre si nadie revisa las solicitudes?**
Permanecen pendientes. No se aprueban automáticamente ni vencen. Por ello se recomienda acordar quién revisa el panel y con qué periodicidad.

**¿Una reserva aprobada puede superponerse con otra?**
No. En los espacios de una sola reserva a la vez, el sistema no permite aprobar dos reservas en el mismo horario.
En los espacios compartidos se respeta la capacidad. Cada espacio se configura de una u otra forma.

**¿Se puede reservar en feriados o en horario nocturno?**
No. Solo de lunes a viernes, de 8 a 19, y nunca en un día cerrado.

**¿Qué ocurre si una persona se equivoca de horario?**
Cancela su reserva (o su solicitud) y presenta una nueva. Mientras la solicitud permanezca pendiente, no ocupa el horario de nadie.

**¿Es posible saber quién aprobó una reserva?**
Sí: el registro de decisiones conserva la persona, el día y la hora.

**¿Una persona puede ver las reservas de otras?**
No. Visualiza que un horario está ocupado, pero no a quién pertenece ni con qué finalidad.

## 8. Glosario

| Término                | Significado                                                             |
| ---------------------- | ----------------------------------------------------------------------- |
| **Solicitud**          | Pedido de un horario que aún aguarda una decisión.                      |
| **Pendiente**          | Estado de una solicitud que aún no fue resuelta. **No está reservada.** |
| **Aprobada**           | La gestión la confirmó: el horario queda asignado a la persona.         |
| **Rechazada**          | La gestión no la aceptó y explicó el motivo.                            |
| **Cancelada**          | La persona que la solicitó la dejó sin efecto.                          |
| **Gestión**            | El equipo con permiso para aprobar o rechazar reservas.                 |
| **Espacio exclusivo**  | Admite una sola reserva a la vez.                                       |
| **Espacio compartido** | Admite varias reservas a la vez, hasta su capacidad.                    |
| **Día cerrado**        | Día (feriado, vacaciones) en el que no se pueden realizar reservas.     |
