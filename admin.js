// ========== PUREAXIS CLOTHING - ADMIN PANEL ==========
// JSONBin.io Cloud Database Configuration
const JSONBIN_MASTER_KEY = '$2a$10$ImddOP6ar2t.zDZ76l73TuaBlfAQLbIS4R/MIrbpFQJfBms4tjTce';
const JSONBIN_BIN_ID = '69d4ee4936566621a888ec29';

let products = [];
let editingProductId = null;

// ========== PASSWORD PROTECTION ==========
function checkPassword() {
    const password = document.getElementById('adminPassword').value;
    if (password === 'jame') {
        document.getElementById('loginBox').style.display = 'none';
        document.getElementById('adminContent').style.display = 'block';
        initAdminPanel();
        showMessage('✅ Welcome Admin! Cloud database connected.', 'success');
    } else {
        document.getElementById('loginError').style.display = 'block';
    }
}

function logout() {
    document.getElementById('loginBox').style.display = 'block';
    document.getElementById('adminContent').style.display = 'none';
    document.getElementById('adminPassword').value = '';
    document.getElementById('loginError').style.display = 'none';
    sessionStorage.removeItem('admin_logged_in');
}

// ========== CLOUD DATABASE FUNCTIONS ==========
async function loadProductsFromCloud() {
    try {
        const response = await fetch(`https://api.jsonbin.io/v3/b/${JSONBIN_BIN_ID}/latest`, {
            method: 'GET',
            headers: {
                'X-Master-Key': JSONBIN_MASTER_KEY
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            if (data.record && data.record.products && data.record.products.length > 0) {
                products = data.record.products;
                localStorage.setItem('pureaxis_products', JSON.stringify(products));
                console.log('✅ Loaded from cloud:', products.length, 'products');
                return products;
            }
        }
    } catch (error) {
        console.error('Cloud load failed:', error);
    }
    
    // Fallback to localStorage
    const cached = localStorage.getItem('pureaxis_products');
    if (cached) {
        products = JSON.parse(cached);
        console.log('📦 Loaded from cache:', products.length, 'products');
        return products;
    }
    
    // Default products
    products = getDefaultProducts();
    return products;
}

async function saveProductsToCloud() {
    try {
        const response = await fetch(`https://api.jsonbin.io/v3/b/${JSONBIN_BIN_ID}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'X-Master-Key': JSONBIN_MASTER_KEY
            },
            body: JSON.stringify({ products: products })
        });
        
        if (response.ok) {
            console.log('✅ Saved to cloud! Everyone can see these products.');
            return true;
        }
    } catch (error) {
        console.error('Cloud save failed:', error);
    }
    return false;
}

function getDefaultProducts() {
    return [
        { 
            id: 1, 
            name: "Barcelona Home Jersey 2024", 
            price: 89, 
            category: "home", 
            image: "https://placehold.co/400x500/0066ff/white?text=Barcelona+Home",
            colors: "Red, Blue",
            sizes: "S,M,L,XL",
            stock: "in_stock",
            quantity: 10,
            details: "Official licensed Barcelona home jersey. Breathable fabric, perfect for matches."
        },
        { 
            id: 2, 
            name: "Real Madrid Home Jersey", 
            price: 89, 
            category: "home", 
            image: "https://placehold.co/400x500/ffffff/0066ff?text=Real+Madrid",
            colors: "White, Gold",
            sizes: "S,M,L,XL",
            stock: "in_stock",
            quantity: 15,
            details: "Premium quality Real Madrid jersey. Moisture-wicking technology."
        },
        { 
            id: 3, 
            name: "Man City Away Jersey", 
            price: 79, 
            category: "away", 
            image: "https://placehold.co/400x500/1a472a/ffffff?text=Man+City+Away",
            colors: "Black, Teal",
            sizes: "S,M,L,XL",
            stock: "low_stock",
            quantity: 3,
            details: "Limited edition away jersey. Only few left!"
        },
        { 
            id: 4, 
            name: "Liverpool Training Top", 
            price: 59, 
            category: "training", 
            image: "https://placehold.co/400x500/c41e3a/ffffff?text=Liverpool+Training",
            colors: "Red, White",
            sizes: "S,M,L,XL",
            stock: "in_stock",
            quantity: 20,
            details: "Breathable training wear. Perfect for practice sessions."
        }
    ];
}

// ========== PRODUCT CRUD OPERATIONS ==========
async function saveProduct(product) {
    if (editingProductId) {
        const index = products.findIndex(p => p.id === editingProductId);
        if (index !== -1) {
            products[index] = { ...products[index], ...product, id: editingProductId };
        }
    } else {
        products.push(product);
    }
    
    localStorage.setItem('pureaxis_products', JSON.stringify(products));
    const cloudSuccess = await saveProductsToCloud();
    return cloudSuccess;
}

async function deleteProduct(productId) {
    products = products.filter(p => p.id !== productId);
    localStorage.setItem('pureaxis_products', JSON.stringify(products));
    await saveProductsToCloud();
}

// ========== DISPLAY PRODUCTS TABLE ==========
async function displayProductsTable() {
    const tbody = document.getElementById('productsTableBody');
    if (!tbody) return;
    
    if (products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center;">No products found. Add your first product!</td></tr>';
        return;
    }
    
    tbody.innerHTML = products.map(product => {
        let stockText = '', stockColor = '';
        if (product.stock === 'in_stock') { 
            stockText = 'In Stock'; 
            stockColor = '#00ff88'; 
        } else if (product.stock === 'low_stock') { 
            stockText = 'Low Stock'; 
            stockColor = '#ffaa00'; 
        } else { 
            stockText = 'Out of Stock'; 
            stockColor = '#ff4444'; 
        }
        
        return `
            <tr>
                <td><img src="${escapeHtml(product.image)}" class="product-img" onerror="this.src='https://placehold.co/50x50/0066ff/white?text=Product'" style="width:50px;height:50px;object-fit:cover;border-radius:8px;"></td>
                <td>${product.id}</td>
                <td><strong>${escapeHtml(product.name)}</strong></td>
                <td>$${product.price}</td>
                <td>${product.category}</td>
                <td><span style="background: ${stockColor}; color: #0a0a0a; padding: 4px 8px; border-radius: 20px; font-size: 0.75rem;">${stockText}</span></td>
                <td>${product.quantity} left</td>
                <td class="action-buttons">
                    <button class="edit-btn" onclick="editProduct(${product.id})"><i class="fas fa-edit"></i></button>
                    <button class="delete-btn" onclick="deleteProductHandler(${product.id})"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `;
    }).join('');
}

// ========== DISPLAY ORDERS ==========
async function displayOrders() {
    const container = document.getElementById('ordersList');
    if (!container) return;
    
    const orders = JSON.parse(localStorage.getItem('pureaxis_orders') || '[]');
    
    if (orders.length === 0) {
        container.innerHTML = '<p style="text-align: center; padding: 2rem;">📭 No orders yet.</p>';
        return;
    }
    
    container.innerHTML = orders.map(order => `
        <div class="order-card">
            <div class="order-header">
                <span class="order-id"><i class="fas fa-receipt"></i> ${escapeHtml(order.orderNumber)}</span>
                <span class="order-date"><i class="far fa-calendar-alt"></i> ${escapeHtml(order.date)}</span>
            </div>
            <div class="order-customer">
                <strong><i class="fas fa-user"></i> ${escapeHtml(order.customer?.name || 'Unknown')}</strong><br>
                📞 ${escapeHtml(order.customer?.phone || '')}<br>
                📧 ${escapeHtml(order.customer?.email || '')}<br>
                🚚 ${escapeHtml(order.customer?.delivery_service || 'J&T')}<br>
                📍 ${escapeHtml(order.customer?.city || '')} - ${escapeHtml(order.customer?.branch || '')}
            </div>
            <div class="order-items">
                <strong>Items:</strong><br>
                ${(order.items || []).map(item => `• ${escapeHtml(item.name)} x${item.quantity}`).join('<br>')}
            </div>
            <div class="order-total">
                Total: $${(order.total || 0).toFixed(2)}
            </div>
            <div style="margin-top: 0.5rem;">
                <span class="status-badge" style="background: ${order.payment_verified ? '#00ff88' : '#ffaa00'}; color: #0a0a0a;">
                    ${order.payment_verified ? '✅ Payment Verified' : '⏳ Awaiting Verification'}
                </span>
            </div>
        </div>
    `).join('');
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// ========== FORM HANDLERS ==========
document.addEventListener('DOMContentLoaded', function() {
    const productForm = document.getElementById('productForm');
    if (productForm) {
        productForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const name = document.getElementById('productName').value.trim();
            const price = parseFloat(document.getElementById('productPrice').value);
            const category = document.getElementById('productCategory').value;
            const stock = document.getElementById('productStock').value;
            const quantity = parseInt(document.getElementById('productQuantity').value);
            const colors = document.getElementById('productColors').value.trim();
            const sizes = document.getElementById('productSizes').value.trim();
            const details = document.getElementById('productDetails').value.trim();
            let imageUrl = document.getElementById('productImageUrl').value.trim();
            
            if (!name || isNaN(price)) {
                showMessage('Please fill in product name and price!', 'error');
                return;
            }
            
            if (!imageUrl) {
                imageUrl = `https://placehold.co/400x500/0066ff/white?text=${encodeURIComponent(name)}`;
            }
            
            const product = {
                id: editingProductId || Date.now(),
                name: name,
                price: price,
                stock: stock,
                category: category,
                colors: colors || 'Red, Blue, Black',
                sizes: sizes || 'S,M,L,XL',
                image: imageUrl,
                details: details || '',
                quantity: quantity
            };
            
            const submitBtn = document.getElementById('submitProductBtn');
            const originalText = submitBtn.innerHTML;
            submitBtn.innerHTML = '<span class="loading-spinner"></span> Saving to Cloud...';
            submitBtn.disabled = true;
            
            const success = await saveProduct(product);
            
            if (success) {
                showMessage(`✅ "${name}" saved! ALL visitors can now see this product.`, 'success');
            } else {
                showMessage(`⚠️ Saved locally only. Check your JSONBin connection.`, 'warning');
            }
            
            resetForm();
            await displayProductsTable();
            
            const tabs = document.querySelectorAll('.admin-tab');
            tabs.forEach(tab => tab.classList.remove('active'));
            if (tabs[1]) tabs[1].classList.add('active');
            document.getElementById('addSection').classList.remove('active');
            document.getElementById('manageSection').classList.add('active');
            document.getElementById('ordersSection').classList.remove('active');
            
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        });
    }
});

