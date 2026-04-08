// ========== PUREAXIS CLOTHING - COMPLETE SCRIPT ==========
// Version: 10.0 with Fixed Order Confirmation

// ========== JSONBin.io Cloud Database Configuration ==========
const JSONBIN_ACCESS_KEY = '$2a$10$YzKzs6LTXBZ6CGAxzfbiYusmeZu8u7wJy5O8QKrpO4wi1SFKK/N2i';
const JSONBIN_BIN_ID = '69d4ee4936566621a888ec29';

// ========== TELEGRAM BOT CONFIGURATION ==========
// ⚠️ REPLACE WITH YOUR NEW BOT TOKEN
const TELEGRAM_BOT_TOKEN = '8626836578:AAEi8K8agOOLeMkV_CHuVhlFvGP1IQ8hpLs';  // <-- PASTE YOUR NEW TOKEN HERE
const TELEGRAM_CHAT_ID = '7458534293';

// ========== GLOBAL VARIABLES ==========
let products = [];
let cart = [];
let currentFilter = 'all';
let currentSearch = '';
let receiptDataUrl = null;
let selectedDelivery = '';
let deliveryFee = 0;
let productsLoaded = false;
let currentLoadingProgress = 0;

// ========== MODAL VARIABLES ==========
let currentModalProduct = null;
let selectedModalSize = null;
let selectedModalColor = null;
let modalQuantity = 1;

// ========== ORDER STATUS ANIMATION VARIABLES ==========
let orderStatusOverlay = null;
let orderStatusTimeout = null;
let orderRetryCallback = null;

// ========== FULL SCREEN LOADER VARIABLES ==========
let fullscreenLoader = null;
let orderPageContent = null;

// ========== TELEGRAM NOTIFICATION FUNCTIONS ==========
async function sendTelegramNotification(order) {
    console.log('📤 Sending Telegram notification...', order);
    
    // Format order items
    const itemsList = order.items.map(item => 
        `• ${item.name} (Size: ${item.size}, Color: ${item.color}) x${item.quantity} - $${item.subtotal}`
    ).join('\n');
    
    // Create message
    const message = `
🛍️ NEW ORDER RECEIVED!
━━━━━━━━━━━━━━━━━━━━━━━

📦 Order Number: ${order.orderNumber}
👤 Customer: ${order.customer.name}
📞 Phone: ${order.customer.phone}
📧 Email: ${order.customer.email}
🚚 Delivery: ${order.customer.delivery_service}
📍 Location: ${order.customer.city} - ${order.customer.branch}

🛒 ITEMS ORDERED:
${itemsList}

━━━━━━━━━━━━━━━━━━━━━━━
💰 Subtotal: $${order.subtotal}
🚚 Delivery Fee: $${order.delivery_fee}
💳 TOTAL: $${order.total}
━━━━━━━━━━━━━━━━━━━━━━━
⏰ Time: ${order.date}
    `;
    
    // Send message to Telegram
    try {
        const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                chat_id: TELEGRAM_CHAT_ID,
                text: message,
                parse_mode: 'HTML'
            })
        });
        
        const result = await response.json();
        
        if (result.ok) {
            console.log('✅ Telegram notification sent successfully');
            
            // If receipt image exists, send it too
            if (order.receipt && order.receipt.startsWith('data:image')) {
                await sendReceiptImage(order.receipt, order.orderNumber);
            }
            
            return true;
        } else {
            console.error('❌ Failed to send Telegram notification:', result);
            return false;
        }
    } catch (error) {
        console.error('❌ Telegram API error:', error);
        return false;
    }
}

async function sendReceiptImage(receiptDataUrl, orderNumber) {
    try {
        const response = await fetch(receiptDataUrl);
        const blob = await response.blob();
        
        const formData = new FormData();
        formData.append('chat_id', TELEGRAM_CHAT_ID);
        formData.append('photo', blob, `receipt_${orderNumber}.jpg`);
        formData.append('caption', `📸 Payment Receipt for Order #${orderNumber}`);
        
        const telegramResponse = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendPhoto`, {
            method: 'POST',
            body: formData
        });
        
        const result = await telegramResponse.json();
        
        if (result.ok) {
            console.log('✅ Receipt image sent to Telegram');
        } else {
            console.error('❌ Failed to send receipt image:', result);
        }
    } catch (error) {
        console.error('❌ Error sending receipt image:', error);
    }
}

// ========== CLOUD DATABASE FUNCTIONS ==========
async function loadProductsFromCloud() {
    try {
        const response = await fetch(`https://api.jsonbin.io/v3/b/${JSONBIN_BIN_ID}/latest`, {
            method: 'GET',
            headers: {
                'X-Access-Key': JSONBIN_ACCESS_KEY
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            
            if (data.record && data.record.products && data.record.products.length > 0) {
                const cloudProducts = data.record.products;
                localStorage.setItem('pureaxis_products', JSON.stringify(cloudProducts));
                console.log('✅ Products loaded from cloud:', cloudProducts.length);
                return cloudProducts;
            }
        }
    } catch (error) {
        console.warn('⚠️ Could not load from cloud, using cache:', error);
    }
    
    const saved = localStorage.getItem('pureaxis_products');
    if (saved && JSON.parse(saved).length > 0) {
        console.log('📦 Products loaded from cache');
        return JSON.parse(saved);
    }
    
    console.log('📦 Using default products');
    return getDefaultProducts();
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
            details: "Official licensed Barcelona home jersey. Breathable fabric."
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
            details: "Premium quality Real Madrid jersey."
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
            details: "Limited edition away jersey."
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
            details: "Breathable training wear."
        }
    ];
}

// ========== LOAD DATA WITH SKELETON LOADER ==========
async function loadDataWithSkeleton() {
    const productsContainerId = document.getElementById('featuredProducts') ? 'featuredProducts' : 'allProductsGrid';
    
    if (productsContainerId && typeof showSkeletonLoader === 'function') {
        showSkeletonLoader(productsContainerId, retryLoadProductsSkeleton);
    }
    
    await loadProductsFromCloudWithProgress();
}

async function loadProductsFromCloudWithProgress() {
    let progress = 0;
    const progressInterval = setInterval(() => {
        if (progress < 90 && !productsLoaded) {
            progress += Math.random() * 10;
            if (progress > 90) progress = 90;
            currentLoadingProgress = progress;
            if (typeof updateSkeletonProgress === 'function') {
                updateSkeletonProgress(Math.floor(progress));
            }
        }
    }, 200);
    
    try {
        const response = await fetch(`https://api.jsonbin.io/v3/b/${JSONBIN_BIN_ID}/latest`, {
            method: 'GET',
            headers: {
                'X-Access-Key': JSONBIN_ACCESS_KEY
            }
        });
        
        clearInterval(progressInterval);
        
        if (response.ok) {
            const data = await response.json();
            if (data.record && data.record.products && data.record.products.length > 0) {
                products = data.record.products;
                localStorage.setItem('pureaxis_products', JSON.stringify(products));
                console.log('✅ Products loaded from cloud:', products.length);
                currentLoadingProgress = 100;
                productsLoaded = true;
                if (typeof updateSkeletonProgress === 'function') {
                    updateSkeletonProgress(100);
                }
                setTimeout(() => {
                    displayProductsAfterLoad();
                }, 300);
                return products;
            }
        }
        throw new Error('Cloud load failed');
    } catch (error) {
        clearInterval(progressInterval);
        console.warn('⚠️ Cloud load failed, using cache:', error);
        
        const saved = localStorage.getItem('pureaxis_products');
        if (saved && JSON.parse(saved).length > 0) {
            products = JSON.parse(saved);
            console.log('📦 Products loaded from cache');
            currentLoadingProgress = 100;
            productsLoaded = true;
            if (typeof updateSkeletonProgress === 'function') {
                updateSkeletonProgress(100);
            }
            setTimeout(() => {
                displayProductsAfterLoad();
            }, 300);
            return products;
        }
        
        products = getDefaultProducts();
        currentLoadingProgress = 100;
        productsLoaded = true;
        if (typeof updateSkeletonProgress === 'function') {
            updateSkeletonProgress(100);
        }
        setTimeout(() => {
            displayProductsAfterLoad();
        }, 300);
        return products;
    }
}

