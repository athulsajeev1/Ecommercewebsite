// State Management
const state = {
    services: [],
    user: null,
    loading: true
};

const API_BASE = window.location.origin;

// Fetch and Render Services
async function loadServices(query = '') {
    const grid = document.getElementById('services-grid');
    grid.innerHTML = '<div class="skeleton" style="height: 300px; border-radius: 24px; grid-column: 1/-1;"></div>';

    try {
        const url = new URL(`${API_BASE}/services/`);
        if (query) url.searchParams.append('q', query);

        const response = await fetch(url);
        const services = await response.json();

        state.services = services;
        // Limit to 5 if no query, otherwise show all
        const displayServices = query.trim() ? services : services.slice(0, 5);
        renderServices(displayServices);
    } catch (error) {
        UI.showToast('Failed to load services', 'error');
        grid.innerHTML = '<p style="text-align: center; grid-column: 1/-1;">Error loading services.</p>';
    }
}

function renderServices(services) {
    const grid = document.getElementById('services-grid');

    if (services.length === 0) {
        grid.innerHTML = `
            <div class="glass-card" style="grid-column: 1/-1; text-align: center;">
                <h3>No services found</h3>
                <p style="color: var(--text-secondary)">Try a different search term or check back later.</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = services.map(service => `
        <div class="glass-card">
            <span class="badge" style="margin-bottom: 1rem;">${service.category}</span>
            <h3 style="font-size: 1.5rem; margin-bottom: 0.75rem;">${service.name}</h3>
            <p style="color: var(--text-secondary); margin-bottom: 1.5rem; font-size: 0.95rem; min-height: 3em;">
                ${service.description || 'Professional service by top-rated experts in the field.'}
            </p>
            <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 1.5rem; border-top: 1px solid var(--card-border);">
                <div>
                    <div style="font-size: 1.25rem; font-weight: 700;">${UI.formatCurrency(service.price)}</div>
                    <div style="font-size: 0.8rem; color: var(--text-secondary)">${service.duration} mins</div>
                </div>
                <button class="btn btn-glow" style="padding: 0.5rem 1.25rem;" onclick="bookService(${service.id})">Book</button>
            </div>
            <div id="reviews-${service.id}" style="margin-top: 1rem; font-size: 0.8rem; color: var(--accent);">
                <!-- Stars loaded here -->
            </div>
        </div>
    `).join('');

    // Lazy load rating stats
    services.forEach(s => loadRating(s.id));
}

async function loadRating(serviceId) {
    try {
        const response = await fetch(`${API_BASE}/reviews/service/${serviceId}`);
        const reviews = await response.json();
        const div = document.getElementById(`reviews-${serviceId}`);
        if (reviews.length > 0) {
            const avg = reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length;
            div.innerHTML = `★ ${avg.toFixed(1)} (${reviews.length} reviews)`;
        } else {
            div.innerHTML = 'No reviews yet';
        }
    } catch (e) { }
}

// Authentication handling
function checkAuthStatus() {
    const token = localStorage.getItem('access_token');
    const authBtn = document.getElementById('auth-buttons');
    if (token) {
        authBtn.innerHTML = `
            <button class="btn btn-outline" style="border: none;" onclick="logout()">Logout</button>
            <button class="btn btn-glow" onclick="window.location.href='/static/dashboard.html'">Dashboard</button>
        `;
    }
}

function logout() {
    localStorage.removeItem('access_token');
    UI.showToast('Logged out successfully');
    setTimeout(() => window.location.reload(), 1000);
}

// Booking Flow Logic
function bookService(id) {
    const token = localStorage.getItem('access_token');
    if (!token) {
        UI.showToast('Please login to continue', 'info');
        setTimeout(() => window.location.href = '/static/login.html', 1500);
        return;
    }

    const service = state.services.find(s => s.id === id);
    document.getElementById('modal-service-id').value = id;
    document.getElementById('modal-service-name').innerText = `Book ${service.name}`;
    document.getElementById('modal-service-price').innerText = `${UI.formatCurrency(service.price)} • ${service.duration} mins`;
    document.getElementById('booking-modal').style.display = 'flex';
}

function closeBookingModal() {
    document.getElementById('booking-modal').style.display = 'none';
}

document.getElementById('booking-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('access_token');
    const service_id = parseInt(document.getElementById('modal-service-id').value);
    const start_time = document.getElementById('booking-time').value;

    try {
        const response = await fetch(`${API_BASE}/bookings/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ service_id, start_time })
        });

        if (response.ok) {
            UI.showToast('Booking confirmed!', 'success');
            closeBookingModal();
            setTimeout(() => window.location.href = '/static/dashboard.html', 1500);
        } else {
            const err = await response.json();
            UI.showToast(err.detail || 'Booking failed', 'error');
        }
    } catch (error) {
        UI.showToast('Connection error', 'error');
    }
});

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    checkAuthStatus();
    loadServices();

    // Search logic with debounce
    const searchInput = document.getElementById('service-search');
    let timeout = null;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => loadServices(e.target.value), 400);
    });
});
