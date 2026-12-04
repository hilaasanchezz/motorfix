/**
 * Controlador de la sección "Vehículos" de oficina.html (panel de oficina).
 *
 * Gestiona el listado, el alta, la edición y el borrado de los vehículos de todos los
 * clientes. Usa los clientes cargados en oficina-clientes.js y, al cargar los vehículos,
 * carga después los mecánicos y las citas (oficina-citas.js).
 *
 * Usa las funciones comunes de comun.js (ponerMensaje, ponerErrorConexion, anadirCeldas
 * y anadirOpcion).
 *
 * @author Hilario Sánchez Pérez
 */

// Dirección del servicio web de los vehículos
const urlVehiculo = "../../backend/sw/vehiculo_sw.php";

// Id del vehículo que se está editando, o null si el formulario está en modo añadir
let vehiculoEditando = null;

// Vehículos que se han cargado en la tabla
let vehiculos = [];

/**
 * Carga todos los vehículos en la tabla "Vehículos".
 *
 * Se llama desde cargarClientes(), cuando ya están cargados los clientes. Pide a
 * vehiculo_sw.php la acción "listar", guarda los vehículos en la variable vehiculos, carga
 * los mecánicos y las citas, y pone los vehículos en la tabla. Si falla, pone el mensaje en rojo.
 */
function cargarVehiculos() {
    // Prepara la petición para listar los vehículos con el token guardado en localStorage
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

        /* Carga los mecánicos y después las citas, porque la tabla de citas necesita los
           vehículos y los mecánicos para poner la matrícula, el cliente y el mecánico de cada cita */
        cargarMecanicos();

        ponerTablaVehiculos();
    })
    // Si la petición falla (por ejemplo, el servidor no responde) muestra un error
    .catch((error) => {
        ponerErrorConexion("mensaje-vehiculo", error);
    });
}

/**
 * Pone en la tabla "Vehículos" una fila por cada vehículo cargado.
 *
 * Cada fila tiene el nombre del cliente, los datos del vehículo en el mismo orden que la
 * cabecera y los botones "Editar" y "Eliminar".
 */
function ponerTablaVehiculos() {
    // Vacía la tabla antes de rellenarla para que no se repitan las filas
    const tabla = document.getElementById("lista-vehiculos");
    tabla.textContent = "";

    for (let i = 0; i < vehiculos.length; i++) {
        const vehiculo = vehiculos[i];
        const fila = document.createElement("tr");

        // Busca en los clientes cargados el dueño del vehículo para poner su nombre
        let nombreCliente = "";
        for (let j = 0; j < clientes.length; j++) {
            if (clientes[j].id === vehiculo.cliente_id) {
                nombreCliente = clientes[j].nombre + " " + clientes[j].apellidos;
            }
        }

        anadirCeldas(fila, [nombreCliente, vehiculo.matricula,
                            vehiculo.marca, vehiculo.modelo, vehiculo.anio, vehiculo.color,
                            vehiculo.kilometros, vehiculo.combustible]);

        /* Crea la última celda con los botones "Editar" y "Eliminar". Cada botón llama a su
           función con el id de este vehículo, por ejemplo editarVehiculo(1), para que sepa
           qué vehículo tiene que editar o eliminar */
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
 * Rellena el desplegable de clientes del formulario "Añadir vehículo".
 *
 * Se llama desde cargarClientes(), así se actualiza solo cada vez que se añade, edita
 * o elimina un cliente. Deja una primera opción "--seleccionar--" y una opción por cada
 * cliente, con su id como valor y el DNI, el nombre y los apellidos como texto.
 */
function rellenarClientesVehiculo() {
    // Vacía el desplegable antes de rellenarlo para que no se repitan las opciones
    const select = document.getElementById("cliente-vehiculo");
    select.textContent = "";

    // Añade una primera opción vacía para que oficina tenga que elegir un cliente
    anadirOpcion(select, "", "--seleccionar--");

    /* Crea una opción por cada cliente cargado en la tabla. Su valor es el id del
       cliente, que es lo que se enviará al añadir el vehículo */
    for (let i = 0; i < clientes.length; i++) {
        anadirOpcion(select, clientes[i].id,
                     clientes[i].dni + " - " + clientes[i].nombre + " " + clientes[i].apellidos);
    }
}

/**
 * Prepara el formulario para editar un vehículo.
 *
 * Se llama desde el botón "Editar" de cada fila de la tabla "Vehículos". Rellena el
 * formulario con los datos del vehículo (también su cliente en el desplegable), guarda su
 * id en vehiculoEditando y cambia el texto del botón a "Guardar cambios". No envía nada al servidor.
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
    document.getElementById("cliente-vehiculo").value = vehiculo.cliente_id;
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
 * vehiculo_sw.php la acción "insertar" o "actualizar" según vehiculoEditando, con el
 * cliente elegido en el desplegable, y pone el mensaje del servidor en verde o en rojo.
 * Si va bien, vacía el formulario, lo deja en modo añadir y vuelve a cargar la tabla.
 */
function guardarVehiculo() {
    // Elige la acción: "insertar" si se está añadiendo y "actualizar" si se está editando
    let accion;
    if (vehiculoEditando === null) {
        accion = "insertar";
    } else {
        accion = "actualizar";
    }

    // Prepara la petición con el id del vehículo que se edita, el cliente elegido y los datos del formulario
    let request = {
        action: accion,
        auth_key: localStorage.getItem("auth_key"),
        data: {
            id: vehiculoEditando,
            cliente_id: document.getElementById("cliente-vehiculo").value,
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
 * Elimina un vehículo después de pedir confirmación.
 *
 * Se llama desde el botón "Eliminar" de cada fila de la tabla "Vehículos". Si el usuario
 * acepta, envía a vehiculo_sw.php la acción "eliminar" y pone el mensaje del servidor en
 * verde o en rojo. Si va bien, vuelve a cargar la tabla y, si se estaba editando ese
 * vehículo, deja el formulario en modo añadir.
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
