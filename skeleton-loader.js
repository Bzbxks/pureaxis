// ========== PROFESSIONAL SKELETON LOADER ==========

let skeletonContainer = null;
let progressFill = null;
let progressPercentage = null;
let retryContainer = null;
let loadingTimeout = null;
let currentRetryCallback = null;
let currentProductsContainer = null;

// Create skeleton loader HTML
function createSkeletonLoader() {
    const skeletonHTML = `
        <div class="skeleton-loader-container" id="skeletonLoader">
            <div class="skeleton-grid">
                ${Array(4).fill(`
                    <div class="skeleton-card">
                        <div class="skeleton-image"></div>
                        <div class="skeleton-title"></div>
                        <div class="skeleton-price"></div>
                        <div class="skeleton-text"></div>
                        <div class="skeleton-text" style="width: 60%;"></div>
                        <div class="skeleton-button"></div>
                    </div>
                `).join('')}
            </div>
            
            <div class="skeleton-progress">
                <div class="progress-bar-wrapper">
                    <div class="progress-bar-track">
                        <div class="progress-bar-fill" id="skeletonProgressFill"></div>
                    </div>
                    <div class="progress-text">
                        <span><i class="fas fa-spinner fa-pulse"></i> Loading products...</span>
                        <span class="progress-percentage" id="skeletonProgressPercent">0%</span>
                    </div>
                </div>
            </div>
            
            <div class="skeleton-retry-container" id="skeletonRetryContainer" style="display: none;">
                <div class="slow-warning">
                    <i class="fas fa-clock"></i>
                    <span>Taking longer than usual...</span>
                </div>
                <button class="retry-loading-btn" id="skeletonRetryBtn">
                    <i class="fas fa-sync-alt"></i> Retry Loading
                </button>
            </div>
        </div>
    `;
    
    return skeletonHTML;
}

// Show skeleton loader over products grid
function showSkeletonLoader(productsContainerId, retryCallback) {
    const container = document.getElementById(productsContainerId);
    if (!container) return;
    
    currentProductsContainer = productsContainerId;
    currentRetryCallback = retryCallback;
    
    // Hide the actual products grid
    container.style.opacity = '0';
    
    // Check if skeleton already exists
    let existingSkeleton = document.getElementById('skeletonLoader');
    if (existingSkeleton) {
        existingSkeleton.remove();
    }
    
    // Create and insert skeleton
    const skeletonHTML = createSkeletonLoader();
    container.insertAdjacentHTML('beforebegin', skeletonHTML);
    
    skeletonContainer = document.getElementById('skeletonLoader');
    progressFill = document.getElementById('skeletonProgressFill');
    progressPercentage = document.getElementById('skeletonProgressPercent');
    retryContainer = document.getElementById('skeletonRetryContainer');
    
    // Add retry button listener
    const retryBtn = document.getElementById('skeletonRetryBtn');
    if (retryBtn) {
        retryBtn.addEventListener('click', () => {
            if (currentRetryCallback && typeof currentRetryCallback === 'function') {
                // Reset progress
                updateSkeletonProgress(0);
                // Hide retry container
                if (retryContainer) retryContainer.style.display = 'none';
                // Clear timeout
                if (loadingTimeout) clearTimeout(loadingTimeout);
                // Set new timeout
                loadingTimeout = setTimeout(() => {
                    if (retryContainer) retryContainer.style.display = 'block';
                }, 8000);
                // Call retry
                currentRetryCallback();
            }
        });
    }
    
    // Start timeout for slow loading
    if (loadingTimeout) clearTimeout(loadingTimeout);
    loadingTimeout = setTimeout(() => {
        if (retryContainer && skeletonContainer) {
            retryContainer.style.display = 'block';
        }
    }, 8000);
    
    return skeletonContainer;
}

// Update loading progress
function updateSkeletonProgress(percent) {
    if (progressFill) {
        progressFill.style.width = percent + '%';
    }
    if (progressPercentage) {
        progressPercentage.textContent = percent + '%';
    }
}

// Hide skeleton and show products
function hideSkeletonAndShowProducts() {
    if (loadingTimeout) clearTimeout(loadingTimeout);
    
    if (skeletonContainer) {
        skeletonContainer.classList.add('hide-skeleton');
        setTimeout(() => {
            if (skeletonContainer) skeletonContainer.remove();
        }, 300);
    }
    
    if (currentProductsContainer) {
        const container = document.getElementById(currentProductsContainer);
        if (container) {
            container.style.opacity = '1';
            container.classList.add('visible');
        }
    }
}

// Force hide skeleton (for errors)
function forceHideSkeleton() {
    if (skeletonContainer) {
        skeletonContainer.remove();
        skeletonContainer = null;
    }
    if (currentProductsContainer) {
        const container = document.getElementById(currentProductsContainer);
        if (container) {
            container.style.opacity = '1';
        }
    }
    if (loadingTimeout) clearTimeout(loadingTimeout);
}

// Export functions
window.showSkeletonLoader = showSkeletonLoader;
window.updateSkeletonProgress = updateSkeletonProgress;
window.hideSkeletonAndShowProducts = hideSkeletonAndShowProducts;
window.forceHideSkeleton = forceHideSkeleton;