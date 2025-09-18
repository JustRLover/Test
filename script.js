// -----------------------------------
// CONFIGURACIÓN DEL SERVIDOR
// -----------------------------------
const SERVER_URL =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
        ? "http://localhost:3000"
        : "http://192.168.1.14:3000";

// -----------------------------------
// VARIABLES GLOBALES
let currentCoupon = null;
let activeInput = "coupon"; // "coupon" o "saldo"
let selectedStore = null;

// -----------------------------------
// MENSAJES
function showError(message) {
    const errorDiv = document.getElementById("errorMessage");
    const errorText = document.getElementById("errorText");
    if (errorDiv && errorText) {
        errorText.textContent = message;
        errorDiv.style.display = "block";
    }
}

function hideError() {
    const errorDiv = document.getElementById("errorMessage");
    if (errorDiv) errorDiv.style.display = "none";
}

function showSuccess(message) {
    let successDiv = document.getElementById("successMessage");
    if (!successDiv) {
        successDiv = document.createElement("div");
        successDiv.id = "successMessage";
        successDiv.className = "success-message";
        document.querySelector(".container").prepend(successDiv);
    }
    successDiv.textContent = message;
    successDiv.style.display = "block";
    setTimeout(() => {
        successDiv.style.display = "none";
    }, 3000);
}

// -----------------------------------
// RESET CUPÓN
function clearCouponResult() {
    hideError();
    hideUsedMessage();
    hideStoresButtons();

    // Limpiar info
    document.getElementById("description").textContent = "";
    document.getElementById("quantity").textContent = "";
    document.getElementById("quantityLabel").textContent = "";
    document.getElementById("movimientos").innerHTML = "";

    // Reset inputs
    document.getElementById("couponInput").value = "";
    if (document.getElementById("saldoInput")) document.getElementById("saldoInput").value = "";
    if (document.getElementById("saldoInputContainer"))
        document.getElementById("saldoInputContainer").style.display = "none";

    document.getElementById("couponInput").style.display = "inline-block";
    document.getElementById("validateCouponBtn").style.display = "inline-block";
    if (document.getElementById("descontarBtn")) document.getElementById("descontarBtn").style.display = "none";

    // Ocultar botón CANCELAR
    const cancelBtn = document.getElementById("storeCancelBtn");
    if (cancelBtn) cancelBtn.style.display = "none";

    // Ocultar mensaje de descuento
    const discountDiv = document.getElementById("discountMessage");
    if (discountDiv) discountDiv.style.display = "none";

    document.querySelector(".container h1").textContent = "TPV - Ingreso de Cupón";

    currentCoupon = null;
    activeInput = "coupon";
    selectedStore = null;
}

// -----------------------------------
// TECLADO NUMÉRICO
function appendNumber(num) {
    const input =
        activeInput === "coupon" ? document.getElementById("couponInput") : document.getElementById("saldoInput");
    if (num === "." && input.value.includes(".")) return; // evitar múltiples puntos
    input.value += num;
}

function deleteLastNumber() {
    const input =
        activeInput === "coupon" ? document.getElementById("couponInput") : document.getElementById("saldoInput");
    input.value = input.value.slice(0, -1);
}

function clearInput() {
    const input =
        activeInput === "coupon" ? document.getElementById("couponInput") : document.getElementById("saldoInput");
    input.value = "";
}

document.querySelectorAll(".num-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
        const val = btn.textContent;
        if (val === "C") clearInput();
        else if (val === "⌫") deleteLastNumber();
        else appendNumber(val);
    });
});

// -----------------------------------
// VALIDAR CUPÓN
function validateCoupon() {
    hideError();

    const inputValue = document.getElementById("couponInput").value.trim();
    if (!inputValue) return showError("Por favor, ingresa un código de cupón válido.");

    const id = Number(inputValue);
    if (isNaN(id) || id <= 0) return showError("Por favor, ingresa un código de cupón válido.");

    fetch(`${SERVER_URL}/api/cupones/${id}`)
        .then((res) => res.json())
        .then((coupon) => {
            if (coupon.error) throw new Error(coupon.error);
            currentCoupon = coupon;

            updateMovimientos(coupon.movimientos || []);

            const esSaldo = coupon.saldo_cupon > 0;
            const usado = coupon.usado || (esSaldo && Number(coupon.saldo_restante) <= 0);

            if (usado) {
                const ultimaFecha = coupon.movimientos?.length
                    ? new Date(coupon.movimientos[0].fecha_movimiento).toLocaleString()
                    : "-";
                document.getElementById("description").textContent =
                    `El cupón ya fue utilizado (última: ${ultimaFecha})`;
                document.getElementById("quantityLabel").textContent = "";
                document.getElementById("quantity").textContent = "";
                hideStoresButtons();
            } else {
                document.getElementById("description").textContent = coupon.descripcion_cupon;
                if (esSaldo) {
                    const saldoRestante = Number(coupon.saldo_restante) || 0;
                    document.getElementById("quantityLabel").textContent = "Saldo restante:";
                    document.getElementById("quantity").textContent = `${saldoRestante.toFixed(2)} €`;
                } else {
                    document.getElementById("quantityLabel").textContent = "Cantidad:";
                    document.getElementById("quantity").textContent = coupon.cantidad_producto;
                }
                showStoresButtons(coupon);
            }

            document.getElementById("couponResult").style.display = "block";
        })
        .catch((err) => showError(err.message || "Error al validar el cupón"));
}

