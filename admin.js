const SERVER_URL = "http://localhost:3000";

document.addEventListener("DOMContentLoaded", () => {
    // Menú
    document.getElementById("menuList").addEventListener("click", showCoupons);
    document.getElementById("menuNew").addEventListener("click", showCreateCoupon);
    document.getElementById("btnLogout").addEventListener("click", logout);

    // Mostrar tabla por defecto
    showCoupons();
});

// -----------------------------------
// Mostrar tabla de cupones
// -----------------------------------
function showCoupons() {
    const contentArea = document.getElementById("contentArea");
    contentArea.innerHTML = "<p>Cargando cupones...</p>";

    fetch(`${SERVER_URL}/api/cupones`)
        .then((res) => res.json())
        .then((data) => {
            if (!Array.isArray(data) || data.length === 0) {
                contentArea.innerHTML = "<p>No hay cupones disponibles.</p>";
                return;
            }

            let html = `<table class="min-w-full border">
                <thead>
                    <tr class="bg-gray-200">
                        <th class="p-2 border">ID</th>
                        <th class="p-2 border">Descripción</th>
                        <th class="p-2 border">Cantidad / Saldo</th>
                        <th class="p-2 border">Saldo Restante</th>
                        <th class="p-2 border">Usado</th>
                        <th class="p-2 border">Acciones</th>
                    </tr>
                </thead>
                <tbody>`;

            data.forEach((c) => {
                html += `<tr class="hover:bg-gray-100">
                    <td class="p-2 border">${c.id_cupon}</td>
                    <td class="p-2 border">${c.descripcion_cupon}</td>
                    <td class="p-2 border">${c.saldo_cupon > 0 ? "Saldo inicial: " + c.saldo_cupon + "€" : c.cantidad_producto}</td>
                    <td class="p-2 border">${c.saldo_cupon > 0 ? c.saldo_restante + "€" : "-"}</td>
                    <td class="p-2 border">${c.usado ? "Sí" : "No"}</td>
                    <td class="p-2 border">
                        <button class="text-blue-600 hover:underline" onclick="useCoupon(${c.id_cupon}, ${c.saldo_cupon})">Validar</button>
                        <button class="text-red-600 hover:underline ml-2" onclick="deleteCoupon(${c.id_cupon})">Eliminar</button>
                    </td>
                </tr>`;
            });

            html += "</tbody></table>";
            contentArea.innerHTML = html;
        })
        .catch((err) => {
            contentArea.innerHTML = `<p class="text-red-500">Error al cargar cupones: ${err.message}</p>`;
        });
}

// -----------------------------------
// Formulario de alta
// -----------------------------------
function showCreateCoupon() {
    const contentArea = document.getElementById("contentArea");
    contentArea.innerHTML = `
        <h3 class="text-xl font-bold mb-4">Crear Nuevo Cupón</h3>
        <input id="newCodigo" type="text" placeholder="Código" />
        <input id="newDescripcion" type="text" placeholder="Descripción" />
        <input id="newCantidad" type="number" placeholder="Cantidad de producto (0 si es saldo)" />
        <input id="newSaldo" type="number" placeholder="Saldo inicial (€)" />
        <button id="saveCouponBtn">Guardar Cupón</button>
        <p id="createError" class="text-red-500 mt-2"></p>
    `;

    document.getElementById("saveCouponBtn").addEventListener("click", () => {
        const codigo = document.getElementById("newCodigo").value.trim();
        const descripcion = document.getElementById("newDescripcion").value.trim();
        const cantidad = parseInt(document.getElementById("newCantidad").value) || 0;
        const saldo = parseFloat(document.getElementById("newSaldo").value) || 0;

        if (!codigo || !descripcion) {
            document.getElementById("createError").textContent = "Código y descripción son obligatorios";
            return;
        }

        fetch(`${SERVER_URL}/api/cupones`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                codigo,
                descripcion,
                cantidad_producto: cantidad,
                saldo_cupon: saldo,
                saldo_restante: saldo
            })
        })
            .then((res) => res.json())
            .then((data) => {
                if (data.error) {
                    document.getElementById("createError").textContent = data.error;
                } else {
                    showCoupons();
                }
            })
            .catch((err) => {
                document.getElementById("createError").textContent = "Error: " + err.message;
            });
    });
}

// -----------------------------------
// Usar cupón
// -----------------------------------
function useCoupon(id, saldo) {
    if (saldo > 0) {
        const cantidad = prompt("Introduce la cantidad de saldo a usar:");
        const cantidadNum = parseFloat(cantidad);
        if (isNaN(cantidadNum) || cantidadNum <= 0) {
            alert("Cantidad inválida");
            return;
        }

        fetch(`${SERVER_URL}/api/cupones/use/${id}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ cantidad: cantidadNum })
        })
            .then((res) => res.json())
            .then((data) => {
                if (data.error) alert(data.error);
                else showCoupons();
            })
            .catch((err) => alert("Error al usar cupón: " + err.message));
    } else {
        if (!confirm("¿Marcar este cupón como usado?")) return;

        fetch(`${SERVER_URL}/api/cupones/use/${id}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ cantidad: 1 })
        })
            .then((res) => res.json())
            .then((data) => {
                if (data.error) alert(data.error);
                else showCoupons();
            })
            .catch((err) => alert("Error al usar cupón: " + err.message));
    }
}

// -----------------------------------
// Eliminar cupón
// -----------------------------------
function deleteCoupon(id) {
    if (!confirm("¿Seguro que quieres eliminar este cupón?")) return;

    fetch(`${SERVER_URL}/api/cupones/${id}`, { method: "DELETE" })
        .then((res) => res.json())
        .then(() => showCoupons())
        .catch((err) => alert("Error al eliminar: " + err.message));
}

// -----------------------------------
function logout() {
    alert("Cerrar sesión");
}
