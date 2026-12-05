/**
 * Funciones comunes de las vistas (login.html, registro.html, cliente.html, oficina.html
 * y mecanico.html).
 *
 * Contiene el código que se repetía en todas las funciones de los paneles: poner un mensaje
 * en verde o en rojo y crear las celdas de las tablas y las opciones de los desplegables.
 *
 * @author Hilario Sánchez Pérez
 */

/**
 * Pone un texto en un párrafo de mensajes con la clase "exito" (verde) o "error" (rojo).
 *
 * @param {string} idMensaje Id del párrafo donde se pone el mensaje
 * @param {string} texto     Mensaje que se muestra
 * @param {string} clase     "exito", "error" o "" para dejarlo sin color
 */
function ponerMensaje(idMensaje, texto, clase) {
    const mensaje = document.getElementById(idMensaje);
    mensaje.textContent = texto;
    mensaje.className = clase;
}

/**
 * Pone en rojo el aviso de que no se ha podido conectar con el servidor.
 *
 * Se llama desde el .catch() de cada petición. También escribe el error en la consola
 * del navegador para poder ver qué ha fallado.
 *
 * @param {string} idMensaje Id del párrafo donde se pone el mensaje
 * @param {Error}  error     Error que ha devuelto fetch()
 */
function ponerErrorConexion(idMensaje, error) {
    console.error("Error:", error);
    ponerMensaje(idMensaje, "No se ha podido conectar con el servidor", "error");
}

/**
 * Añade a una fila de una tabla una celda por cada valor, en el mismo orden.
 *
 * @param {HTMLElement} fila    Fila (tr) a la que se añaden las celdas
 * @param {Array}       valores Textos de las celdas, en el orden de la cabecera
 */
function anadirCeldas(fila, valores) {
    for (let i = 0; i < valores.length; i++) {
        const celda = document.createElement("td");
        celda.textContent = valores[i];
        fila.appendChild(celda);
    }
}

/**
 * Añade una opción a un desplegable.
 *
 * @param {HTMLElement} select Desplegable al que se añade la opción
 * @param {string}      valor  Valor que se envía al elegirla (por ejemplo, un id)
 * @param {string}      texto  Texto que se ve en el desplegable
 */
function anadirOpcion(select, valor, texto) {
    const opcion = document.createElement("option");
    opcion.value = valor;
    opcion.textContent = texto;
    select.appendChild(opcion);
}