async function displayProductsAfterLoad() {
    if (typeof hideSkeletonAndShowProducts === 'function') {
        hideSkeletonAndShowProducts();
    }
    
    if (document.getElementById('featuredProducts')) {
        displayProducts('featuredProducts', 'all', '');
    }
    if (document.getElementById('allProductsGrid')) {
        displayProducts('allProductsGrid', currentFilter, currentSearch);
    }
    
    updateCartBadge();
    
    setTimeout(() => {
        animateProductsStaggered();
    }, 100);
}

async function retryLoadProductsSkeleton() {
    console.log('🔄 Retrying product load...');
    productsLoaded = false;
    currentLoadingProgress = 0;
    
    if (typeof updateSkeletonProgress === 'function') {
        updateSkeletonProgress(0);
    }
    
    await loadProductsFromCloudWithProgress();
}

async function loadData() {
    products = await loadProductsFromCloud();
    
    const savedCart = localStorage.getItem('pureaxis_cart');
    if (savedCart) {
        try {
            cart = JSON.parse(savedCart);
            console.log('✅ Cart loaded:', cart.length, 'items');
        } catch(e) {
            cart = [];
        }
    } else {
        cart = [];
    }
    
    updateCartBadge();
}

function saveCart() {
    localStorage.setItem('pureaxis_cart', JSON.stringify(cart));
    updateCartBadge();
}

function updateCartBadge() {
    const count = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
    const badges = document.querySelectorAll('#navCartCount');
    badges.forEach(badge => {
        if (badge) badge.textContent = count;
    });
}

// ========== STAGGERED PRODUCT ANIMATION ==========
function animateProductsStaggered() {
    const productCards = document.querySelectorAll('.product-card');
    
    if (productCards.length === 0) return;
    
    productCards.forEach(card => {
        card.classList.remove('animate-in');
    });
    
    void document.body.offsetHeight;
    
    productCards.forEach((card, index) => {
        setTimeout(() => {
            card.classList.add('animate-in');
        }, index * 40);
    });
}

// ========== CONTACT SECTION SCROLL ANIMATION ==========
function initContactSectionAnimation() {
    const contactSection = document.querySelector('.contact-preview-section');
    if (!contactSection) return;
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-in');
                observer.unobserve(entry.target);
            }
        });
    }, { 
        threshold: 0.2,
        rootMargin: '0px 0px -50px 0px'
    });
    
    observer.observe(contactSection);
}

// ========== DEVELOPER SECTION SCROLL ANIMATION ==========
function initDeveloperSectionAnimation() {
    const developerSection = document.getElementById('developerSection');
    if (!developerSection) return;
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-in');
                observer.unobserve(entry.target);
            }
        });
    }, { 
        threshold: 0.2,
        rootMargin: '0px 0px -50px 0px'
    });
    
    observer.observe(developerSection);
}

// ========== FULL SCREEN BRAND LOADER FOR VIEW ORDER PAGE ==========
function showFullScreenLoader() {
    fullscreenLoader = document.getElementById('fullscreenLoader');
    orderPageContent = document.getElementById('orderPageContent');
    
    if (fullscreenLoader) {
        fullscreenLoader.classList.remove('hide');
    }
    if (orderPageContent) {
        orderPageContent.classList.remove('visible');
    }
}

function hideFullScreenLoader() {
    if (fullscreenLoader) {
        fullscreenLoader.classList.add('hide');
    }
    if (orderPageContent) {
        orderPageContent.classList.add('visible');
    }
    
    setTimeout(() => {
        if (fullscreenLoader && fullscreenLoader.parentNode) {
            fullscreenLoader.style.display = 'none';
        }
    }, 500);
}

async function initOrderPageWithLoader() {
    showFullScreenLoader();
    
    const savedCart = localStorage.getItem('pureaxis_cart');
    let cartData = [];
    
    if (savedCart) {
        try {
            cartData = JSON.parse(savedCart);
        } catch(e) {
            cartData = [];
        }
    }
    
    if (cartData.length === 0) {
        hideFullScreenLoader();
        
        const container = document.getElementById('cartItemsList');
        if (container) {
            container.innerHTML = '<p style="text-align: center; padding: 2rem;">Your cart is empty. <a href="jersey.html" style="color: #0066ff;">Shop now</a></p>';
        }
        document.getElementById('subtotal').textContent = '$0';
        document.getElementById('deliveryFee').textContent = '$0';
        document.getElementById('total').textContent = '$0';
        if (typeof updatePaymentTotal === 'function') updatePaymentTotal();
        return;
    }
    
    cart = cartData;
    if (typeof updateCartBadge === 'function') updateCartBadge();
    
    const container = document.getElementById('cartItemsList');
    if (container) {
        container.innerHTML = cart.map(item => `
            <div class="cart-item">
                <div>
                    <strong>${escapeHtml(item.name)}</strong><br>
                    $${item.price} x ${item.quantity}
                    <div style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 5px;">
                        Size: ${item.selectedSize || 'M'} | Color: ${item.selectedColor || 'Default'}
                    </div>
                </div>
                <div>
                    <button onclick="updateQuantity(${item.id}, -1)">-</button>
                    <span style="margin: 0 10px;">${item.quantity}</span>
                    <button onclick="updateQuantity(${item.id}, 1)">+</button>
                    <button onclick="removeFromCart(${item.id})" style="background: #ff4444;">Remove</button>
                </div>
            </div>
        `).join('');
        
        const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const deliveryFeeValue = typeof getSelectedDeliveryFee === 'function' ? getSelectedDeliveryFee() : 0;
        const total = subtotal + deliveryFeeValue;
        
        document.getElementById('subtotal').textContent = `$${subtotal}`;
        document.getElementById('deliveryFee').textContent = `$${deliveryFeeValue}`;
        document.getElementById('total').textContent = `$${total}`;
    }
    
    if (typeof updatePaymentTotal === 'function') updatePaymentTotal();
    
    setTimeout(() => {
        hideFullScreenLoader();
    }, 100);
}

