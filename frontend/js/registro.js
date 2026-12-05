/**
 * Controlador de la vista registro.html.
 *
 * Envía los datos del formulario a auth_sw.php con fetch() para crear la cuenta
 * de cliente, guarda el token (auth_key) en localStorage y lleva al cliente a su panel.
 *
 * Usa las funciones comunes de comun.js (ponerMensaje y ponerErrorConexion).
 *
 * @author Hilario Sánchez Pérez
 */

// Dirección del servicio web de autenticación (sube de frontend/html/ a backend/sw/)
const urlAuth = "../../backend/sw/auth_sw.php";

/**
 * Crea la cuenta de cliente con los datos del formulario.
 *
 * Se llama desde el botón "Crear cuenta" de registro.html con onClick="registro()".
 * Si va bien y llega un auth_key, lo guarda en localStorage y redirige a cliente.html.
 * Si falla (por ejemplo, email o DNI repetidos), muestra el mensaje del servidor en rojo.
 */
function registro() {
    // Prepara la petición con la acción y los datos que ha escrito el cliente en el formulario
    let request = {
        action: "registro",
        data: {
            nombre: document.getElementById("nombre").value,
            apellidos: document.getElementById("apellidos").value,
            dni: document.getElementById("dni").value,
            telefono: document.getElementById("telefono").value,
            direccion: document.getElementById("direccion").value,
            email: document.getElementById("email").value,
            password: document.getElementById("password").value,
        },
    };

    /* Envía la petición por POST sin recargar la página. JSON.stringify() convierte
       el objeto en texto, que es lo que viaja entre el navegador y el servidor */
    fetch(urlAuth, {
        method: "POST",
        body: JSON.stringify(request),
        headers: {
            "Content-Type": "application/json",
        },
    })
    // Convierte el texto que devuelve el servidor en un objeto de JavaScript
    .then((res) => res.json())
    .then((response) => {
        if (!response.success) {
            // Si no se ha podido crear la cuenta muestra el mensaje del servidor en rojo
            ponerMensaje("mensaje", response.msg, "error");
            return;
        }

        /* Si el servidor ha devuelto un token, lo guarda en localStorage (igual que en el login)
           y lleva al cliente a su panel. Si no, muestra el mensaje para que inicie sesión */
        if (response.data.auth_key) {
            localStorage.setItem("auth_key", response.data.auth_key);
            window.location.href = "cliente.html";
        } else {
            ponerMensaje("mensaje", response.msg, "exito");
        }
    })
    // Si la petición falla (por ejemplo, el servidor no responde) muestra un error
    .catch((error) => {
        ponerErrorConexion("mensaje", error);
    });
}
