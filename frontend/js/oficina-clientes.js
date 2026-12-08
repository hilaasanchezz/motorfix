/**
 * Controlador de la sección "Clientes" de oficina.html (panel de oficina).
 *
 * Gestiona el listado, el alta, la edición y el borrado de los clientes del taller.
 * Al cargar los clientes carga después los vehículos (oficina-vehiculos.js).
 *
 * Usa las funciones comunes de comun.js (ponerMensaje, ponerErrorConexion, anadirCeldas
 * y anadirOpcion).
 *
 * @author Hilario Sánchez Pérez
 */

// Dirección del servicio web de los clientes (sube de frontend/html/ a backend/sw/)
const urlCliente = "../../backend/sw/cliente_sw.php";

// Id del cliente que se está editando, o null si el formulario está en modo añadir
let clienteEditando = null;

// Clientes que se han cargado en la tabla
let clientes = [];

// Página de la tabla "Clientes" que se está viendo (cada página tiene 5 clientes)
let paginaClientes = 1;

// Número de clientes que ha encontrado la búsqueda, para saber si hay más páginas
let totalClientes = 0;

/**
 * Carga todos los clientes del taller.
 *
 * Se llama al abrir oficina.html con onLoad="cargarClientes()" en el body. Pide a
 * cliente_sw.php la acción "listar", guarda los clientes en la variable clientes (para
 * "Editar" y el desplegable de "Añadir vehículo"), rellena ese desplegable, carga los
 * vehículos y pone en la tabla la página que se está viendo con cargarPaginaClientes().
 * Si falla, pone el mensaje en rojo.
 */
function cargarClientes() {
    // Prepara la petición para listar los clientes con el token guardado en localStorage
    let request = { action: "listar", auth_key: localStorage.getItem("auth_key") };

    // Envía la petición por POST a cliente_sw.php
    fetch(urlCliente, {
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
            // Si el servidor no devuelve los clientes pone su mensaje en rojo
            ponerMensaje("mensaje-cliente", response.msg, "error");
            return;
        }

        // Guarda los clientes para poder rellenar el formulario al pulsar "Editar"
        clientes = response.data;

        // Pone los mismos clientes en el desplegable del formulario "Añadir vehículo"
        rellenarClientesVehiculo();

        /* Carga los vehículos después de tener los clientes, porque la tabla de vehículos
           necesita los clientes para poner el nombre de cada dueño. Así también se actualiza
           cuando se edita un cliente o se elimina con sus vehículos */
        cargarVehiculos();

        // Pone en la tabla solo los clientes de la página que se está viendo
        cargarPaginaClientes();
    })
    // Si la petición falla (por ejemplo, el servidor no responde) muestra un error
    .catch((error) => {
        ponerErrorConexion("mensaje-cliente", error);
    });
}

/**
 * Carga en la tabla "Clientes" los clientes de la página que se está viendo.
 *
 * Se llama desde cargarClientes(), desde el botón "Buscar" y desde los botones "Anterior"
 * y "Siguiente". Pide a cliente_sw.php la acción "listar_pagina" con el número de página
 * (paginaClientes) y el texto del buscador, guarda en totalClientes cuántos ha encontrado,
 * pone "Página N" entre los botones y pone los clientes de esa página en la tabla.
 * Si falla, pone el mensaje en rojo.
 */
function cargarPaginaClientes() {
    /* Prepara la petición con la página que se está viendo y el texto del buscador.
       Si el buscador está vacío, el servidor devuelve todos los clientes */
    let request = {
        action: "listar_pagina",
        auth_key: localStorage.getItem("auth_key"),
        data: {
            pagina: paginaClientes,
            texto: document.getElementById("buscar-cliente").value,
        },
    };

    // Envía la petición por POST a cliente_sw.php
    fetch(urlCliente, {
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
            // Si el servidor no devuelve los clientes pone su mensaje en rojo
            ponerMensaje("mensaje-cliente", response.msg, "error");
            return;
        }

        // Guarda cuántos clientes ha encontrado la búsqueda para el botón "Siguiente"
        totalClientes = response.data.total;

        // Pone el número de la página que se está viendo entre los dos botones
        document.getElementById("pagina-clientes").textContent = "Página " + paginaClientes;

        ponerTablaClientes(response.data.clientes);
    })
    // Si la petición falla (por ejemplo, el servidor no responde) muestra un error
    .catch((error) => {
        ponerErrorConexion("mensaje-cliente", error);
    });
}

