/**
 * Controlador de las secciones "Citas" y "Facturas" de oficina.html (panel de oficina).
 *
 * Gestiona el listado de todas las citas (por páginas), el cambio de su estado y la
 * asignación de mecánico, el listado de todas las facturas y la creación de las de las
 * citas finalizadas. Usa los clientes y los vehículos cargados en oficina-clientes.js
 * y oficina-vehiculos.js.
 *
 * Usa las funciones comunes de comun.js (ponerMensaje, ponerErrorConexion, anadirCeldas
 * y anadirOpcion).
 *
 * @author Hilario Sánchez Pérez
 */

// Dirección del servicio web de las citas
const urlCita = "../../backend/sw/cita_sw.php";

// Dirección del servicio web de las facturas
const urlFactura = "../../backend/sw/factura_sw.php";

// Id de la cita que se está gestionando, o null si no se ha elegido ninguna
let citaGestionando = null;

// Citas que se han cargado en la tabla
let citas = [];

// Mecánicos del taller, para el desplegable de "Gestionar cita" y la columna "Mecánico"
let mecanicos = [];

// Página de la tabla "Citas" que se está viendo (cada página tiene 5 citas)
let paginaCitas = 1;

/**
 * Carga todas las citas en la variable citas.
 *
 * Se llama desde cargarMecanicos(), cuando ya están cargados los clientes, los vehículos y los
 * mecánicos, y otra vez después de guardar una cita.
 * Pide a cita_sw.php la acción "listar", guarda las citas en la variable citas, carga las
 * facturas y pone en la tabla la página de citas que se está viendo con cargarPaginaCitas().
 * Si falla, pone el mensaje en rojo.
 */
function cargarCitas() {
    // Prepara la petición para listar las citas con el token guardado en localStorage
    let request = { action: "listar", auth_key: localStorage.getItem("auth_key") };

    // Envía la petición por POST a cita_sw.php
    fetch(urlCita, {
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
            // Si el servidor no devuelve las citas pone su mensaje en rojo
            ponerMensaje("mensaje-cita", response.msg, "error");
            return;
        }

        // Guarda las citas para poder rellenar el formulario al pulsar "Gestionar"
        citas = response.data;

        // Carga las facturas ahora que ya están las citas
        cargarFacturas();

        // Pone en la tabla solo las citas de la página que se está viendo
        cargarPaginaCitas();
    })
    // Si la petición falla (por ejemplo, el servidor no responde) muestra un error
    .catch((error) => {
        ponerErrorConexion("mensaje-cita", error);
    });
}

/**
 * Carga en la tabla "Citas" las citas de la página que se está viendo.
 *
 * Se llama desde cargarCitas() y desde los botones "Anterior" y "Siguiente".
 * Pide a cita_sw.php la acción "listar_pagina" con el número de página (paginaCitas),
 * pone "Página N" entre los botones y pone las citas de esa página en la tabla.
 * Si falla, pone el mensaje en rojo.
 */
function cargarPaginaCitas() {
    // Prepara la petición para listar las citas de la página con el token guardado en localStorage
    let request = { action: "listar_pagina", auth_key: localStorage.getItem("auth_key"), data: { pagina: paginaCitas } };

    // Envía la petición por POST a cita_sw.php
    fetch(urlCita, {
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
            // Si el servidor no devuelve las citas pone su mensaje en rojo
            ponerMensaje("mensaje-cita", response.msg, "error");
            return;
        }

        // Pone el número de la página que se está viendo entre los dos botones
        document.getElementById("pagina-citas").textContent = "Página " + paginaCitas;

        ponerTablaCitas(response.data);
    })
    // Si la petición falla (por ejemplo, el servidor no responde) muestra un error
    .catch((error) => {
        ponerErrorConexion("mensaje-cita", error);
    });
}

/**
 * Pone en la tabla "Citas" una fila por cada cita de la página.
 *
 * Cada fila tiene la fecha, la matrícula, el cliente, el motivo, el estado, el mecánico
 * y el botón "Gestionar" (y "Facturar" si la cita está finalizada).
 *
 * @param {Array} citasPagina Citas de la página que se está viendo
 */
