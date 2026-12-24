# Conectar un asistente de IA

_Utilización de Claude, ChatGPT u otro asistente para consultar La Nube y solicitar reservas mediante una conversación._

Un **asistente de IA** conectado a su cuenta puede, a su pedido, consultar La Nube y gestionar sus reservas **sin necesidad de ingresar al panel**. Por ejemplo: «¿Hay lugar en la sala de reuniones el jueves por la tarde?» o «Solicite ese horario».

La conexión utiliza el estándar **MCP**. La autorización del acceso se otorga desde La Nube y **puede revocarse en cualquier momento**.

## Alcance de un asistente

- Consultar la información **pública** de La Nube: contacto, políticas, «Quiénes somos», espacios, eventos y noticias.
- Consultar **sus** reservas y la disponibilidad, **solicitar** reservas y **cancelar** las propias.
- Si su rol es de gestión: además, consultar (**solo lectura**) lo que su rol permite ver y **redactar borradores de noticias**.

Existen acciones que un asistente **nunca** puede realizar, aun cuando se le requieran: publicar noticias, aprobar o rechazar reservas, o modificar la configuración, los roles o la auditoría.

> **Una reserva solicitada por un asistente es una solicitud pendiente de aprobación o rechazo.** No queda reservada hasta que el equipo de gestión la apruebe, del mismo modo que una solicitud realizada desde la web, y el equipo puede identificar que fue realizada «vía asistente». Se recomienda requerir siempre al asistente que confirme espacio, día y horario antes de enviarla.

## Cómo conectarlo

Ingrese a **Configuración → Seguridad → Asistentes de IA** y seleccione **Conectar un asistente**. Allí se muestra la **URL del conector**: cópiela y siga los pasos correspondientes a su asistente.

:::tabs

::tab Claude

1. Abra **claude.ai** e ingrese a **Configuración → Conectores**.
2. Seleccione **Agregar conector personalizado**.
3. Pegue la **URL del conector** de La Nube y confirme.
4. Claude lo dirigirá a La Nube: **ingrese a su cuenta** y **autorice el acceso**.
5. Regrese a Claude: el conector figurará como activo. Para verificarlo, consulte «¿Qué espacios tiene La Nube?».

::tab ChatGPT

1. En ChatGPT, ingrese a **Configuración → Conectores** y active el **modo desarrollador**.
2. Cree un conector nuevo y pegue la **URL del conector** de La Nube.
3. Seleccione la autenticación **OAuth**.
4. ChatGPT lo dirigirá a La Nube: **ingrese a su cuenta** y **autorice el acceso**.
5. Active el conector en la conversación en la que desee utilizarlo.

:::

> Si utiliza otro asistente, puede conectarlo siempre que admita conectores **MCP remotos con OAuth**: se agrega con la misma URL. A medida que se incorporen instrucciones para otros asistentes, se presentarán como una pestaña adicional en este recuadro.

## Consulta y desconexión

En la misma sección se listan los asistentes conectados. La opción **Desconectar** revoca el acceso de inmediato.

Debe tenerse en cuenta que:

- Si **su rol cambia**, es necesario desconectar y volver a conectar el asistente para que adopte los nuevos permisos.
- El cambio de contraseña o el uso de un código de recuperación **desconecta todos** los asistentes.
- Existen límites de uso por conexión (60 consultas por minuto y 20 acciones que modifican información por hora), establecidos para prevenir usos abusivos.
