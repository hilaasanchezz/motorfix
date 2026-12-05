/**
 * Controlador de la vista login.html.
 *
 * Envía el email y la contraseña a auth_sw.php con fetch(), guarda el token
 * (auth_key) en localStorage y lleva al usuario a su panel según su rol.
 *
 * Usa las funciones comunes de comun.js (ponerMensaje y ponerErrorConexion).
 *
 * @author Hilario Sánchez Pérez
 */

// Dirección del servicio web de autenticación (sube de frontend/html/ a backend/sw/)
const urlAuth = "../../backend/sw/auth_sw.php";

/**
 * Inicia sesión con el email y la contraseña del formulario.
 *
 * Se llama desde el botón "Entrar" de login.html con onClick="login()".
 * Si va bien, guarda el auth_key en localStorage y redirige: el cliente va a
 * cliente.html, oficina va a oficina.html, el mecánico va a mecanico.html y el
 * administrador ve un aviso.
 * Si falla, muestra el mensaje del servidor en rojo.
 */
function login() {
    // Prepara la petición con la acción y el email y la contraseña del formulario
    let request = {
        action: "login",
        data: {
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
            // Si el login ha fallado muestra el mensaje del servidor en rojo
            ponerMensaje("mensaje", response.msg, "error");
            return;
        }

        /* Guarda el token en localStorage, la memoria del navegador que no se borra
           al cambiar de página. Las demás pantallas lo leerán con localStorage.getItem()
           para enviarlo al servidor en cada petición */
        localStorage.setItem("auth_key", response.data.auth_key);

        /* Lleva a cada usuario a su panel según su rol. De momento existen los paneles
           de cliente, de oficina y de mecánico; el de admin llegará más adelante */
        if (response.data.rol === "cliente") {
            window.location.href = "cliente.html";
        } else if (response.data.rol === "oficina") {
            window.location.href = "oficina.html";
        } else if (response.data.rol === "mecanico") {
            window.location.href = "mecanico.html";
        } else {
            ponerMensaje("mensaje", "Tu panel todavía no está disponible", "error");
        }
    })
    // Si la petición falla (por ejemplo, el servidor no responde) muestra un error
    .catch((error) => {
        ponerErrorConexion("mensaje", error);
    });
}
