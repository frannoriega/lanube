# Passkeys y códigos de recuperación

_Dos mecanismos para proteger el acceso: ingreso sin contraseña mediante el dispositivo y un medio alternativo de recuperación._

Ambas opciones se encuentran en **Configuración → Seguridad**.

![Seguridad](/manual/img/usuarios-configuracion-seguridad.png)

## Passkeys

Una **passkey** permite ingresar con la huella, el reconocimiento facial o el PIN del teléfono o de la computadora, **sin escribir la contraseña**. A diferencia de una contraseña, no puede adivinarse ni filtrarse.

1. En **Passkeys**, seleccione **Agregar passkey** (1).
2. El dispositivo solicitará confirmar mediante huella, reconocimiento facial o PIN.
3. Finalizado el proceso, la pantalla de ingreso mostrará la opción **Entrar con passkey**.

Consideraciones:

- Una passkey **funciona únicamente en el sitio en el que fue creada**: no es válida para otra dirección web.
- **Nunca es el único medio de ingreso**: la contraseña se mantiene siempre como respaldo.
- Pueden registrarse hasta **10** passkeys, a las que se les puede asignar un nombre para distinguirlas (por ejemplo, «Teléfono» o «Notebook de la oficina»). Pueden renombrarse y eliminarse.

## Códigos de recuperación

Constituyen el medio alternativo para el caso más desfavorable: el olvido de la contraseña **y** la pérdida de acceso al correo electrónico.

1. En **Códigos de recuperación**, seleccione **Generar códigos** (2). El sistema solicitará la **contraseña actual**.
2. Se mostrarán **10 códigos**. **Esta es la única oportunidad de verlos**: seleccione **Copiar** o **Descargar .txt** y consérvelos en un gestor de contraseñas o impresos, en un lugar alejado de la computadora.
3. Para utilizar uno, en la pantalla de ingreso seleccione **Olvidé mi contraseña** y luego **Usar un código de recuperación**; ingrese el código y establezca una nueva contraseña.

Cada código puede usarse **una sola vez** y, al utilizarlo, permite establecer una nueva contraseña. Si se generan códigos nuevamente, los anteriores quedan sin validez.

> El cambio de contraseña o la utilización de un código de recuperación **desconectan los asistentes de IA** que estuvieran vinculados (ver [Conectar un asistente de IA](/docs/cuenta/asistentes-de-ia)): será necesario volver a conectarlos.

## Cambio de la contraseña

La contraseña se cambia cerrando la sesión y utilizando la opción **Olvidé mi contraseña**, que envía un enlace al correo electrónico.
