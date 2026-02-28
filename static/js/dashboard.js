const state = {
    user: null,
    bookings: [],
    services: [],
    activeTab: 'discover'
};

const API_BASE = window.location.origin;
const token = localStorage.getItem('access_token');

if (!token) {
    window.location.href = '/static/login.html';
}

async function fetchMe() {
    try {
        const response = await fetch(`${API_BASE}/auth/me`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!response.ok) throw new Error();
        state.user = await response.json();
        updateUIForRole();
        loadData();
    } catch (e) {
        localStorage.removeItem('access_token');
        window.location.href = '/static/login.html';
    }
}

function updateUIForRole() {
    document.getElementById('welcome-msg').innerText = `Hello, ${state.user.full_name.split(' ')[0]}`;
    document.getElementById('role-badge').innerText = state.user.role.toUpperCase() + ' ACCOUNT';

    if (state.user.role === 'provider') {
        document.getElementById('provider-actions').style.display = 'block';
        document.getElementById('tab-services').style.display = 'block';
        document.getElementById('tab-discover').style.display = 'none';

        // Providers should not start on guest discovery
        if (state.activeTab === 'discover') {
            switchTab('bookings');
        }
    } else if (state.user.role === 'admin') {
        document.getElementById('tab-admin').style.display = 'block';
        document.getElementById('tab-discover').style.display = 'none';

        if (state.activeTab === 'discover') {
            switchTab('admin');
        }
    }
}

async function loadData() {
    const grid = document.getElementById('dashboard-grid');
    const searchContainer = document.getElementById('search-container');

    // Show/Hide search bar
    searchContainer.style.display = state.activeTab === 'discover' ? 'block' : 'none';

    grid.innerHTML = '<div class="skeleton" style="height: 300px; border-radius: 24px; grid-column: 1/-1;"></div>';

    try {
        if (state.activeTab === 'discover') {
            const query = document.getElementById('dashboard-search')?.value || '';
            const url = new URL(`${API_BASE}/services/`);
            if (query.trim()) url.searchParams.append('q', query);

            const response = await fetch(url);
            const services = await response.json();

            state.services = services;
            // Limit to 5 if no query, otherwise show all
            const displayServices = query.trim() ? services : services.slice(0, 5);
            state.services = displayServices; // Update state with filtered list
            renderDiscover();
        } else if (state.activeTab === 'bookings') {
            const endpoint = state.user.role === 'provider' ? '/provider/bookings' : '/bookings/my-bookings';
            const response = await fetch(`${API_BASE}${endpoint}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            state.bookings = await response.json();
            renderBookings();
        } else if (state.activeTab === 'services') {
            const response = await fetch(`${API_BASE}/services/`);
            const allServices = await response.json();
            state.services = allServices.filter(s => s.provider_id === state.user.id);
            renderServices();
        } else if (state.activeTab === 'admin') {
            const response = await fetch(`${API_BASE}/admin/stats`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const stats = await response.json();
            renderAdminStats(stats);
        }
    } catch (error) {
        UI.showToast('Data load failed', 'error');
    }
}

function renderDiscover() {
    const grid = document.getElementById('dashboard-grid');
    if (state.services.length === 0) {
        grid.innerHTML = '<div class="glass-card" style="grid-column: 1/-1; text-align:center;"><h3>No services found</h3></div>';
        return;
    }

    grid.innerHTML = state.services.map(s => `
        <div class="glass-card">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1.5rem;">
                <span class="badge">${s.category}</span>
                <span style="font-weight: 800; color: var(--accent); font-size: 1.2rem;">${UI.formatCurrency(s.price)}</span>
            </div>
            <h3 style="margin-bottom: 0.5rem; font-family: 'Outfit', sans-serif;">${s.name}</h3>
            <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 1.5rem; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
                ${s.description || 'Premium service experience.'}
            </p>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; font-size: 0.85rem; color: var(--text-secondary);">
                <span>⏱ ${s.duration} min</span>
            </div>
            <button class="btn btn-glow" style="width: 100%; border-radius: 12px;" onclick="openBookingModal(${s.id}, '${s.name}', ${s.price})">Book Now</button>
        </div>
    `).join('');
}

function renderBookings() {
    const grid = document.getElementById('dashboard-grid');
    if (state.bookings.length === 0) {
        grid.innerHTML = '<div class="glass-card" style="grid-column: 1/-1; text-align:center;"><h3>No bookings yet</h3><p style="color:var(--text-secondary)">Your scheduling history will appear here.</p></div>';
        return;
    }

    grid.innerHTML = state.bookings.map(book => {
        const canManage = state.user.role === 'provider' && book.status === 'pending';

        return `
            <div class="glass-card" style="padding: 2rem;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1.5rem;">
                    <span class="status-pill status-${book.status}">${book.status}</span>
                    <span style="font-size: 0.8rem; color: var(--text-secondary)">#${book.id}</span>
                </div>
                <h3 style="margin-bottom: 0.5rem;">Time: ${UI.formatDate(book.start_time)}</h3>
                <p style="color: var(--text-secondary); margin-bottom: 1.5rem">Price: ${UI.formatCurrency(book.total_price)}</p>
                
                ${canManage ? `
                    <div style="display: flex; gap: 1rem; border-top: 1px solid var(--card-border); padding-top: 1.5rem;">
                        <button class="btn btn-glow" style="flex: 1; padding: 0.5rem; background: var(--accent); font-size: 0.8rem;" onclick="updateBookingStatus(${book.id}, 'confirmed')">Accept</button>
                        <button class="btn btn-outline" style="flex: 1; padding: 0.5rem; font-size: 0.8rem;" onclick="updateBookingStatus(${book.id}, 'cancelled')">Decline</button>
                    </div>
                ` : ``}

                ${book.status === 'confirmed' && state.user.role === 'user' ? `
                    <div style="margin-top:1rem; border-top: 1px solid var(--card-border); padding-top: 1rem;">
                        <button class="btn btn-outline" style="width:100%; border:none; padding:5px; font-size:0.8rem; color:var(--primary)" 
                                onclick="promptReview(${book.service_id})">Leave a Review</button>
                    </div>
                ` : ``}
            </div>
        `;
    }).join('');
}

function openBookingModal(id, name, price) {
    document.getElementById('modal-service-id').value = id;
    document.getElementById('modal-service-name').innerText = `Book ${name}`;
    document.getElementById('modal-service-price').innerText = `Price: ${UI.formatCurrency(price)}`;
    document.getElementById('booking-modal').style.display = 'flex';
}

function closeBookingModal() {
    document.getElementById('booking-modal').style.display = 'none';
}

document.getElementById('booking-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const serviceId = document.getElementById('modal-service-id').value;
    const startTime = document.getElementById('booking-time').value;

    try {
        const response = await fetch(`${API_BASE}/bookings/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ service_id: parseInt(serviceId), start_time: startTime })
        });

        if (response.ok) {
            UI.showToast('Booking confirmed!', 'success');
            closeBookingModal();
            switchTab('bookings');
        } else {
            const err = await response.json();
            UI.showToast(err.detail || 'Booking failed', 'error');
        }
    } catch (e) {
        UI.showToast('Network error', 'error');
    }
});