// ========== DISPLAY PRODUCTS ==========
function displayProducts(containerId, filter = 'all', search = '') {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    let filtered = products;
    
    if (filter !== 'all') {
        filtered = filtered.filter(p => p.category === filter);
    }
    
    if (search) {
        filtered = filtered.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
    }
    
    if (filtered.length === 0) {
        container.innerHTML = '<p style="text-align: center; padding: 3rem;">No products found 😢</p>';
        return;
    }
    
    container.innerHTML = filtered.map(product => {
        let stockText = '';
        let stockClass = '';
        let disabled = '';
        
        if (product.stock === 'in_stock') {
            stockText = `✅ In Stock (${product.quantity} left)`;
            stockClass = 'in-stock';
        } else if (product.stock === 'low_stock') {
            stockText = `⚠️ Low Stock (${product.quantity} left)`;
            stockClass = 'low-stock';
        } else {
            stockText = '❌ Out of Stock';
            stockClass = 'out-of-stock';
            disabled = 'disabled';
        }
        
        return `
            <div class="product-card" data-id="${product.id}" style="cursor: pointer;">
                <img src="${product.image}" alt="${product.name}" class="product-image" onerror="this.src='https://placehold.co/400x500/0066ff/white?text=Product'">
                <div class="product-info">
                    <h3 class="product-title">${escapeHtml(product.name)}</h3>
                    <div class="product-price">$${product.price}</div>
                    <div class="stock-badge ${stockClass}">${stockText}</div>
                    <p style="font-size: 0.85rem; color: var(--text-secondary); margin: 0.5rem 0;">🎨 Colors: ${product.colors}</p>
                    <p style="font-size: 0.85rem; color: var(--text-secondary); margin: 0.5rem 0;">📏 Sizes: ${product.sizes}</p>
                    <button class="add-to-cart-btn" onclick="event.stopPropagation(); addToCart(${product.id})" ${disabled}>
                        ${product.stock === 'out_of_stock' ? 'Out of Stock' : 'Add to Cart 🛒'}
                    </button>
                </div>
            </div>
        `;
    }).join('');
    
    makeProductCardsClickable();
    
    setTimeout(() => {
        animateProductsStaggered();
    }, 50);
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

function makeProductCardsClickable() {
    const productCards = document.querySelectorAll('.product-card');
    productCards.forEach(card => {
        card.addEventListener('click', function(e) {
            if (e.target.classList.contains('add-to-cart-btn')) return;
            const productId = parseInt(this.getAttribute('data-id'));
            if (productId) {
                openProductModal(productId);
            }
        });
    });
}

// ========== ADD TO CART ==========
function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    
    if (!product) {
        showCuteNotification('😢 Product not found!', 'error');
        return;
    }
    
    if (product.stock === 'out_of_stock') {
        showCuteNotification(`❤️ Sorry, ${product.name} is out of stock!`, 'error');
        return;
    }
    
    const existing = cart.find(item => item.id === productId);
    
    if (existing) {
        if (existing.quantity < product.quantity) {
            existing.quantity++;
            showCuteNotification(`❤️ Added another ${product.name} to cart! 🛒`, 'success');
        } else {
            showCuteNotification(`❤️ Only ${product.quantity} left in stock!`, 'warning');
            return;
        }
    } else {
        const sizesArray = product.sizes.split(',').map(s => s.trim());
        const colorsArray = product.colors.split(',').map(c => c.trim());
        
        cart.push({ 
            ...product, 
            quantity: 1,
            selectedSize: sizesArray[0] || 'M',
            selectedColor: colorsArray[0] || 'Default'
        });
        showCuteNotification(`🎉 ${product.name} added to cart! 🛒`, 'success');
    }
    
    saveCart();
    
    if (document.getElementById('cartItemsList')) {
        displayCartPage();
        updatePaymentTotal();
    }
}

// ========== PRODUCT MODAL ==========
function openProductModal(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    
    currentModalProduct = product;
    modalQuantity = 1;
    
    const sizesArray = product.sizes.split(',').map(s => s.trim());
    const colorsArray = product.colors.split(',').map(c => c.trim());
    selectedModalSize = sizesArray[0];
    selectedModalColor = colorsArray[0];
    
    const modal = document.getElementById('productModal');
    const modalBody = document.getElementById('modalBody');
    
    if (!modal || !modalBody) return;
    
    let stockStatus = '';
    let disabled = '';
    
    if (product.stock === 'in_stock') {
        stockStatus = `<span class="stock-badge in-stock">✅ In Stock (${product.quantity} left)</span>`;
    } else if (product.stock === 'low_stock') {
        stockStatus = `<span class="stock-badge low-stock">⚠️ Low Stock (${product.quantity} left)</span>`;
    } else {
        stockStatus = `<span class="stock-badge out-of-stock">❌ Out of Stock</span>`;
        disabled = 'disabled';
    }
    
    modalBody.innerHTML = `
        <img src="${product.image}" alt="${product.name}" class="modal-image" onerror="this.src='https://placehold.co/400x300/0066ff/white?text=Image+Not+Found'">
        <h3 style="color: #0066ff; margin: 0.5rem 0;">${escapeHtml(product.name)}</h3>
        <div class="modal-price">$${product.price}</div>
        ${stockStatus}
        
        <div class="modal-details">
            <p><strong>📝 Details:</strong> ${escapeHtml(product.details || 'Premium quality sportswear')}</p>
        </div>
        
        <div class="modal-size-colors">
            <p><strong>📏 Size:</strong></p>
            <div class="modal-size-options" id="modalSizeOptions">
                ${sizesArray.map(size => `
                    <button class="modal-size-btn ${selectedModalSize === size ? 'selected' : ''}" data-size="${size}">
                        ${size}
                    </button>
                `).join('')}
            </div>
            
            <p><strong>🎨 Color:</strong></p>
            <div class="modal-color-options" id="modalColorOptions">
                ${colorsArray.map(color => `
                    <button class="modal-color-btn ${selectedModalColor === color ? 'selected' : ''}" style="background: ${color.toLowerCase()};" data-color="${color}" title="${color}">
                    </button>
                `).join('')}
            </div>
        </div>
        
        <div class="modal-quantity">
            <label><strong>🔢 Quantity:</strong></label>
            <div class="quantity-controls">
                <button class="quantity-btn" id="modalQtyMinus">-</button>
                <span class="quantity-value" id="modalQuantityValue">1</span>
                <button class="quantity-btn" id="modalQtyPlus">+</button>
            </div>
        </div>
        
        <div class="modal-actions">
            <button class="modal-add-cart" id="modalAddToCartBtn" ${disabled}>
                <i class="fas fa-shopping-cart"></i> Add to Cart
            </button>
            <button class="modal-buy-now" id="modalBuyNowBtn" ${disabled}>
                <i class="fas fa-bolt"></i> Buy Now
            </button>
        </div>
    `;
    
    modal.classList.add('active');
    attachModalEventListeners(product, disabled);
}

function attachModalEventListeners(product, disabled) {
    document.querySelectorAll('.modal-size-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.modal-size-btn').forEach(b => b.classList.remove('selected'));
            this.classList.add('selected');
            selectedModalSize = this.getAttribute('data-size');
        });
    });
    
    document.querySelectorAll('.modal-color-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.modal-color-btn').forEach(b => b.classList.remove('selected'));
            this.classList.add('selected');
            selectedModalColor = this.getAttribute('data-color');
        });
    });
    
    const qtyMinus = document.getElementById('modalQtyMinus');
    const qtyPlus = document.getElementById('modalQtyPlus');
    const qtyValue = document.getElementById('modalQuantityValue');
    
    if (qtyMinus) {
        qtyMinus.addEventListener('click', () => {
            if (modalQuantity > 1) {
                modalQuantity--;
                qtyValue.textContent = modalQuantity;
            }
        });
    }
    
    if (qtyPlus) {
        qtyPlus.addEventListener('click', () => {
            if (modalQuantity < product.quantity) {
                modalQuantity++;
                qtyValue.textContent = modalQuantity;
            } else {
                showCuteNotification(`Only ${product.quantity} left in stock!`, 'warning');
            }
        });
    }
    
    const addToCartBtn = document.getElementById('modalAddToCartBtn');
    if (addToCartBtn && !disabled) {
        addToCartBtn.addEventListener('click', () => addToCartFromModal(product));
    }
    
    const buyNowBtn = document.getElementById('modalBuyNowBtn');
    if (buyNowBtn && !disabled) {
        buyNowBtn.addEventListener('click', () => buyNowFromModal(product));
    }
}