function ponerTablaCitas(citasPagina) {
    // Vacía la tabla antes de rellenarla para que no se repitan las filas
    const tabla = document.getElementById("lista-citas");
    tabla.textContent = "";

    for (let i = 0; i < citasPagina.length; i++) {
        const cita = citasPagina[i];
        const fila = document.createElement("tr");

        /* Busca en los vehículos cargados el vehículo de la cita para poner su matrícula,
           y en los clientes cargados el dueño de ese vehículo para poner su nombre */
        let matricula = "";
        let nombreCliente = "";
        for (let j = 0; j < vehiculos.length; j++) {
            if (vehiculos[j].id === cita.vehiculo_id) {
                matricula = vehiculos[j].matricula;

                for (let k = 0; k < clientes.length; k++) {
                    if (clientes[k].id === vehiculos[j].cliente_id) {
                        nombreCliente = clientes[k].nombre + " " + clientes[k].apellidos;
                    }
                }
            }
        }

        /* Si la cita todavía no tiene mecánico pone "Sin asignar"; si lo tiene,
           lo busca en los mecánicos cargados para poner su nombre */
        let mecanico = "";
        if (cita.mecanico_id === null) {
            mecanico = "Sin asignar";
        } else {
            for (let j = 0; j < mecanicos.length; j++) {
                if (mecanicos[j].id === cita.mecanico_id) {
                    mecanico = mecanicos[j].nombre;
                }
            }
        }

        anadirCeldas(fila, [cita.fecha_cita, matricula, nombreCliente, cita.motivo, cita.estado, mecanico]);

        /* Crea la última celda con el botón "Gestionar". Llama a gestionarCita() con el id
           de esta cita, por ejemplo gestionarCita(1), para que sepa qué cita tiene que gestionar */
        const celdaBotones = document.createElement("td");
        const gestionar = document.createElement("input");
        gestionar.type = "button";
        gestionar.value = "Gestionar";
        gestionar.addEventListener("click", function () {
            gestionarCita(cita.id);
        });
        celdaBotones.appendChild(gestionar);

        // Las citas finalizadas tienen además el botón "Facturar", que crea su factura
        if (cita.estado === "finalizada") {
            const facturar = document.createElement("input");
            facturar.type = "button";
            facturar.value = "Facturar";
            facturar.addEventListener("click", function () {
                generarFactura(cita.id);
            });
            celdaBotones.appendChild(facturar);
        }

        fila.appendChild(celdaBotones);
        tabla.appendChild(fila);
    }
}

/**
 * Vuelve a la página anterior de la tabla "Citas".
 *
 * Se llama desde el botón "Anterior". Si no se está en la primera página, resta 1
 * a paginaCitas y vuelve a cargar la tabla.
 */
function paginaAnteriorCitas() {
    if (paginaCitas > 1) {
        paginaCitas--;
        cargarPaginaCitas();
    }
}

/**
 * Pasa a la página siguiente de la tabla "Citas".
 *
 * Se llama desde el botón "Siguiente". Si quedan citas después de esta página
 * (paginaCitas * 5 es menor que el total de citas cargadas), suma 1 a paginaCitas
 * y vuelve a cargar la tabla.
 */
function paginaSiguienteCitas() {
    if (paginaCitas * 5 < citas.length) {
        paginaCitas++;
        cargarPaginaCitas();
    }
}

/**
 * Prepara el formulario "Gestionar cita" con la cita elegida.
 *
 * Se llama desde el botón "Gestionar" de cada fila de la tabla "Citas". Si la cita está
 * en reparación o finalizada, avisa de que no se puede cambiar. Si no, pone su estado y su
 * mecánico en los desplegables, guarda su id en citaGestionando e indica qué cita se está
 * gestionando.
 * No envía nada al servidor.
 *
 * @param {number} id Id de la cita que se va a gestionar
 */
