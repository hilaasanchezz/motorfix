/**
 * Controlador de la vista cliente.html (panel del cliente).
 *
 * Gestiona el listado, el alta, la edición y el borrado de vehículos, el listado
 * y la solicitud de citas, y la consulta de facturas.
 *
 * Usa las funciones comunes de comun.js (ponerMensaje, ponerErrorConexion, anadirCeldas
 * y anadirOpcion).
 *
 * @author Hilario Sánchez Pérez
 */

// Dirección del servicio web de los vehículos del cliente
const urlVehiculo = "../../backend/sw/vehiculo_sw.php";

// Dirección del servicio web de las citas del cliente
const urlCita = "../../backend/sw/cita_sw.php";

// Dirección del servicio web de las facturas del cliente
const urlFactura = "../../backend/sw/factura_sw.php";

// Id del vehículo que se está editando, o null si el formulario está en modo añadir
let vehiculoEditando = null;

// Vehículos del cliente que se han cargado en la tabla
let vehiculos = [];

/**
 * Carga los vehículos del cliente en la tabla "Mis vehículos".
 *
 * Se llama al abrir cliente.html con onLoad="cargarVehiculos(); cargarCitas(); cargarFacturas()"
 * en el body, y otra vez después de añadir, editar o eliminar un vehículo. Pide a vehiculo_sw.php la
 * acción "listar", guarda los vehículos en la variable vehiculos, rellena el desplegable
 * de "Pedir cita" y pone los vehículos en la tabla. Si falla, pone el mensaje en rojo.
 */
function cargarVehiculos() {
    /* Prepara la petición para listar los vehículos con el token guardado en
       localStorage. El servidor solo devuelve los del cliente que ha iniciado sesión */
    let request = { action: "listar", auth_key: localStorage.getItem("auth_key") };

    // Envía la petición por POST a vehiculo_sw.php
    fetch(urlVehiculo, {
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
            // Si el servidor no devuelve los vehículos pone su mensaje en rojo
            ponerMensaje("mensaje-vehiculo", response.msg, "error");
            return;
        }

        // Guarda los vehículos para poder rellenar el formulario al pulsar "Editar"
        vehiculos = response.data;

        // Pone los mismos vehículos en el desplegable del formulario "Pedir cita"
        rellenarVehiculosCita();

        ponerTablaVehiculos();
    })
    // Si la petición falla (por ejemplo, el servidor no responde) muestra un error
    .catch((error) => {
        ponerErrorConexion("mensaje-vehiculo", error);
    });
}

/**
 * Pone en la tabla "Mis vehículos" una fila por cada vehículo cargado.
 *
 * Cada fila tiene los datos del vehículo en el mismo orden que la cabecera y los botones
 * "Editar" y "Eliminar".
 */
function ponerTablaVehiculos() {
    // Vacía la tabla antes de rellenarla para que no se repitan las filas
    const tabla = document.getElementById("lista-vehiculos");
    tabla.textContent = "";

    for (let i = 0; i < vehiculos.length; i++) {
        const vehiculo = vehiculos[i];
        const fila = document.createElement("tr");

        anadirCeldas(fila, [vehiculo.matricula, vehiculo.marca, vehiculo.modelo, vehiculo.anio,
                            vehiculo.color, vehiculo.kilometros, vehiculo.combustible]);

        /* Crea la última celda con los botones "Editar" y "Eliminar". Cada botón tiene un
           addEventListener que, al hacer clic, llama a su función con el id de este vehículo,
           por ejemplo editarVehiculo(1), para que sepa qué vehículo tiene que editar o eliminar */
        const celdaBotones = document.createElement("td");

        const editar = document.createElement("input");
        editar.type = "button";
        editar.value = "Editar";
        editar.addEventListener("click", function () {
            editarVehiculo(vehiculo.id);
        });
        celdaBotones.appendChild(editar);

        const eliminar = document.createElement("input");
        eliminar.type = "button";
        eliminar.value = "Eliminar";
        eliminar.addEventListener("click", function () {
            eliminarVehiculo(vehiculo.id);
        });
        celdaBotones.appendChild(eliminar);

        fila.appendChild(celdaBotones);
        tabla.appendChild(fila);
    }
}

/**
 * Prepara el formulario para editar un vehículo.
 *
 * Se llama desde el botón "Editar" de cada fila de la tabla "Mis vehículos". Rellena el
 * formulario con los datos del vehículo, guarda su id en vehiculoEditando y cambia el texto
 * del botón a "Guardar cambios". No envía nada al servidor.
 *
 * @param {number} id Id del vehículo que se va a editar
 */
