<?php

/**
 * Servicio web de las facturas (panel de cliente y panel de oficina).
 *
 * Recibe por POST un JSON con la acción, el token (auth_key) y sus datos, y devuelve
 * siempre un JSON con la estructura {success, msg, data}. Pueden usarlo los usuarios
 * con rol cliente, que solo ven las facturas de las citas de sus vehículos, y los de
 * oficina, que ven todas las facturas y las crean.
 *
 * Acciones del rol cliente:
 * - listar: devuelve en data las facturas del cliente, de la más reciente a la más
 *   antigua, con número, fecha, subtotal, IVA, total y estado.
 *
 * Acciones del rol oficina:
 * - listar: devuelve en data todas las facturas, ordenadas por fecha, con su desglose.
 * - generar: crea la factura de una cita finalizada. Calcula la mano de obra y los
 *   repuestos imputados por el mecánico, el número, el subtotal, el IVA (21 %) y el total.
 *   No deja facturar una cita sin horas ni repuestos ni una que ya tiene factura.
 *   data: cita_id
 *   Devuelve solo success y msg.
 *
 * Ejemplos de petición:
 * <code>
 * {"action": "listar", "auth_key": "..."}
 * {"action": "generar", "auth_key": "...", "data": {"cita_id": 22}}
 * </code>
 *
 * @author Hilario Sánchez Pérez
 */

// Indica que la respuesta es un JSON
header('Content-Type: application/json; charset=UTF-8');

// Comprueba el token y deja en $usuarioAuth los datos del usuario que ha iniciado sesión
require_once __DIR__ . '/../auth.inc.php';
require_once __DIR__ . '/../model/Cliente.php';
require_once __DIR__ . '/../model/Cita.php';
require_once __DIR__ . '/../model/Factura.php';

// Lee el JSON que envía el fetch() y lo convierte en un array asociativo
$request = json_decode(file_get_contents('php://input'), true);

$success = true;
$msg = "";
$data = [];

// Cada rol tiene sus acciones: el cliente solo ve sus facturas y oficina las ve todas
if ($usuarioAuth["rol"] === "cliente") {
    // Busca la ficha de cliente del usuario para saber qué facturas son suyas
    $cliente = Cliente::obtenerPorUsuario($usuarioAuth["id"]);

    if ($cliente === false) {
        $success = false;
        $msg = "No se ha encontrado tu ficha de cliente";
    } else {
        switch ($request["action"] ?? "") {
            case "listar":
                // Devuelve solo las facturas de las citas de los vehículos del cliente que ha iniciado sesión
                $data = Factura::listarPorCliente($cliente["id"]);
                $msg = "Facturas obtenidas correctamente";
                break;

            default:
                $success = false;
                $msg = "Acción no soportada";
        }
    }
} else if ($usuarioAuth["rol"] === "oficina") {
    switch ($request["action"] ?? "") {
        case "listar":
            // Devuelve todas las facturas del taller
            $data = Factura::listar();
            $msg = "Facturas obtenidas correctamente";
            break;

        case "generar":
            $datos = $request["data"];

            // Carga la cita de la BD para comprobar que existe y su estado
            $cita = new Cita((int) $datos["cita_id"]);
            $datosCita = $cita->obtener();

            if ($datosCita === false) {
                $success = false;
                $msg = "No se ha encontrado la cita";
            } else if ($datosCita["estado"] !== "finalizada") {
                // Solo se facturan las reparaciones que el mecánico ya ha terminado
                $success = false;
                $msg = "Solo se puede facturar una cita finalizada";
            } else {
                // Calcula lo que cuestan las horas y los repuestos que ha imputado el mecánico
                $manoObra = $cita->calcularManoObra();
                $repuestos = $cita->calcularRepuestos();

                if ($manoObra === false || $repuestos === false) {
                    $success = false;
                    $msg = "No se han podido calcular los importes";
                } else if ($manoObra + $repuestos == 0) {
                    // No deja crear una factura de 0 euros
                    $success = false;
                    $msg = "La cita no tiene horas ni repuestos que facturar";
                } else {
                    // Crea la factura con su número y calcula el subtotal, el IVA y el total
                    $factura = new Factura(null, Factura::generarNumero(), (int) $datos["cita_id"], $manoObra, $repuestos);
                    $factura->calcularTotales();

                    // insertar() devuelve false si la cita ya tiene factura, porque cita_id no se puede repetir
                    if ($factura->insertar() === false) {
                        $success = false;
                        $msg = "No se ha podido crear la factura (¿la cita ya está facturada?)";
                    } else {
                        $msg = "Factura creada correctamente";
                    }
                }
            }
            break;

        default:
            $success = false;
            $msg = "Acción no soportada";
    }
} else {
    // El resto de roles no pueden entrar
    $success = false;
    $msg = "No tienes permisos para acceder a esta sección";
}

// Devuelve la respuesta con la estructura estándar
$arrSalida = [
    "success" => $success,
    "msg"     => $msg,
    "data"    => $data
];

echo json_encode($arrSalida);