function gestionarCita(id) {
    // Busca en la lista cargada la cita con ese id
    let cita = null;
    for (let i = 0; i < citas.length; i++) {
        if (citas[i].id === id) {
            cita = citas[i];
        }
    }

    if (cita.estado === "en_reparacion" || cita.estado === "finalizada") {
        // Las citas en reparación o finalizadas las lleva el mecánico, así que no se pueden gestionar
        citaGestionando = null;
        ponerMensaje("mensaje-cita", "No se puede cambiar una cita en reparación o finalizada", "error");
    } else {
        // Pone el estado actual de la cita en el desplegable para poder cambiarlo
        document.getElementById("estado-cita").value = cita.estado;

        // Pone también su mecánico, o "Sin asignar" (valor vacío) si todavía no tiene
        if (cita.mecanico_id === null) {
            document.getElementById("mecanico-cita").value = "";
        } else {
            document.getElementById("mecanico-cita").value = cita.mecanico_id;
        }

        // Guarda el id para que guardarCita() sepa qué cita tiene que cambiar y lo indica
        citaGestionando = id;
        ponerMensaje("mensaje-cita", "Gestionando la cita del " + cita.fecha_cita, "");
    }
}

/**
 * Guarda el estado y el mecánico elegidos para la cita que se está gestionando.
 *
 * Se llama desde el botón "Guardar" del formulario con onClick="guardarCita()". Si no se
 * ha elegido ninguna cita, avisa. Si no, envía a cita_sw.php la acción "actualizar" con el
 * id de la cita, el estado y el mecánico, y pone el mensaje del servidor en verde o en rojo.
 * Si va bien, vacía el formulario y vuelve a cargar la tabla.
 */
function guardarCita() {
    // Si no se ha pulsado "Gestionar" en ninguna cita, avisa y no envía nada
    if (citaGestionando === null) {
        ponerMensaje("mensaje-cita", "Pulsa \"Gestionar\" en una cita de la tabla", "error");
        return;
    }

    // Prepara la petición con el id de la cita, el estado y el mecánico elegidos
    let request = {
        action: "actualizar",
        auth_key: localStorage.getItem("auth_key"),
        data: {
            id: citaGestionando,
            estado: document.getElementById("estado-cita").value,
            mecanico_id: document.getElementById("mecanico-cita").value,
        },
    };

    // Envía la petición por POST a cita_sw.php
    fetch(urlCita, {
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
            ponerMensaje("mensaje-cita", response.msg, "exito");

            /* Vacía el formulario, olvida la cita que se estaba gestionando y vuelve
               a cargar la tabla para que se vea el estado nuevo */
            document.getElementById("form-cita").reset();
            citaGestionando = null;
            cargarCitas();
        } else {
            // Si no, pone el mensaje en rojo
            ponerMensaje("mensaje-cita", response.msg, "error");
        }
    })
    // Si la petición falla (por ejemplo, el servidor no responde) muestra un error
    .catch((error) => {
        ponerErrorConexion("mensaje-cita", error);
    });
}

/**
 * Carga los mecánicos del taller y después las citas.
 *
 * Se llama desde cargarVehiculos(). Pide a cita_sw.php la acción "mecanicos", guarda los
 * mecánicos en la variable mecanicos, rellena el desplegable de "Gestionar cita" y carga
 * las citas, que necesitan los mecánicos para poner su nombre. Si falla, pone el mensaje en rojo.
 */
function cargarMecanicos() {
    // Prepara la petición para listar los mecánicos con el token guardado en localStorage
    let request = { action: "mecanicos", auth_key: localStorage.getItem("auth_key") };

    // Envía la petición por POST a cita_sw.php
    fetch(urlCita, {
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
            // Si el servidor no devuelve los mecánicos pone su mensaje en rojo
            ponerMensaje("mensaje-cita", response.msg, "error");
            return;
        }

        // Guarda los mecánicos y los pone en el desplegable de "Gestionar cita"
        mecanicos = response.data;
        rellenarMecanicosCita();

        // Carga las citas ahora que ya están los mecánicos
        cargarCitas();
    })
    // Si la petición falla (por ejemplo, el servidor no responde) muestra un error
    .catch((error) => {
        ponerErrorConexion("mensaje-cita", error);
    });
}

/**
 * Rellena el desplegable de mecánicos del formulario "Gestionar cita".
 *
 * Se llama desde cargarMecanicos(). Deja una primera opción "Sin asignar" con el valor vacío
 * y una opción por cada mecánico, con su id como valor y su nombre como texto.
 */