/**
 * Busca los clientes que tienen el texto escrito en el buscador.
 *
 * Se llama desde el botón "Buscar" con onClick="buscarClientes()". Vuelve a la primera
 * página y carga la tabla con los clientes encontrados. Con la caja vacía salen todos.
 */
function buscarClientes() {
    // Vuelve a la primera página para ver desde el principio los clientes encontrados
    paginaClientes = 1;
    cargarPaginaClientes();
}

/**
 * Vuelve a la página anterior de la tabla "Clientes".
 *
 * Se llama desde el botón "Anterior". Si no se está en la primera página, resta 1
 * a paginaClientes y vuelve a cargar la tabla.
 */
function paginaAnteriorClientes() {
    if (paginaClientes > 1) {
        paginaClientes--;
        cargarPaginaClientes();
    }
}

/**
 * Pasa a la página siguiente de la tabla "Clientes".
 *
 * Se llama desde el botón "Siguiente". Si quedan clientes encontrados después de esta página
 * (paginaClientes * 5 es menor que totalClientes), suma 1 a paginaClientes y vuelve a
 * cargar la tabla.
 */
function paginaSiguienteClientes() {
    // Solo pasa de página si quedan clientes encontrados después de esta
    if (paginaClientes * 5 < totalClientes) {
        paginaClientes++;
        cargarPaginaClientes();
    }
}

/**
 * Pone en la tabla "Clientes" una fila por cada cliente de la página.
 *
 * Cada fila tiene los datos del cliente en el mismo orden que la cabecera y los botones
 * "Editar" y "Eliminar".
 *
 * @param {Array} clientesPagina Clientes de la página que se está viendo
 */
function ponerTablaClientes(clientesPagina) {
    // Vacía la tabla antes de rellenarla para que no se repitan las filas
    const tabla = document.getElementById("lista-clientes");
    tabla.textContent = "";

    for (let i = 0; i < clientesPagina.length; i++) {
        const cliente = clientesPagina[i];
        const fila = document.createElement("tr");

        anadirCeldas(fila, [cliente.dni, cliente.nombre, cliente.apellidos, cliente.telefono,
                            cliente.email, cliente.direccion]);

        /* Crea la última celda con los botones "Editar" y "Eliminar". Cada botón llama a su
           función con el id de este cliente, por ejemplo editarCliente(1), para que sepa
           qué cliente tiene que editar o eliminar */
        const celdaBotones = document.createElement("td");
        const editar = document.createElement("input");
        editar.type = "button";
        editar.value = "Editar";
        editar.addEventListener("click", function () {
            editarCliente(cliente.id);
        });
        celdaBotones.appendChild(editar);
        const eliminar = document.createElement("input");
        eliminar.type = "button";
        eliminar.value = "Eliminar";
        eliminar.addEventListener("click", function () {
            eliminarCliente(cliente.id);
        });
        celdaBotones.appendChild(eliminar);

        fila.appendChild(celdaBotones);
        tabla.appendChild(fila);
    }
}

/**
 * Prepara el formulario para editar un cliente.
 *
 * Se llama desde el botón "Editar" de cada fila de la tabla "Clientes". Rellena el
 * formulario con los datos del cliente, guarda su id en clienteEditando y cambia el texto
 * del botón a "Guardar cambios". No envía nada al servidor.
 *
 * @param {number} id Id del cliente que se va a editar
 */
function editarCliente(id) {
    // Busca en la lista cargada el cliente con ese id
    let cliente = null;
    for (let i = 0; i < clientes.length; i++) {
        if (clientes[i].id === id) {
            cliente = clientes[i];
        }
    }

    // Rellena el formulario con sus datos para poder cambiarlos
    document.getElementById("dni").value = cliente.dni;
    document.getElementById("nombre").value = cliente.nombre;
    document.getElementById("apellidos").value = cliente.apellidos;
    document.getElementById("telefono").value = cliente.telefono;
    document.getElementById("email").value = cliente.email;
    document.getElementById("direccion").value = cliente.direccion;

    /* Guarda el id para que guardarCliente() sepa que tiene que actualizar
       y cambia el texto del botón para que se vea que se está editando */
    clienteEditando = id;
    document.getElementById("anadir-cliente").value = "Guardar cambios";
}