function addToCartFromModal(product) {
    if (product.stock === 'out_of_stock') {
        showCuteNotification(`Sorry, ${product.name} is out of stock!`, 'error');
        closeModal();
        return;
    }
    
    const existing = cart.find(item => item.id === product.id);
    
    if (existing) {
        if (existing.quantity + modalQuantity <= product.quantity) {
            existing.quantity += modalQuantity;
            existing.selectedSize = selectedModalSize;
            existing.selectedColor = selectedModalColor;
            showCuteNotification(`Added ${modalQuantity} more ${product.name} to cart! 🛒`, 'success');
        } else {
            showCuteNotification(`Only ${product.quantity - existing.quantity} more available!`, 'warning');
            closeModal();
            return;
        }
    } else {
        cart.push({ 
            ...product, 
            quantity: modalQuantity,
            selectedSize: selectedModalSize,
            selectedColor: selectedModalColor
        });
        showCuteNotification(`🎉 ${product.name} added to cart! 🛒`, 'success');
    }
    
    saveCart();
    closeModal();
    
    if (document.getElementById('cartItemsList')) {
        displayCartPage();
        updatePaymentTotal();
    }
}

function buyNowFromModal(product) {
    if (product.stock === 'out_of_stock') {
        showCuteNotification(`Sorry, ${product.name} is out of stock!`, 'error');
        closeModal();
        return;
    }
    
    cart = [];
    cart.push({ 
        ...product, 
        quantity: modalQuantity,
        selectedSize: selectedModalSize,
        selectedColor: selectedModalColor
    });
    
    saveCart();
    closeModal();
    
    showCuteNotification(`Redirecting to checkout...`, 'success');
    setTimeout(() => {
        window.location.href = 'view-order.html';
    }, 500);
}

function closeModal() {
    const modal = document.getElementById('productModal');
    if (modal) modal.classList.remove('active');
    currentModalProduct = null;
}

// ========== ORDER STATUS ANIMATION FUNCTIONS ==========
function showOrderStatusAnimation(cartContainerId, retryCallback) {
    const cartSection = document.getElementById(cartContainerId);
    if (!cartSection) return;
    
    orderRetryCallback = retryCallback;
    
    let existingOverlay = document.querySelector('.cart-loader-overlay');
    if (existingOverlay) existingOverlay.remove();
    
    const overlay = document.createElement('div');
    overlay.className = 'cart-loader-overlay';
    overlay.id = 'orderStatusOverlay';
    overlay.innerHTML = `
        <div class="order-status-container">
            <div class="spinning-ball">
                <i class="fas fa-futbol"></i>
            </div>
            
            <div class="status-steps">
                <div class="status-step" id="step1">
                    <div class="step-icon"><i class="fas fa-search"></i></div>
                    <span class="step-text">Reviewing your cart...</span>
                </div>
                <div class="status-step" id="step2">
                    <div class="step-icon"><i class="fas fa-clipboard-list"></i></div>
                    <span class="step-text">Preparing checkout...</span>
                </div>
                <div class="status-step" id="step3">
                    <div class="step-icon"><i class="fas fa-spinner fa-pulse"></i></div>
                    <span class="step-text">Almost ready...</span>
                </div>
            </div>
            
            <div class="order-progress">
                <div class="order-progress-bar">
                    <div class="order-progress-fill" id="orderProgressFill"></div>
                </div>
                <div class="order-progress-text">
                    <span>Loading your order...</span>
                    <span class="order-progress-percent" id="orderProgressPercent">0%</span>
                </div>
            </div>
            
            <div class="order-retry-container" id="orderRetryContainer" style="display: none;">
                <div class="order-slow-warning">
                    <i class="fas fa-clock"></i>
                    <span>Taking longer than usual...</span>
                </div>
                <button class="order-retry-btn" id="orderRetryBtn">
                    <i class="fas fa-sync-alt"></i> Retry Loading
                </button>
            </div>
        </div>
    `;
    
    cartSection.style.position = 'relative';
    cartSection.appendChild(overlay);
    
    orderStatusOverlay = overlay;
    
    const cartItemsList = document.getElementById('cartItemsList');
    if (cartItemsList) {
        cartItemsList.classList.add('cart-items-hidden');
    }
    
    startStepAnimation();
    
    orderStatusTimeout = setTimeout(() => {
        const retryContainer = document.getElementById('orderRetryContainer');
        if (retryContainer) {
            retryContainer.style.display = 'block';
        }
    }, 8000);
    
    const retryBtn = document.getElementById('orderRetryBtn');
    if (retryBtn) {
        retryBtn.addEventListener('click', () => {
            if (orderRetryCallback && typeof orderRetryCallback === 'function') {
                updateOrderProgress(0);
                const retryContainer = document.getElementById('orderRetryContainer');
                if (retryContainer) retryContainer.style.display = 'none';
                resetSteps();
                startStepAnimation();
                if (orderStatusTimeout) clearTimeout(orderStatusTimeout);
                orderStatusTimeout = setTimeout(() => {
                    const retryContainer2 = document.getElementById('orderRetryContainer');
                    if (retryContainer2) retryContainer2.style.display = 'block';
                }, 8000);
                orderRetryCallback();
            }
        });
    }
}

function startStepAnimation() {
    const step1 = document.getElementById('step1');
    const step2 = document.getElementById('step2');
    const step3 = document.getElementById('step3');
    
    if (!step1 || !step2 || !step3) return;
    
    step1.classList.remove('active', 'completed');
    step2.classList.remove('active', 'completed');
    step3.classList.remove('active', 'completed');
    
    step1.classList.add('active');
    
    setTimeout(() => {
        step1.classList.remove('active');
        step1.classList.add('completed');
        step2.classList.add('active');
        
        const step1Icon = step1.querySelector('.step-icon');
        if (step1Icon) step1Icon.innerHTML = '<i class="fas fa-check"></i>';
        
        setTimeout(() => {
            step2.classList.remove('active');
            step2.classList.add('completed');
            step3.classList.add('active');
            
            const step2Icon = step2.querySelector('.step-icon');
            if (step2Icon) step2Icon.innerHTML = '<i class="fas fa-check"></i>';
            
            const step3Icon = step3.querySelector('.step-icon');
            if (step3Icon) step3Icon.innerHTML = '<i class="fas fa-hourglass-half"></i>';
            
        }, 1000);
    }, 1000);
}

function resetSteps() {
    const step1 = document.getElementById('step1');
    const step2 = document.getElementById('step2');
    const step3 = document.getElementById('step3');
    
    if (step1) {
        step1.classList.remove('active', 'completed');
        const icon = step1.querySelector('.step-icon');
        if (icon) icon.innerHTML = '<i class="fas fa-search"></i>';
    }
    if (step2) {
        step2.classList.remove('active', 'completed');
        const icon = step2.querySelector('.step-icon');
        if (icon) icon.innerHTML = '<i class="fas fa-clipboard-list"></i>';
    }
    if (step3) {
        step3.classList.remove('active', 'completed');
        const icon = step3.querySelector('.step-icon');
        if (icon) icon.innerHTML = '<i class="fas fa-spinner fa-pulse"></i>';
    }
}