async function promptReview(serviceId) {
    const rating = prompt("Rate this service (1-5):", "5");
    if (!rating || rating < 1 || rating > 5) return;
    const comment = prompt("Comment (optional):");

    try {
        const response = await fetch(`${API_BASE}/reviews/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ service_id: serviceId, rating: parseInt(rating), comment })
        });
        if (response.ok) UI.showToast('Thank you for your feedback!', 'success');
        else UI.showToast('Submit failed', 'error');
    } catch (e) {
        UI.showToast('Network error', 'error');
    }
}

async function updateBookingStatus(id, status) {
    try {
        const response = await fetch(`${API_BASE}/bookings/${id}/status?status=${status}`, {
            method: 'PATCH',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
            UI.showToast(`Booking ${status}!`, 'success');
            loadData();
        } else {
            UI.showToast('Update failed', 'error');
        }
    } catch (e) {
        UI.showToast('Network error', 'error');
    }
}

function renderServices() {
    const grid = document.getElementById('dashboard-grid');
    if (state.services.length === 0) {
        grid.innerHTML = '<div class="glass-card" style="grid-column: 1/-1; text-align:center;"><h3>No services created</h3></div>';
        return;
    }

    grid.innerHTML = state.services.map(service => `
        <div class="glass-card">
            <span class="badge" style="margin-bottom: 1rem;">${service.category}</span>
            <h3 style="margin-bottom: 0.5rem;">${service.name}</h3>
            <p style="color: var(--text-secondary); margin-bottom: 1.5rem">${service.price} $ • ${service.duration} mins</p>
            <div style="border-top: 1px solid var(--card-border); padding-top: 1rem; font-size: 0.8rem; color: var(--text-secondary)">
                ${service.description || 'No description provided'}
            </div>
        </div>
    `).join('');
}

function renderAdminStats(stats) {
    const grid = document.getElementById('dashboard-grid');
    grid.innerHTML = `
        <div class="glass-card" style="text-align: center;">
            <p style="color: var(--text-secondary); margin-bottom: 0.5rem">Total Users</p>
            <h2 style="font-size: 3rem;">${stats.total_users}</h2>
        </div>
        <div class="glass-card" style="text-align: center;">
            <p style="color: var(--text-secondary); margin-bottom: 0.5rem">Total Bookings</p>
            <h2 style="font-size: 3rem;">${stats.total_bookings}</h2>
        </div>
        <div class="glass-card" style="text-align: center; border-color: var(--accent);">
            <p style="color: var(--text-secondary); margin-bottom: 0.5rem">Total Revenue</p>
            <h2 style="font-size: 3rem; color: var(--accent);">${UI.formatCurrency(stats.total_revenue)}</h2>
        </div>
    `;
}

function switchTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll('.tab-btn').forEach(t => t.classList.remove('active'));
    document.getElementById(`tab-${tab}`).classList.add('active');
    loadData();
}

function showCreateServiceModal() { document.getElementById('service-modal').style.display = 'flex'; }
function closeServiceModal() { document.getElementById('service-modal').style.display = 'none'; }

document.getElementById('service-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        name: document.getElementById('s-name').value,
        category: document.getElementById('s-cat').value,
        price: parseFloat(document.getElementById('s-price').value),
        duration: parseInt(document.getElementById('s-dur').value),
        description: document.getElementById('s-desc').value
    };

    try {
        const response = await fetch(`${API_BASE}/services/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            UI.showToast('Service ready!', 'success');
            closeServiceModal();
            loadData();
        } else {
            const err = await response.json();
            UI.showToast(err.detail || 'Creation failed', 'error');
        }
    } catch (error) {
        UI.showToast('Error occurred', 'error');
    }
});

function logout() {
    localStorage.removeItem('access_token');
    window.location.href = '/';
}

document.addEventListener('DOMContentLoaded', fetchMe);