function editProduct(id) {
    const product = products.find(p => p.id === id);
    if (!product) return;
    
    editingProductId = id;
    
    document.getElementById('productName').value = product.name || '';
    document.getElementById('productPrice').value = product.price || 0;
    document.getElementById('productCategory').value = product.category || 'home';
    document.getElementById('productStock').value = product.stock || 'in_stock';
    document.getElementById('productQuantity').value = product.quantity || 10;
    document.getElementById('productColors').value = product.colors || 'Red, Blue, Black';
    document.getElementById('productSizes').value = product.sizes || 'S,M,L,XL';
    document.getElementById('productDetails').value = product.details || '';
    document.getElementById('productImageUrl').value = product.image || '';
    
    document.getElementById('submitProductBtn').innerHTML = '<i class="fas fa-cloud-upload-alt"></i> Update Product';
    
    const tabs = document.querySelectorAll('.admin-tab');
    tabs.forEach(tab => tab.classList.remove('active'));
    if (tabs[0]) tabs[0].classList.add('active');
    document.getElementById('addSection').classList.add('active');
    document.getElementById('manageSection').classList.remove('active');
    document.getElementById('ordersSection').classList.remove('active');
    
    showMessage(`✏️ Editing "${product.name}". Changes will be visible to ALL visitors.`, 'success');
}