function updateOrderProgress(percent) {
    const progressFill = document.getElementById('orderProgressFill');
    const progressPercent = document.getElementById('orderProgressPercent');
    
    if (progressFill) {
        progressFill.style.width = percent + '%';
    }
    if (progressPercent) {
        progressPercent.textContent = percent + '%';
    }
    
    if (percent >= 80) {
        const step3 = document.getElementById('step3');
        if (step3 && !step3.classList.contains('completed')) {
            const step3Icon = step3.querySelector('.step-icon');
            if (step3Icon) step3Icon.innerHTML = '<i class="fas fa-check-circle"></i>';
        }
    }
}

function hideOrderStatusAndShowCart() {
    if (orderStatusTimeout) clearTimeout(orderStatusTimeout);
    
    if (orderStatusOverlay) {
        orderStatusOverlay.classList.add('hide');
        setTimeout(() => {
            if (orderStatusOverlay) orderStatusOverlay.remove();
        }, 400);
    }
    
    const cartItemsList = document.getElementById('cartItemsList');
    if (cartItemsList) {
        cartItemsList.classList.remove('cart-items-hidden');
    }
}

function retryLoadCart() {
    console.log('🔄 Retrying cart load...');
    const savedCart = localStorage.getItem('pureaxis_cart');
    if (savedCart) {
        try {
            cart = JSON.parse(savedCart);
        } catch(e) {
            cart = [];
        }
    } else {
        cart = [];
    }
    
    updateCartBadge();
    
    const container = document.getElementById('cartItemsList');
    if (container) {
        if (cart.length === 0) {
            container.innerHTML = '<p style="text-align: center; padding: 2rem;">Your cart is empty. <a href="jersey.html" style="color: #0066ff;">Shop now</a></p>';
        } else {
            container.innerHTML = cart.map(item => `
                <div class="cart-item">
                    <div>
                        <strong>${escapeHtml(item.name)}</strong><br>
                        $${item.price} x ${item.quantity}
                        <div style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 5px;">
                            Size: ${item.selectedSize || 'M'} | Color: ${item.selectedColor || 'Default'}
                        </div>
                    </div>
                    <div>
                        <button onclick="updateQuantity(${item.id}, -1)">-</button>
                        <span style="margin: 0 10px;">${item.quantity}</span>
                        <button onclick="updateQuantity(${item.id}, 1)">+</button>
                        <button onclick="removeFromCart(${item.id})" style="background: #ff4444;">Remove</button>
                    </div>
                </div>
            `).join('');
        }
    }
    
    hideOrderStatusAndShowCart();
}