function rellenarMecanicosCita() {
    // Vacía el desplegable antes de rellenarlo para que no se repitan las opciones
    const select = document.getElementById("mecanico-cita");
    select.textContent = "";

    // Añade una primera opción vacía para las citas que todavía no tienen mecánico
    anadirOpcion(select, "", "Sin asignar");

    // Crea una opción por cada mecánico, con su id como valor
    for (let i = 0; i < mecanicos.length; i++) {
        anadirOpcion(select, mecanicos[i].id, mecanicos[i].nombre);
    }
}

/**
 * Carga todas las facturas en la tabla "Facturas".
 *
 * Se llama desde cargarCitas(), cuando ya están cargados los vehículos y las citas, que hacen
 * falta para poner la matrícula, y otra vez después de crear una factura. Pide a factura_sw.php
 * la acción "listar" y pone las facturas en la tabla. Si falla, pone el mensaje en rojo.
 */
function cargarFacturas() {
    // Prepara la petición para listar las facturas con el token guardado en localStorage
    let request = { action: "listar", auth_key: localStorage.getItem("auth_key") };

    // Envía la petición por POST a factura_sw.php
    fetch(urlFactura, {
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
            // Si el servidor no devuelve las facturas pone su mensaje en rojo
            ponerMensaje("mensaje-factura", response.msg, "error");
            return;
        }

        ponerTablaFacturas(response.data);
    })
    // Si la petición falla (por ejemplo, el servidor no responde) muestra un error
    .catch((error) => {
        ponerErrorConexion("mensaje-factura", error);
    });
}

/**
 * Pone en la tabla "Facturas" una fila por cada factura.
 *
 * Cada fila tiene el número, la fecha, la matrícula, la mano de obra, los repuestos,
 * el subtotal, el IVA, el total y el estado.
 *
 * @param {Array} facturas Facturas que ha devuelto el servidor
 */
function ponerTablaFacturas(facturas) {
    // Vacía la tabla antes de rellenarla para que no se repitan las filas
    const tabla = document.getElementById("lista-facturas");
    tabla.textContent = "";

    for (let i = 0; i < facturas.length; i++) {
        const factura = facturas[i];
        const fila = document.createElement("tr");

        /* La factura solo guarda el id de su cita, así que busca esa cita en las citas
           cargadas, y el vehículo de la cita en los vehículos, para poner su matrícula */
        let matricula = "";
        for (let j = 0; j < citas.length; j++) {
            if (citas[j].id === factura.cita_id) {
                for (let k = 0; k < vehiculos.length; k++) {
                    if (vehiculos[k].id === citas[j].vehiculo_id) {
                        matricula = vehiculos[k].matricula;
                    }
                }
            }
        }

        anadirCeldas(fila, [factura.numero, factura.fecha, matricula, factura.mano_obra,
                            factura.repuestos, factura.subtotal, factura.iva_importe,
                            factura.total, factura.estado]);

        tabla.appendChild(fila);
    }
}

/**
 * Crea la factura de una cita finalizada.
 *
 * Se llama desde el botón "Facturar" de la tabla "Citas". Envía a factura_sw.php la acción
 * "generar" con el id de la cita (los importes los calcula el servidor) y pone su mensaje en
 * verde o en rojo. Si va bien, vuelve a cargar la tabla de facturas.
 *
 * @param {number} citaId Id de la cita que se va a facturar
 */
function generarFactura(citaId) {
    // Prepara la petición con el id de la cita
    let request = {
        action: "generar",
        auth_key: localStorage.getItem("auth_key"),
        data: {
            cita_id: citaId,
        },
    };

    // Envía la petición por POST a factura_sw.php
    fetch(urlFactura, {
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
            // Si ha ido bien pone el mensaje en verde y vuelve a cargar la tabla de facturas
            ponerMensaje("mensaje-factura", response.msg, "exito");
            cargarFacturas();
        } else {
            // Si no, pone el mensaje en rojo
            ponerMensaje("mensaje-factura", response.msg, "error");
        }
    })
    // Si la petición falla (por ejemplo, el servidor no responde) muestra un error
    .catch((error) => {
        ponerErrorConexion("mensaje-factura", error);
    });
}