// -----------------------------------
// MOVIMIENTOS
function updateMovimientos(movimientos) {
    const movimientosDiv = document.getElementById("movimientos");
    movimientosDiv.innerHTML = "";
    if (movimientos.length > 0) {
        const ul = document.createElement("ul");
        ul.style.paddingLeft = "15px";
        movimientos.forEach((mov) => {
            const fecha = new Date(mov.fecha_movimiento).toLocaleString();
            liText = `${fecha} - ${mov.tienda} - ${Number(mov.cantidad_usada).toFixed(2)} €`;
            const li = document.createElement("li");
            li.textContent = liText;
            ul.appendChild(li);
        });
        movimientosDiv.appendChild(ul);
    }
}

// -----------------------------------
// CUPÓN USADO
function hideUsedMessage() {
    const msg = document.getElementById("usedMessage");
    if (msg) msg.remove();
}

// -----------------------------------
// BOTONES DE TIENDAS
function showStoresButtons(coupon) {
    const storesDiv = document.getElementById("storesButtons");
    storesDiv.innerHTML = "";
    storesDiv.style.display = "grid";
    storesDiv.style.gridTemplateColumns = "1fr 1fr";
    storesDiv.style.gap = "10px";

    const esSaldo = coupon.saldo_cupon > 0;
    const stores = ["Jose del Hierro", "Gavia", "Plenilunio", "Alcalá"];

    stores.forEach((store) => {
        const btn = document.createElement("button");
        btn.textContent = esSaldo ? `DESCONTAR EN ${store.toUpperCase()}` : store.toUpperCase();
        btn.className = "store-btn";
        btn.style.padding = "6px 10px";
        btn.style.fontSize = "0.9em";
        btn.style.width = "80%";
        btn.style.backgroundColor = "transparent";
        btn.style.border = "2px solid #4caf50";
        btn.style.color = "#4caf50";
        btn.style.textTransform = "uppercase";
        btn.style.fontWeight = "bold";
        btn.style.cursor = "pointer";

        btn.onclick = () => {
            document.querySelector(".container h1").textContent = `TPV - ${store}`;
            selectedStore = store;
            document.getElementById("couponInput").style.display = "none";
            document.getElementById("validateCouponBtn").style.display = "none";

            if (esSaldo) {
                document.getElementById("saldoInputContainer").style.display = "inline-block";
                document.getElementById("descontarBtn").style.display = "inline-block";

                // Botón CANCELAR debajo de tiendas
                let cancelBtn = document.getElementById("storeCancelBtn");
                if (!cancelBtn) {
                    cancelBtn = document.createElement("button");
                    cancelBtn.id = "storeCancelBtn";
                    cancelBtn.className = "btn";
                    cancelBtn.textContent = "CANCELAR";
                    cancelBtn.style.marginTop = "10px";
                    cancelBtn.onclick = () => clearCouponResult();
                    storesDiv.parentNode.appendChild(cancelBtn);
                } else {
                    cancelBtn.style.display = "inline-block";
                }

                activeInput = "saldo";
            }

            hideStoresButtons(false);
        };
        storesDiv.appendChild(btn);
    });
}

// -----------------------------------
// OCULTAR BOTONES DE TIENDAS
function hideStoresButtons(hideAll = true) {
    const storesDiv = document.getElementById("storesButtons");
    if (!hideAll) {
        Array.from(storesDiv.children).forEach((btn) => (btn.style.display = "none"));
        return;
    }
    storesDiv.style.display = "none";
    const cancelBtn = document.getElementById("storeCancelBtn");
    if (cancelBtn) cancelBtn.style.display = "none";

    const discountDiv = document.getElementById("discountMessage");
    if (discountDiv) discountDiv.style.display = "none";
}

// -----------------------------------
// INPUT CUPÓN - LIMPIEZA AUTOMÁTICA
document.getElementById("couponInput").addEventListener("input", () => {
    if (currentCoupon) clearCouponResult();
});

// -----------------------------------
// DESCONTAR SALDO
document.getElementById("descontarBtn")?.addEventListener("click", () => {
    hideError();

    const input = document.getElementById("saldoInput");
    let cantidad = parseFloat(input.value);
    if (isNaN(cantidad) || cantidad <= 0) return showError("Introduce una cantidad válida.");
    if (!currentCoupon || cantidad > Number(currentCoupon.saldo_restante))
        return showError("La cantidad a descontar no puede exceder el saldo restante.");

    const url = `${SERVER_URL}/api/cupones/use/${currentCoupon.id_cupon}`;
    console.log("👉 POST a:", url);

    fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            tienda: selectedStore,
            cantidad: cantidad
        })
    })
        .then((res) => {
            if (!res.ok) throw new Error(`Error HTTP ${res.status}`);
            return res.json();
        })
        .then((data) => {
            if (data.error) return showError(data.error);

            currentCoupon.saldo_restante = Number(data.saldo_restante) || 0;
            currentCoupon.usado = data.usado;

            let storesContainer = document.getElementById("storesButtons").parentNode;
            let messageDiv = document.getElementById("discountMessage");
            if (!messageDiv) {
                messageDiv = document.createElement("div");
                messageDiv.id = "discountMessage";
                messageDiv.style.marginTop = "10px";
                messageDiv.style.color = "#2e7d32";
                messageDiv.style.fontWeight = "bold";
                storesContainer.appendChild(messageDiv);
            }
            messageDiv.textContent = `Se han descontado ${cantidad.toFixed(2)} € en ${selectedStore}.`;
            messageDiv.style.display = "block";

            input.value = "";

            validateCoupon();
        })
        .catch((err) => {
            console.error("❌ Error en fetch:", err);
            showError("Error al actualizar el cupón: " + err.message);
        });
});