function editarVehiculo(id) {
    // Busca en la lista cargada el vehículo con ese id
    let vehiculo = null;
    for (let i = 0; i < vehiculos.length; i++) {
        if (vehiculos[i].id === id) {
            vehiculo = vehiculos[i];
        }
    }

    // Rellena el formulario con sus datos para poder cambiarlos
    document.getElementById("matricula").value = vehiculo.matricula;
    document.getElementById("marca").value = vehiculo.marca;
    document.getElementById("modelo").value = vehiculo.modelo;
    document.getElementById("anio").value = vehiculo.anio;
    document.getElementById("color").value = vehiculo.color;
    document.getElementById("kilometros").value = vehiculo.kilometros;
    document.getElementById("combustible").value = vehiculo.combustible;

    /* Guarda el id para que guardarVehiculo() sepa que tiene que actualizar
       y cambia el texto del botón para que se vea que se está editando */
    vehiculoEditando = id;
    document.getElementById("anadir-vehiculo").value = "Guardar cambios";
}

/**
 * Vacía el formulario de vehículos y lo deja otra vez en modo añadir.
 */
function vaciarFormularioVehiculo() {
    document.getElementById("form-vehiculo").reset();
    vehiculoEditando = null;
    document.getElementById("anadir-vehiculo").value = "Añadir vehículo";
}

/**
 * Guarda el vehículo del formulario: lo añade si es nuevo o lo actualiza si se está editando.
 *
 * Se llama desde el botón del formulario con onClick="guardarVehiculo()". Envía a
 * vehiculo_sw.php la acción "insertar" o "actualizar" según vehiculoEditando y pone
 * el mensaje del servidor en verde o en rojo. Si va bien, vacía el formulario, lo deja
 * en modo añadir y vuelve a cargar la tabla.
 */
function guardarVehiculo() {
    // Elige la acción: "insertar" si se está añadiendo y "actualizar" si se está editando
    let accion;
    if (vehiculoEditando === null) {
        accion = "insertar";
    } else {
        accion = "actualizar";
    }

    // Prepara la petición con los datos del formulario y el id del vehículo que se edita
    let request = {
        action: accion,
        auth_key: localStorage.getItem("auth_key"),
        data: {
            id: vehiculoEditando,
            matricula: document.getElementById("matricula").value,
            marca: document.getElementById("marca").value,
            modelo: document.getElementById("modelo").value,
            anio: document.getElementById("anio").value,
            color: document.getElementById("color").value,
            kilometros: document.getElementById("kilometros").value,
            combustible: document.getElementById("combustible").value,
        },
    };

    // Envía la petición por POST a vehiculo_sw.php
    fetch(urlVehiculo, {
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
            ponerMensaje("mensaje-vehiculo", response.msg, "exito");
            vaciarFormularioVehiculo();
            cargarVehiculos();
        } else {
            // Si no, pone el mensaje en rojo
            ponerMensaje("mensaje-vehiculo", response.msg, "error");
        }
    })
    // Si la petición falla (por ejemplo, el servidor no responde) muestra un error
    .catch((error) => {
        ponerErrorConexion("mensaje-vehiculo", error);
    });
}

/**
 * Elimina un vehículo del cliente después de pedir confirmación.
 *
 * Se llama desde el botón "Eliminar" de cada fila de la tabla "Mis vehículos". Si el usuario
 * acepta, envía a vehiculo_sw.php la acción "eliminar" y pone el mensaje del servidor en
 * verde o en rojo. Si va bien, vuelve a cargar las tablas de vehículos y de citas (las citas
 * del vehículo se borran con él) y, si se estaba editando ese vehículo, deja el formulario
 * en modo añadir.
 *
 * @param {number} id Id del vehículo que se va a eliminar
 */
function eliminarVehiculo(id) {
    // Pide confirmación antes de borrar. Si el usuario cancela, no hace nada
    if (!confirm("¿Seguro que quieres eliminar este vehículo? También se borrarán sus citas.")) {
        return;
    }

    // Prepara la petición con el token y el id del vehículo que se va a eliminar
    let request = {
        action: "eliminar",
        auth_key: localStorage.getItem("auth_key"),
        data: { id: id },
    };

    // Envía la petición por POST a vehiculo_sw.php
    fetch(urlVehiculo, {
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
            ponerMensaje("mensaje-vehiculo", response.msg, "exito");

            // Si se estaba editando el vehículo eliminado, deja el formulario en modo añadir
            if (vehiculoEditando === id) {
                vaciarFormularioVehiculo();
            }

            // Vuelve a cargar la tabla para que desaparezca el vehículo eliminado
            cargarVehiculos();

            // Recarga también las citas, porque las del vehículo se han borrado
            cargarCitas();
        } else {
            // Si no se ha podido eliminar pone el mensaje en rojo
            ponerMensaje("mensaje-vehiculo", response.msg, "error");
        }
    })
    // Si la petición falla (por ejemplo, el servidor no responde) muestra un error
    .catch((error) => {
        ponerErrorConexion("mensaje-vehiculo", error);
    });
}