/**
 * Vacía el formulario de clientes y lo deja otra vez en modo añadir.
 */
function vaciarFormularioCliente() {
    document.getElementById("form-cliente").reset();
    clienteEditando = null;
    document.getElementById("anadir-cliente").value = "Añadir cliente";
}

/**
 * Guarda el cliente del formulario: lo añade si es nuevo o lo actualiza si se está editando.
 *
 * Se llama desde el botón del formulario con onClick="guardarCliente()". Envía a
 * cliente_sw.php la acción "insertar" o "actualizar" según clienteEditando y pone el
 * mensaje del servidor en verde o en rojo. Si va bien, vacía el formulario, lo deja
 * en modo añadir y vuelve a cargar la tabla.
 */
function guardarCliente() {
    // Elige la acción: "insertar" si se está añadiendo y "actualizar" si se está editando
    let accion;
    if (clienteEditando === null) {
        accion = "insertar";
    } else {
        accion = "actualizar";
    }

    // Prepara la petición con los datos del formulario y el id del cliente que se edita
    let request = {
        action: accion,
        auth_key: localStorage.getItem("auth_key"),
        data: {
            id: clienteEditando,
            dni: document.getElementById("dni").value,
            nombre: document.getElementById("nombre").value,
            apellidos: document.getElementById("apellidos").value,
            telefono: document.getElementById("telefono").value,
            email: document.getElementById("email").value,
            direccion: document.getElementById("direccion").value,
        },
    };

    // Envía la petición por POST a cliente_sw.php
    fetch(urlCliente, {
        method: "POST",
        body: JSON.stringify(request),
        headers: {
            "Content-Type": "application/json",
        },
    })
    // Convierte el texto que devuelve el servidor en un objeto de JavaScript
    .then((res) => res.json())
    .then((response) => {
        if (response.success) {
            // Si ha ido bien pone el mensaje en verde, vacía el formulario y vuelve a cargar la tabla
            ponerMensaje("mensaje-cliente", response.msg, "exito");
            vaciarFormularioCliente();
            cargarClientes();
        } else {
            // Si no, pone el mensaje en rojo
            ponerMensaje("mensaje-cliente", response.msg, "error");
        }
    })
    // Si la petición falla (por ejemplo, el servidor no responde) muestra un error
    .catch((error) => {
        ponerErrorConexion("mensaje-cliente", error);
    });
}

/**
 * Elimina un cliente después de pedir confirmación.
 *
 * Se llama desde el botón "Eliminar" de cada fila de la tabla "Clientes". Si el usuario
 * acepta, envía a cliente_sw.php la acción "eliminar" y pone el mensaje del servidor en
 * verde o en rojo. Si va bien, vuelve a cargar la tabla y, si se estaba editando ese
 * cliente, deja el formulario en modo añadir.
 *
 * @param {number} id Id del cliente que se va a eliminar
 */
function eliminarCliente(id) {
    // Pide confirmación antes de borrar. Si el usuario cancela, no hace nada
    if (!confirm("¿Seguro que quieres eliminar este cliente? También se borrarán sus vehículos y sus citas.")) {
        return;
    }

    // Prepara la petición con el token y el id del cliente que se va a eliminar
    let request = {
        action: "eliminar",
        auth_key: localStorage.getItem("auth_key"),
        data: { id: id },
    };

    // Envía la petición por POST a cliente_sw.php
    fetch(urlCliente, {
        method: "POST",
        body: JSON.stringify(request),
        headers: {
            "Content-Type": "application/json",
        },
    })
    // Convierte el texto que devuelve el servidor en un objeto de JavaScript
    .then((res) => res.json())
    .then((response) => {
        if (response.success) {
            // Si ha ido bien pone el mensaje en verde
            ponerMensaje("mensaje-cliente", response.msg, "exito");

            // Si se estaba editando el cliente eliminado, deja el formulario en modo añadir
            if (clienteEditando === id) {
                vaciarFormularioCliente();
            }

            // Vuelve a cargar la tabla para que desaparezca el cliente eliminado
            cargarClientes();
        } else {
            // Si no se ha podido eliminar pone el mensaje en rojo
            ponerMensaje("mensaje-cliente", response.msg, "error");
        }
    })
    // Si la petición falla (por ejemplo, el servidor no responde) muestra un error
    .catch((error) => {
        ponerErrorConexion("mensaje-cliente", error);
    });
}