async function deleteProductHandler(id) {
    const product = products.find(p => p.id === id);
    if (!product) return;
    
    if (confirm(`⚠️ Delete "${product.name}"?\n\nThis will remove it for ALL visitors!`)) {
        await deleteProduct(id);
        await displayProductsTable();
        showMessage(`🗑️ "${product.name}" deleted from cloud!`, 'success');
    }
}

function resetForm() {
    document.getElementById('productForm').reset();
    editingProductId = null;
    document.getElementById('productColors').value = 'Red, Blue, Black';
    document.getElementById('productSizes').value = 'S,M,L,XL';
    document.getElementById('productImageUrl').value = '';
    document.getElementById('submitProductBtn').innerHTML = '<i class="fas fa-cloud-upload-alt"></i> Add Product to Cloud';
}

function switchTab(tabName) {
    const tabs = document.querySelectorAll('.admin-tab');
    tabs.forEach(tab => tab.classList.remove('active'));
    
    if (tabName === 'add') {
        if (tabs[0]) tabs[0].classList.add('active');
        document.getElementById('addSection').classList.add('active');
        document.getElementById('manageSection').classList.remove('active');
        document.getElementById('ordersSection').classList.remove('active');
        resetForm();
    } else if (tabName === 'manage') {
        if (tabs[1]) tabs[1].classList.add('active');
        document.getElementById('addSection').classList.remove('active');
        document.getElementById('manageSection').classList.add('active');
        document.getElementById('ordersSection').classList.remove('active');
        displayProductsTable();
    } else if (tabName === 'orders') {
        if (tabs[2]) tabs[2].classList.add('active');
        document.getElementById('addSection').classList.remove('active');
        document.getElementById('manageSection').classList.remove('active');
        document.getElementById('ordersSection').classList.add('active');
        displayOrders();
    }
}

function showMessage(msg, type) {
    const msgDiv = document.getElementById(type === 'success' ? 'successMsg' : 'errorMsg');
    if (msgDiv) {
        msgDiv.textContent = msg;
        msgDiv.style.display = 'block';
        setTimeout(() => { 
            msgDiv.style.display = 'none'; 
        }, 5000);
    } else {
        alert(msg);
    }
}

async function initAdminPanel() {
    await loadProductsFromCloud();
    await displayProductsTable();
    await displayOrders();
    showMessage('🌐 Cloud database connected! Products are shared with ALL visitors.', 'success');
}

// Session management
document.addEventListener('DOMContentLoaded', function() {
    if (sessionStorage.getItem('admin_logged_in') === 'true') {
        const passwordInput = document.getElementById('adminPassword');
        if (passwordInput) {
            passwordInput.value = 'jame';
            checkPassword();
        }
    }
});

// Export functions to global scope
window.checkPassword = checkPassword;
window.logout = logout;
window.switchTab = switchTab;
window.editProduct = editProduct;
window.deleteProductHandler = deleteProductHandler;