// ========== CART PAGE FUNCTIONS ==========
function displayCartPage() {
    const container = document.getElementById('cartItemsList');
    if (!container) return;
    
    const savedCart = localStorage.getItem('pureaxis_cart');
    if (savedCart) {
        try {
            cart = JSON.parse(savedCart);
        } catch(e) {}
    }
    
    updateCartBadge();
    
    if (cart.length === 0) {
        container.innerHTML = '<p style="text-align: center; padding: 2rem;">Your cart is empty. <a href="jersey.html" style="color: #0066ff;">Shop now</a></p>';
        document.getElementById('subtotal').textContent = '$0';
        document.getElementById('deliveryFee').textContent = '$0';
        document.getElementById('total').textContent = '$0';
        updatePaymentTotal();
        return;
    }
    
    container.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div>
                <strong>${escapeHtml(item.name)}</strong><br>
                $${item.price} x ${item.quantity}
                <div style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 5px;">
                    Size: ${item.selectedSize || 'M'} | Color: ${item.selectedColor || 'Default'}
                </div>
            </div>
            <div>
                <button onclick="updateQuantity(${item.id}, -1)">-</button>
                <span style="margin: 0 10px;">${item.quantity}</span>
                <button onclick="updateQuantity(${item.id}, 1)">+</button>
                <button onclick="removeFromCart(${item.id})" style="background: #ff4444;">Remove</button>
            </div>
        </div>
    `).join('');
    
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const deliveryFeeValue = getSelectedDeliveryFee();
    const total = subtotal + deliveryFeeValue;
    
    document.getElementById('subtotal').textContent = `$${subtotal}`;
    document.getElementById('deliveryFee').textContent = `$${deliveryFeeValue}`;
    document.getElementById('total').textContent = `$${total}`;
    
    updatePaymentTotal();
}

function displayCartPageWithAnimation() {
    const container = document.getElementById('cartItemsList');
    if (!container) return;
    
    showOrderStatusAnimation('cartSection', retryLoadCart);
    
    let progress = 0;
    const progressInterval = setInterval(() => {
        if (progress < 100) {
            progress += Math.random() * 15;
            if (progress > 100) progress = 100;
            updateOrderProgress(Math.floor(progress));
        }
    }, 150);
    
    setTimeout(() => {
        clearInterval(progressInterval);
        updateOrderProgress(100);
        
        const savedCart = localStorage.getItem('pureaxis_cart');
        if (savedCart) {
            try {
                cart = JSON.parse(savedCart);
            } catch(e) {}
        }
        
        updateCartBadge();
        
        if (cart.length === 0) {
            container.innerHTML = '<p style="text-align: center; padding: 2rem;">Your cart is empty. <a href="jersey.html" style="color: #0066ff;">Shop now</a></p>';
            document.getElementById('subtotal').textContent = '$0';
            document.getElementById('deliveryFee').textContent = '$0';
            document.getElementById('total').textContent = '$0';
            updatePaymentTotal();
        } else {
            container.innerHTML = cart.map(item => `
                <div class="cart-item">
                    <div>
                        <strong>${escapeHtml(item.name)}</strong><br>
                        $${item.price} x ${item.quantity}
                        <div style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 5px;">
                            Size: ${item.selectedSize || 'M'} | Color: ${item.selectedColor || 'Default'}
                        </div>
                    </div>
                    <div>
                        <button onclick="updateQuantity(${item.id}, -1)">-</button>
                        <span style="margin: 0 10px;">${item.quantity}</span>
                        <button onclick="updateQuantity(${item.id}, 1)">+</button>
                        <button onclick="removeFromCart(${item.id})" style="background: #ff4444;">Remove</button>
                    </div>
                </div>
            `).join('');
            
            const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            const deliveryFeeValue = getSelectedDeliveryFee();
            const total = subtotal + deliveryFeeValue;
            
            document.getElementById('subtotal').textContent = `$${subtotal}`;
            document.getElementById('deliveryFee').textContent = `$${deliveryFeeValue}`;
            document.getElementById('total').textContent = `$${total}`;
        }
        
        updatePaymentTotal();
        
        setTimeout(() => {
            hideOrderStatusAndShowCart();
        }, 500);
        
    }, 2000);
}

function getSelectedDeliveryFee() {
    const selectedDeliveryRadio = document.querySelector('input[name="delivery"]:checked');
    if (selectedDeliveryRadio) return 2;
    return 0;
}

function updateQuantity(id, change) {
    const item = cart.find(i => i.id === id);
    const product = products.find(p => p.id === id);
    
    if (item) {
        const newQuantity = item.quantity + change;
        
        if (newQuantity <= 0) {
            cart = cart.filter(i => i.id !== id);
            showCuteNotification(`Removed ${item.name} from cart`, 'warning');
        } else if (newQuantity <= product.quantity) {
            item.quantity = newQuantity;
        } else {
            showCuteNotification(`Only ${product.quantity} left in stock!`, 'warning');
            return;
        }
        
        saveCart();
        displayCartPage();
    }
}

function removeFromCart(id) {
    const item = cart.find(i => i.id === id);
    if (item) {
        cart = cart.filter(i => i.id !== id);
        saveCart();
        displayCartPage();
        showCuteNotification(`Removed ${item.name} from cart`, 'warning');
    }
}

// ========== DELIVERY SELECTION ==========
function selectDelivery(company) {
    selectedDelivery = company;
    deliveryFee = 2;
    
    document.getElementById('delivery_jt').checked = (company === 'J&T');
    document.getElementById('delivery_vet').checked = (company === 'VET');
    
    document.getElementById('cityGroup').style.display = 'block';
    document.getElementById('branchGroup').style.display = 'block';
    
    document.getElementById('deliveryFee').innerText = `$${deliveryFee}`;
    
    const subtotalText = document.getElementById('subtotal').innerText;
    const subtotal = parseFloat(subtotalText.replace('$', '')) || 0;
    const total = subtotal + deliveryFee;
    document.getElementById('total').innerText = `$${total}`;
    
    updatePaymentTotal();
}

function updatePaymentTotal() {
    const subtotalElement = document.getElementById('subtotal');
    const deliveryFeeElement = document.getElementById('deliveryFee');
    const breakdownContainer = document.getElementById('paymentBreakdown');
    
    if (!breakdownContainer) return;
    
    const subtotal = parseFloat(subtotalElement?.textContent?.replace('$', '') || '0');
    const deliveryFeeValue = parseFloat(deliveryFeeElement?.textContent?.replace('$', '') || '0');
    const total = subtotal + deliveryFeeValue;
    
    breakdownContainer.innerHTML = `
        <div class="payment-total-breakdown">
            <div class="breakdown-item">
                <span>📦 Subtotal:</span>
                <span>$${subtotal.toFixed(2)}</span>
            </div>
            <div class="breakdown-item">
                <span>🚚 Delivery Fee:</span>
                <span>$${deliveryFeeValue.toFixed(2)}</span>
            </div>
            <div class="breakdown-total">
                <span>💳 TOTAL TO PAY:</span>
                <span>$${total.toFixed(2)}</span>
            </div>
        </div>
    `;
}

// ========== ORDER VALIDATION ==========
function validateOrderBeforeSubmit() {
    console.log('🔍 Validating order...');
    
    if (cart.length === 0) {
        showCuteNotification('Your cart is empty! Add some items first 🛒', 'warning');
        return false;
    }
    
    const delivery = document.querySelector('input[name="delivery"]:checked');
    if (!delivery) {
        showCuteNotification('Please select a delivery service (J&T or VET)', 'warning');
        return false;
    }
    
    const city = document.getElementById('citySelect')?.value;
    if (!city || city === '') {
        showCuteNotification('Please select your city/province', 'warning');
        return false;
    }
    
    const branch = document.getElementById('branchLocation')?.value;
    if (!branch || branch.trim() === '') {
        showCuteNotification('Please enter your specific branch/location', 'warning');
        return false;
    }
    
    const name = document.getElementById('fullName')?.value;
    const phone = document.getElementById('phone')?.value;
    const email = document.getElementById('email')?.value;
    
    if (!name || name.trim() === '') {
        showCuteNotification('Please enter your full name', 'warning');
        return false;
    }
    
    if (!phone || phone.trim() === '') {
        showCuteNotification('Please enter your phone number', 'warning');
        return false;
    }
    
    if (!email || email.trim() === '') {
        showCuteNotification('Please enter your email address', 'warning');
        return false;
    }
    
    const paymentCheckbox = document.getElementById('paymentConfirm');
    if (!paymentCheckbox || !paymentCheckbox.checked) {
        showCuteNotification('Please confirm that you have completed the payment via ACLEDA', 'warning');
        return false;
    }
    
    if (!receiptDataUrl) {
        showCuteNotification('Please upload your payment receipt/screenshot', 'warning');
        return false;
    }
    
    for (let i = 0; i < cart.length; i++) {
        const item = cart[i];
        if (!item.selectedSize) {
            showCuteNotification(`Please select a size for ${item.name}`, 'warning');
            return false;
        }
        if (!item.selectedColor) {
            showCuteNotification(`Please select a color for ${item.name}`, 'warning');
            return false;
        }
    }
    
    console.log('✅ Order validation passed');
    return true;
}

// ========== FLOATING HEARTS ANIMATION ==========
function createFloatingHearts() {
    for (let i = 0; i < 20; i++) {
        setTimeout(() => {
            const heart = document.createElement('div');
            heart.className = 'floating-heart';
            heart.innerHTML = ['❤️', '💖', '💗', '💓', '💕', '✨', '🎉', '🛒'][Math.floor(Math.random() * 8)];
            heart.style.left = Math.random() * 100 + '%';
            heart.style.top = '50%';
            heart.style.fontSize = (Math.random() * 20 + 20) + 'px';
            heart.style.position = 'fixed';
            heart.style.pointerEvents = 'none';
            heart.style.zIndex = '10002';
            heart.style.animation = 'floatUp 2s ease-out forwards';
            document.body.appendChild(heart);
            
            setTimeout(() => heart.remove(), 2500);
        }, i * 80);
    }
}

// ========== THANK YOU MODAL ==========
function showThankYouModal(order) {
    let modal = document.getElementById('thankyouModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'thankyouModal';
        modal.className = 'thankyou-modal';
        document.body.appendChild(modal);
    }
    
    const itemsHtml = order.items.map(item => `
        <div class="preview-item">
            <span class="preview-item-name">${escapeHtml(item.name)} (${item.size || 'M'}, ${item.color || 'Default'}) x${item.quantity}</span>
            <span class="preview-item-price">$${item.subtotal}</span>
        </div>
    `).join('');
    
    modal.innerHTML = `
        <div class="thankyou-card">
            <div class="thankyou-header">
                <div class="success-animation">
                    <div class="checkmark-circle">
                        <i class="fas fa-check"></i>
                    </div>
                </div>
                <h2>✨ ORDER CONFIRMED! ✨</h2>
                <p>Thank you for shopping at PureAxis!</p>
            </div>
            
            <div class="thankyou-body">
                <div class="order-summary-card">
                    <div class="summary-row">
                        <span class="summary-label">📦 Order Number:</span>
                        <span class="summary-value">${escapeHtml(order.orderNumber)}</span>
                    </div>
                    <div class="summary-row">
                        <span class="summary-label">👤 Customer Name:</span>
                        <span class="summary-value">${escapeHtml(order.customer.name)}</span>
                    </div>
                    <div class="summary-row">
                        <span class="summary-label">📞 Phone:</span>
                        <span class="summary-value">${escapeHtml(order.customer.phone)}</span>
                    </div>
                    <div class="summary-row">
                        <span class="summary-label">📧 Email:</span>
                        <span class="summary-value">${escapeHtml(order.customer.email)}</span>
                    </div>
                    <div class="summary-row">
                        <span class="summary-label">🚚 Delivery Service:</span>
                        <span class="summary-value">${escapeHtml(order.customer.delivery_service)}</span>
                    </div>
                    <div class="summary-row">
                        <span class="summary-label">📍 City/Province:</span>
                        <span class="summary-value">${escapeHtml(order.customer.city)}</span>
                    </div>
                    <div class="summary-row">
                        <span class="summary-label">🏢 Branch/Location:</span>
                        <span class="summary-value">${escapeHtml(order.customer.branch)}</span>
                    </div>
                </div>
                
                <div class="order-summary-card">
                    <div class="summary-row">
                        <span class="summary-label">🛍️ Items Ordered:</span>
                    </div>
                    <div class="order-items-preview">${itemsHtml}</div>
                </div>
                
                <div class="order-summary-card">
                    <div class="summary-row">
                        <span class="summary-label">📦 Subtotal:</span>
                        <span class="summary-value">$${order.subtotal}</span>
                    </div>
                    <div class="summary-row">
                        <span class="summary-label">🚚 Delivery Fee:</span>
                        <span class="summary-value">$${order.delivery_fee}</span>
                    </div>
                    <div class="summary-row total-row">
                        <span class="summary-label">💳 TOTAL PAID:</span>
                        <span class="summary-value highlight">$${order.total}</span>
                    </div>
                </div>
                
                <div class="order-summary-card">
                    <div class="summary-row">
                        <span class="summary-label">💬 Telegram Support:</span>
                        <span class="summary-value">@pureaxisclothing</span>
                    </div>
                    <div class="summary-row">
                        <span class="summary-label">⏰ Payment Verification:</span>
                        <span class="summary-value">Within 24 hours</span>
                    </div>
                </div>
            </div>
            
            <div class="thankyou-footer">
                <button class="thankyou-btn close" id="thankyouCloseBtn">
                    <i class="fas fa-times"></i> Close
                </button>
                <button class="thankyou-btn shop" id="thankyouShopBtn">
                    <i class="fas fa-store"></i> Continue Shopping
                </button>
            </div>
        </div>
    `;
    
    modal.classList.add('active');
    createFloatingHearts();
    
    const closeBtn = document.getElementById('thankyouCloseBtn');
    const shopBtn = document.getElementById('thankyouShopBtn');
    
    function clearAllCustomerData() {
        cart = [];
        saveCart();
        localStorage.removeItem('pureaxis_orders');
        receiptDataUrl = null;
        sessionStorage.removeItem('pending_order');
        console.log('✅ All customer data cleared');
    }
    
    if (closeBtn) {
        closeBtn.addEventListener('click', function() {
            clearAllCustomerData();
            modal.classList.remove('active');
            if (document.getElementById('cartItemsList')) {
                displayCartPage();
            }
            updateCartBadge();
        });
    }
    
    if (shopBtn) {
        shopBtn.addEventListener('click', function() {
            clearAllCustomerData();
            modal.classList.remove('active');
            window.location.href = 'index.html';
        });
    }
}

function closeThankYouModal() {
    const modal = document.getElementById('thankyouModal');
    if (modal) {
        cart = [];
        saveCart();
        localStorage.removeItem('pureaxis_orders');
        receiptDataUrl = null;
        modal.classList.remove('active');
        updateCartBadge();
    }
}

function closeThankYouModalAndRedirect() {
    cart = [];
    saveCart();
    localStorage.removeItem('pureaxis_orders');
    receiptDataUrl = null;
    closeThankYouModal();
    window.location.href = 'index.html';
}

// ========== PROCESS ORDER WITH RECEIPT (FIXED) ==========
async function processOrderWithReceipt() {
    console.log('📝 processOrderWithReceipt called');
    
    if (!validateOrderBeforeSubmit()) {
        console.log('❌ Validation failed');
        return;
    }
    
    console.log('✅ Validation passed, processing order...');
    
    const delivery = document.querySelector('input[name="delivery"]:checked');
    const city = document.getElementById('citySelect').value;
    const branch = document.getElementById('branchLocation').value;
    const name = document.getElementById('fullName').value;
    const phone = document.getElementById('phone').value;
    const email = document.getElementById('email').value;
    
    const subtotal = cart.reduce((sum, i) => sum + (i.price * i.quantity), 0);
    const total = subtotal + 2;
    
    const order = {
        id: Date.now(),
        orderNumber: 'PO-' + Date.now(),
        customer: {
            name: name,
            phone: phone,
            email: email,
            delivery_service: delivery.value,
            city: city,
            branch: branch
        },
        items: cart.map(item => ({
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            size: item.selectedSize,
            color: item.selectedColor,
            subtotal: item.price * item.quantity
        })),
        delivery_fee: 2,
        subtotal: subtotal,
        total: total,
        payment_method: "ACLEDA QR Code",
        receipt: receiptDataUrl,
        payment_verified: false,
        status: "pending",
        date: new Date().toLocaleString(),
        timestamp: new Date().getTime()
    };
    
    console.log('📦 Order created:', order);
    
    // Save order to localStorage
    const orders = JSON.parse(localStorage.getItem('pureaxis_orders') || '[]');
    orders.push(order);
    localStorage.setItem('pureaxis_orders', JSON.stringify(orders));
    console.log('✅ Order saved to localStorage');
    
    // Update product stock
    cart.forEach(cartItem => {
        const product = products.find(p => p.id === cartItem.id);
        if (product) {
            product.quantity -= cartItem.quantity;
            if (product.quantity === 0) {
                product.stock = 'out_of_stock';
            } else if (product.quantity <= 5) {
                product.stock = 'low_stock';
            }
        }
    });
    
    // ========== SEND TELEGRAM NOTIFICATION ==========
    console.log('📤 Sending to Telegram...');
    await sendTelegramNotification(order);
    
    // Show thank you modal
    showThankYouModal(order);
    
    // Clear receipt data
    receiptDataUrl = null;
    const receiptInput = document.getElementById('receiptImage');
    if (receiptInput) receiptInput.value = '';
    const receiptPreview = document.getElementById('receiptPreview');
    if (receiptPreview) receiptPreview.innerHTML = '';
    
    const paymentCheckbox = document.getElementById('paymentConfirm');
    if (paymentCheckbox) paymentCheckbox.checked = false;
    
    // Clear cart
    cart = [];
    saveCart();
    updateCartBadge();
    
    console.log('✅ Order process completed');
}

// ========== RECEIPT UPLOAD ==========
function initReceiptUpload() {
    console.log('🔧 Initializing receipt upload...');
    
    const paymentCheckbox = document.getElementById('paymentConfirm');
    const receiptSection = document.getElementById('receiptUploadSection');
    const orderConfirmSection = document.getElementById('orderConfirmSection');
    const originalOrderBtn = document.getElementById('originalOrderBtn');
    const receiptInput = document.getElementById('receiptImage');
    const orderConfirmBtn = document.getElementById('orderConfirmBtn');
    
    if (!paymentCheckbox) {
        console.log('⚠️ paymentCheckbox not found');
        return;
    }
    
    console.log('✅ Receipt upload initialized');
    
    paymentCheckbox.addEventListener('change', function() {
        console.log('📋 Payment checkbox changed:', this.checked);
        if (this.checked) {
            if (receiptSection) receiptSection.style.display = 'block';
            if (originalOrderBtn) originalOrderBtn.style.display = 'none';
        } else {
            if (receiptSection) receiptSection.style.display = 'none';
            if (orderConfirmSection) orderConfirmSection.style.display = 'none';
            if (originalOrderBtn) originalOrderBtn.style.display = 'block';
            receiptDataUrl = null;
            const preview = document.getElementById('receiptPreview');
            if (preview) preview.innerHTML = '';
        }
    });
    
    if (receiptInput) {
        receiptInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            console.log('📎 Receipt file selected:', file?.name);
            if (file) {
                const reader = new FileReader();
                reader.onload = function(event) {
                    receiptDataUrl = event.target.result;
                    console.log('✅ Receipt image loaded');
                    const preview = document.getElementById('receiptPreview');
                    if (preview) {
                        preview.innerHTML = `<img src="${receiptDataUrl}" style="max-width: 150px; border-radius: 8px; margin-top: 10px;">`;
                    }
                    if (orderConfirmSection) orderConfirmSection.style.display = 'block';
                };
                reader.readAsDataURL(file);
            }
        });
    }
    
    // Direct event listener for the confirm button
    if (orderConfirmBtn) {
        console.log('✅ Order confirm button found, attaching event listener');
        orderConfirmBtn.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('🟢 Order Confirm Button CLICKED!');
            processOrderWithReceipt();
        });
    } else {
        console.log('❌ Order confirm button NOT found');
    }
    
    if (originalOrderBtn) {
        originalOrderBtn.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('🟢 Original Order Button CLICKED!');
            // Trigger the payment checkbox to show receipt upload
            const paymentCheckbox = document.getElementById('paymentConfirm');
            if (paymentCheckbox) {
                paymentCheckbox.checked = true;
                paymentCheckbox.dispatchEvent(new Event('change'));
            }
        });
    }
}

// ========== SEARCH & FILTER ==========
function searchProducts() {
    const searchInput = document.getElementById('searchInput');
    if (!searchInput) return;
    currentSearch = searchInput.value;
    
    if (document.getElementById('allProductsGrid')) {
        displayProducts('allProductsGrid', 'all', currentSearch);
    }
}

function filterProducts(category) {
    currentFilter = category;
    if (document.getElementById('allProductsGrid')) {
        displayProducts('allProductsGrid', category, currentSearch);
    }
}

// ========== NOTIFICATION ==========
function showCuteNotification(message, type = 'success') {
    const existingToast = document.querySelector('.toast-notification');
    if (existingToast) existingToast.remove();
    
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    
    let icon = '❤️';
    if (type === 'success') icon = '🎉';
    if (type === 'warning') icon = '⚠️';
    if (type === 'error') icon = '😢';
    
    toast.innerHTML = `<span>${icon}</span><span>${message}</span><i class="fas fa-shopping-cart"></i>`;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        if (toast && toast.parentNode) toast.remove();
    }, 3000);
}

// ========== MOUSE TRAIL ==========
function initMouseTrail() {
    const canvas = document.getElementById('mouseTrail');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    let particles = [];
    let animationId = null;
    let isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    
    if (isMobile) {
        canvas.style.display = 'none';
        return;
    }
    
    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    let lastX = 0, lastY = 0;
    document.addEventListener('mousemove', (e) => {
        lastX = e.clientX;
        lastY = e.clientY;
        
        for (let i = 0; i < 2; i++) {
            particles.push({
                x: lastX + (Math.random() - 0.5) * 5,
                y: lastY + (Math.random() - 0.5) * 5,
                size: Math.random() * 5 + 2,
                alpha: 1,
                color: `hsl(${Math.random() * 60 + 200}, 100%, 60%)`
            });
        }
        
        if (particles.length > 100) particles = particles.slice(-80);
    });
    
    function animateTrail() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.fill();
            
            p.alpha -= 0.02;
            p.size *= 0.97;
            
            if (p.alpha <= 0 || p.size <= 0.1) {
                particles.splice(i, 1);
                i--;
            }
        }
        
        animationId = requestAnimationFrame(animateTrail);
    }
    animateTrail();
}

// ========== ADMIN SHORTCUT ==========
function initAdminShortcut() {
    document.addEventListener('keydown', function(e) {
        if (e.ctrlKey && e.key === 'j') {
            e.preventDefault();
            window.open('admin.html', '_blank');
        }
    });
}

// ========== SCROLL ANIMATIONS ==========
function initScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animated');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15 });
    
    document.querySelectorAll('.product-card, .section-title, .feature-card, .scroll-animate').forEach(el => {
        el.classList.add('scroll-animate');
        observer.observe(el);
    });
}

// ========== INITIALIZE ==========
document.addEventListener('DOMContentLoaded', async function() {
    console.log('🚀 PureAxis Clothing - Loading...');
    
    const isOrderPage = document.getElementById('orderPageContent') !== null;
    
    if (isOrderPage) {
        console.log('📄 View Order Page detected');
        
        if (typeof initOrderPageWithLoader === 'function') {
            initOrderPageWithLoader();
        }
        
        if (typeof initMouseTrail === 'function') initMouseTrail();
        if (typeof initAdminShortcut === 'function') initAdminShortcut();
        if (typeof initReceiptUpload === 'function') initReceiptUpload();
        
        document.querySelectorAll('.delivery-option').forEach(option => {
            option.addEventListener('click', function() {
                const radio = this.querySelector('input[type="radio"]');
                if (radio && typeof selectDelivery === 'function') selectDelivery(radio.value);
            });
        });
        
        console.log('✅ View Order Page - Ready!');
        return;
    }
    
    // For other pages (homepage, jersey, contact)
    if (typeof initMouseTrail === 'function') initMouseTrail();
    if (typeof initAdminShortcut === 'function') initAdminShortcut();
    if (typeof initScrollAnimations === 'function') initScrollAnimations();
    
    if (document.getElementById('featuredProducts') || document.getElementById('allProductsGrid')) {
        if (typeof loadDataWithSkeleton === 'function') {
            await loadDataWithSkeleton();
        } else if (typeof loadData === 'function') {
            await loadData();
        }
    } else {
        if (typeof loadData === 'function') await loadData();
    }
    
    if (typeof initReceiptUpload === 'function') initReceiptUpload();
    
    if (document.getElementById('cartItemsList') && typeof displayCartPage === 'function') {
        displayCartPage();
    }
    
    document.querySelectorAll('.delivery-option').forEach(option => {
        option.addEventListener('click', function() {
            const radio = this.querySelector('input[type="radio"]');
            if (radio && typeof selectDelivery === 'function') selectDelivery(radio.value);
        });
    });
    
    if (document.getElementById('paymentBreakdown') && typeof updatePaymentTotal === 'function') updatePaymentTotal();
    
    if (typeof initContactSectionAnimation === 'function') initContactSectionAnimation();
    if (typeof initDeveloperSectionAnimation === 'function') initDeveloperSectionAnimation();
    
    console.log('✅ PureAxis Clothing - Ready!');
});

// ========== EXPOSE GLOBAL FUNCTIONS ==========
window.addToCart = addToCart;
window.selectDelivery = selectDelivery;
window.updateQuantity = updateQuantity;
window.removeFromCart = removeFromCart;
window.searchProducts = searchProducts;
window.filterProducts = filterProducts;
window.closeThankYouModal = closeThankYouModal;
window.closeThankYouModalAndRedirect = closeThankYouModalAndRedirect;
window.closeModal = closeModal;
window.checkCartStatus = function() { return cart; };
window.retryLoadProductsSkeleton = retryLoadProductsSkeleton;
window.displayCartPageWithAnimation = displayCartPageWithAnimation;
window.displayCartPage = displayCartPage;
window.updatePaymentTotal = updatePaymentTotal;
window.animateProductsStaggered = animateProductsStaggered;
window.initContactSectionAnimation = initContactSectionAnimation;
window.initDeveloperSectionAnimation = initDeveloperSectionAnimation;
window.initOrderPageWithLoader = initOrderPageWithLoader;
window.processOrderWithReceipt = processOrderWithReceipt;