/**
 * Rellena el desplegable de vehículos del formulario "Pedir cita".
 *
 * Se llama desde cargarVehiculos(), así se actualiza solo cada vez que se añade, edita
 * o elimina un vehículo. Deja una primera opción "--seleccionar--" y una opción por cada
 * vehículo, con su id como valor y la matrícula, la marca y el modelo como texto.
 */
function rellenarVehiculosCita() {
    // Vacía el desplegable antes de rellenarlo para que no se repitan las opciones
    const select = document.getElementById("vehiculo-cita");
    select.textContent = "";

    // Añade una primera opción vacía para que el cliente tenga que elegir un vehículo
    anadirOpcion(select, "", "--seleccionar--");

    /* Crea una opción por cada vehículo cargado en la tabla. Su valor es el id del
       vehículo, que es lo que se enviará al pedir la cita */
    for (let i = 0; i < vehiculos.length; i++) {
        anadirOpcion(select, vehiculos[i].id,
                     vehiculos[i].matricula + " - " + vehiculos[i].marca + " " + vehiculos[i].modelo);
    }
}

/**
 * Carga las citas del cliente en la tabla "Mis citas".
 *
 * Se llama al abrir cliente.html con onLoad="cargarVehiculos(); cargarCitas(); cargarFacturas()"
 * en el body y otra vez después de pedir una cita. Pide a cita_sw.php la acción "listar" y crea una
 * fila por cita con la fecha, la matrícula, el motivo y el estado. Si falla, pone el
 * mensaje en rojo.
 */
function cargarCitas() {
    /* Prepara la petición para listar las citas con el token guardado en
       localStorage. El servidor solo devuelve las de los vehículos del cliente */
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

        // Vacía la tabla antes de rellenarla para que no se repitan las filas
        const tabla = document.getElementById("lista-citas");
        tabla.textContent = "";

        // Crea una fila por cada cita con la fecha, la matrícula, el motivo y el estado
        for (let i = 0; i < response.data.length; i++) {
            const cita = response.data[i];
            const fila = document.createElement("tr");
            anadirCeldas(fila, [cita.fecha_cita, cita.matricula, cita.motivo, cita.estado]);
            tabla.appendChild(fila);
        }
    })
    // Si la petición falla (por ejemplo, el servidor no responde) muestra un error
    .catch((error) => {
        ponerErrorConexion("mensaje-cita", error);
    });
}

/**
 * Pide una cita con el vehículo, la fecha y el motivo del formulario.
 *
 * Se llama desde el botón "Pedir cita" con onClick="pedirCita()". Envía a cita_sw.php la
 * acción "insertar" y pone el mensaje del servidor en verde o en rojo. Si va bien,
 * vacía el formulario y vuelve a cargar la tabla de citas.
 */
function pedirCita() {
    // Prepara la petición con el vehículo elegido, la fecha y el motivo del formulario
    let request = {
        action: "insertar",
        auth_key: localStorage.getItem("auth_key"),
        data: {
            vehiculo_id: document.getElementById("vehiculo-cita").value,
            fecha_cita: document.getElementById("fecha-cita").value,
            motivo: document.getElementById("motivo").value,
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
            // Si ha ido bien pone el mensaje en verde, vacía el formulario y recarga las citas
            ponerMensaje("mensaje-cita", response.msg, "exito");
            document.getElementById("form-cita").reset();
            cargarCitas();
        } else {
            // Si no se ha podido pedir la cita pone el mensaje en rojo
            ponerMensaje("mensaje-cita", response.msg, "error");
        }
    })
    // Si la petición falla (por ejemplo, el servidor no responde) muestra un error
    .catch((error) => {
        ponerErrorConexion("mensaje-cita", error);
    });
}

/**
 * Carga las facturas del cliente en la tabla "Mis facturas".
 *
 * Se llama al abrir cliente.html con onLoad="cargarVehiculos(); cargarCitas(); cargarFacturas()"
 * en el body. Pide a factura_sw.php la acción "listar" y crea una fila por factura con el
 * número, la fecha, el subtotal, el IVA, el total y el estado. Si falla, pone el mensaje en rojo.
 */
function cargarFacturas() {
    /* Prepara la petición para listar las facturas con el token guardado en
       localStorage. El servidor solo devuelve las de las citas del cliente */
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

        // Vacía la tabla antes de rellenarla para que no se repitan las filas
        const tabla = document.getElementById("lista-facturas");
        tabla.textContent = "";

        // Crea una fila por cada factura con el número, la fecha, el subtotal, el IVA, el total y el estado
        for (let i = 0; i < response.data.length; i++) {
            const factura = response.data[i];
            const fila = document.createElement("tr");
            anadirCeldas(fila, [factura.numero, factura.fecha, factura.subtotal, factura.iva_importe,
                                factura.total, factura.estado]);
            tabla.appendChild(fila);
        }
    })
    // Si la petición falla (por ejemplo, el servidor no responde) muestra un error
    .catch((error) => {
        ponerErrorConexion("mensaje-factura", error);
    });
}
