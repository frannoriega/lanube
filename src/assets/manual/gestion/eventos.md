# Eventos: crear e inscribir

_Organización de un evento, aprobación de las inscripciones y registro de la asistencia._

Un **evento** es una actividad que se repite semanalmente (por ejemplo, «los miércoles de 18 a 20, durante seis semanas»). Al crearlo, el espacio queda **bloqueado** para reservas en esos días. Cuenta con una página pública propia y, de resultar necesario, con un formulario de inscripción.

## La lista de eventos

![Lista de eventos](/docs/gestion/img/gestion-eventos-lista.png)

1. **Nuevo evento**.
2. Para cada evento: **Inscriptos** (personas anotadas), **Copiar link** (enlace del formulario), **Sesiones** y **Editar**. Si el check-in está activado, se muestra además **Check-in**.

Pueden aplicarse filtros por estado, espacio y fechas, y seleccionarse varios eventos para **destacarlos** o **cancelarlos** en una sola operación. Los **destacados** encabezan la portada del sitio y se ordenan mediante _Reordenar destacados_.

## Crear un evento

![Nuevo evento](/docs/gestion/img/gestion-evento-nuevo.png)

El formulario se compone de cuatro bloques:

- **Información**: nombre, un _resumen_ breve (se muestra en las tarjetas de la portada), la _descripción_ (mínimo 100 caracteres; admite negrita, listas y enlaces) y la **imagen**, que es obligatoria. La imagen recomendada es de 1920 × 1080; si se carga una vertical (como un flyer de Instagram), se muestra completa, sobre un fondo difuminado.
- **Agenda**: tipo de evento, espacio, fechas, días de la semana y horario (en tramos de 15 minutos). Debajo se visualizan las **sesiones** resultantes. El rango no puede superar un año.
- **Inscripción**: el **formulario** (opcional: se elige una plantilla y se copia al evento), el **cupo**, si **requiere aprobación** y si cuenta con **check-in** en la puerta.
- **Publicación**: estado y visibilidad.

**Estados.** _Borrador_ (no es visible para nadie), _Publicado_ (visible, con enlace de inscripción) y _Pausado_ (se retira de la vista sin eliminarlo). «Finalizado» no se selecciona: se asigna automáticamente cuando transcurrió la última sesión. Un evento **privado** no figura en ningún listado público: solo accede quien posee el enlace (o quien fue invitado).

## Sesiones: cancelar o reprogramar una clase

En **Sesiones** (dentro del formulario del evento) puede **cancelarse** o **reprogramarse** una clase puntual. Para cada sesión debe consignarse un **motivo**. Los cambios **no se aplican hasta que se guarda** el evento; al guardar, cada persona inscripta recibe **un único correo** con todos los cambios y sus motivos.

## Inscripciones y aprobación

![Participantes](/docs/gestion/img/gestion-participantes.png)

La lista de **Inscriptos** muestra los datos que solicita el formulario. Si el evento **requiere aprobación**, las inscripciones ingresan como **Pendiente** (el encabezado (1) indica cuántas aguardan resolución) y deben resolverse: se seleccionan una o varias, se elige **Aprobar** o **Rechazar** (con un motivo opcional) y se confirma escribiendo la palabra que solicita el sistema. Cada persona recibe un correo.

- **El cupo se computa por inscripciones**, pendientes o aprobadas. Un equipo de cinco personas ocupa _un_ lugar.
- Una persona rechazada **no puede volver a inscribirse** por sus propios medios; solo el equipo puede volver a aprobarla, si existe disponibilidad.
- **Descargar CSV** descarga la lista.

## Invitados

En un evento privado puede cargarse una lista de **invitados** (desde la pantalla de invitados del evento). Si existe al menos uno, solo pueden inscribirse esos correos. Mediante **Mandar invitaciones**, el sistema les envía el enlace del formulario.

## Check-in y reportes

Si se activó _Check-in_, desde la lista se accede a la pantalla de la puerta, explicada en [Check-in en la puerta](/docs/gestion/checkin). El informe de cada evento (asistencia por sesión, curva de inscripciones) se encuentra en [Reportes](/docs/gestion/reportes).
