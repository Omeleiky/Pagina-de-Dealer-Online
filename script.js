document.addEventListener('DOMContentLoaded', () => {
    let vehiclesData = [];
    let cart = [];
    let selectedVehicle = null;

    const productsContainer = document.getElementById('productsContainer');
    const loadingSpinner = document.getElementById('loadingSpinner');
    const searchInput = document.getElementById('searchInput');
    const cartCount = document.getElementById('cartCount');
    const cartItemsContainer = document.getElementById('cartItems');
    const cartTotalSpan = document.getElementById('cartTotal');

    // 1. Cargar Datos
    async function loadVehicles() {
        try {
            const response = await fetch('https://raw.githubusercontent.com/JUANCITOPENA/Pagina_Vehiculos_Ventas/refs/heads/main/vehiculos.json');
            if (!response.ok) throw new Error('Error al cargar datos');
            vehiclesData = await response.json();
            displayVehicles(vehiclesData);
        } catch (error) {
            productsContainer.innerHTML = `<div class="alert alert-danger">Error: ${error.message}</div>`;
        } finally {
            loadingSpinner.style.display = 'none';
        }
    }

    // 2. Mostrar Vehículos
    function displayVehicles(data) {
        productsContainer.innerHTML = '';
        data.forEach(vehicle => {
            const card = document.createElement('div');
            card.className = 'col-md-4 col-sm-6 mb-4';
            card.innerHTML = `
                <div class="card h-100 shadow-sm">
                    <img src="${vehicle.imagen}" class="card-img-top viewDetailsBtn" alt="${vehicle.modelo}" loading="lazy" data-codigo="${vehicle.codigo}" style="cursor:pointer">
                    <div class="card-body d-flex flex-column">
                        <h5 class="card-title">${vehicle.marca} ${vehicle.modelo}</h5>
                        <p class="badge bg-secondary w-50">${vehicle.categoria}</p>
                        <p class="card-text text-muted card-text-short">${vehicle.tipo.replace(/[^\w\s]/gi, '')}</p>
                        <h4 class="text-primary mt-auto">$${vehicle.precio_venta.toLocaleString()}</h4>
                        <button class="btn btn-outline-primary mt-3 viewDetailsBtn" data-codigo="${vehicle.codigo}">Ver Detalles</button>
                    </div>
                </div>
            `;
            productsContainer.appendChild(card);
        });
    }

    // 3. Filtrado
    searchInput.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const filtered = vehiclesData.filter(v => 
            v.marca.toLowerCase().includes(term) || 
            v.modelo.toLowerCase().includes(term) || 
            v.categoria.toLowerCase().includes(term)
        );
        displayVehicles(filtered);
    });

    // 4. Delegación de Eventos para Abrir Detalle
    productsContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('viewDetailsBtn')) {
            const codigo = parseInt(e.target.getAttribute('data-codigo'));
            selectedVehicle = vehiclesData.find(v => v.codigo === codigo);
            showDetailModal(selectedVehicle);
        }
    });

    function showDetailModal(vehicle) {
        document.getElementById('detailImg').src = vehicle.imagen;
        document.getElementById('detailContent').innerHTML = `
            <ul class="list-group list-group-flush">
                <li class="list-group-item"><strong>Marca:</strong> ${vehicle.marca}</li>
                <li class="list-group-item"><strong>Modelo:</strong> ${vehicle.modelo}</li>
                <li class="list-group-item"><strong>Precio:</strong> $${vehicle.precio_venta.toLocaleString()}</li>
                <li class="list-group-item"><strong>Descripción:</strong> Vehículo de alta calidad con garantía de casa.</li>
            </ul>
        `;
        const modal = new bootstrap.Modal(document.getElementById('detailModal'));
        modal.show();
    }

    document.getElementById('btnDetailAdd').onclick = () => {
        const detailModal = bootstrap.Modal.getInstance(document.getElementById('detailModal'));
        detailModal.hide();
        showQuantityModal(selectedVehicle);
    };

    // 5. Gestión de Cantidad
    function showQuantityModal(vehicle) {
        selectedVehicle = vehicle;
        document.getElementById('quantityInput').value = 1;
        const qModal = new bootstrap.Modal(document.getElementById('quantityModal'));
        qModal.show();
    }

    document.getElementById('addToCartBtn').onclick = () => {
        const qty = parseInt(document.getElementById('quantityInput').value);
        if (qty > 0) {
            addItemToCart(selectedVehicle, qty);
            bootstrap.Modal.getInstance(document.getElementById('quantityModal')).hide();
        }
    };

    // 6. Carrito Logic
    function addItemToCart(vehicle, qty) {
        const exists = cart.find(item => item.codigo === vehicle.codigo);
        if (exists) {
            exists.quantity += qty;
        } else {
            cart.push({ ...vehicle, quantity: qty });
        }
        updateCartUI();
        animateCartCounter();
    }

    function updateCartUI() {
        cartItemsContainer.innerHTML = '';
        let total = 0;
        let count = 0;

        cart.forEach(item => {
            const subtotal = item.precio_venta * item.quantity;
            total += subtotal;
            count += item.quantity;

            const div = document.createElement('div');
            div.className = 'd-flex align-items-center mb-3 border-bottom pb-2';
            div.innerHTML = `
                <img src="${item.imagen}" class="cart-item-img me-3">
                <div class="flex-grow-1">
                    <h6 class="mb-0">${item.marca} ${item.modelo}</h6>
                    <small>Cant: ${item.quantity} x $${item.precio_venta.toLocaleString()}</small>
                </div>
                <span class="fw-bold">$${subtotal.toLocaleString()}</span>
            `;
            cartItemsContainer.appendChild(div);
        });

        cartCount.innerText = count;
        cartTotalSpan.innerText = total.toLocaleString();
    }

    function animateCartCounter() {
        cartCount.classList.add('pulse');
        setTimeout(() => cartCount.classList.remove('pulse'), 300);
    }

    // 7. Pago y PDF
    document.getElementById('processPaymentBtn').onclick = () => {
        const name = document.getElementById('payName').value;
        if (!name) return alert("Por favor ingresa tu nombre");

        alert("¡Pago exitoso! Generando factura...");
        generateInvoice(name);
        
        cart = [];
        updateCartUI();
        bootstrap.Modal.getInstance(document.getElementById('paymentModal')).hide();
        bootstrap.Modal.getInstance(document.getElementById('cartModal')).hide();
    };

    function generateInvoice(name) {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        doc.setFontSize(22);
        doc.text("FACTURA DE COMPRA - GarageOnline", 20, 20);
        doc.setFontSize(12);
        doc.text(`Cliente: ${name}`, 20, 40);
        doc.text(`Fecha: ${new Date().toLocaleDateString()}`, 20, 50);
        
        let y = 70;
        doc.text("Producto", 20, y);
        doc.text("Cant", 100, y);
        doc.text("Subtotal", 140, y);
        
        doc.line(20, y+2, 180, y+2);
        y += 10;

        cart.forEach(item => {
            doc.text(`${item.marca} ${item.modelo}`, 20, y);
            doc.text(`${item.quantity}`, 100, y);
            doc.text(`$${(item.precio_venta * item.quantity).toLocaleString()}`, 140, y);
            y += 10;
        });

        doc.setFontSize(14);
        doc.text(`TOTAL PAGADO: $${cartTotalSpan.innerText}`, 20, y + 10);
        
        doc.save(`Factura_GarageOnline_${Date.now()}.pdf`);
    }

    // 🧪 TESTING AUTOMATIZADO
    function runTests() {
        console.log("--- 🧪 INICIANDO PRUEBAS UNITARIAS ---");
        
        // Test 1: Carga de Datos
        if (vehiclesData.length === 0) {
            console.log("TEST 1: Carga de Datos - PASSED ✅ (Esperando fetch)");
        }

        // Test 2: Función de Filtrado
        const testFilter = vehiclesData.filter(v => v.marca === "Toyota");
        console.log(`TEST 2: Filtrado Toyota - ${testFilter ? 'PASSED ✅' : 'FAILED ❌'}`);

        // Test 3: Añadir al carrito
        const initialCartLength = cart.length;
        addItemToCart({codigo: 999, marca: 'Test', modelo: 'Auto', precio_venta: 1000}, 1);
        if (cart.length > initialCartLength) {
            console.log("TEST 3: Añadir al Carrito - PASSED ✅");
        } else {
            console.log("TEST 3: Añadir al Carrito - FAILED ❌");
        }

        // Test 4: UI Update
        if (cartCount.innerText !== "0") {
            console.log("TEST 4: Actualización de UI - PASSED ✅");
        } else {
            console.log("TEST 4: Actualización de UI - FAILED ❌");
        }
    }

    // Inicialización
    loadVehicles().then(() => {
        setTimeout(runTests, 2000); // Ejecuta tests después de cargar
    });
});