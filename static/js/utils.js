/**
 * UI Utility Helpers
 */

const UI = {
    /**
     * Show a premium toast notification
     */
    showToast: (message, type = 'info') => {
        let container = document.querySelector('.toast-container');
        if (!container) {
            container = document.createElement('div');
            container.className = 'toast-container';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;

        const colors = {
            success: '#10b981',
            error: '#f43f5e',
            info: '#6366f1'
        };

        toast.innerHTML = `
            <div style="width: 8px; height: 8px; border-radius: 50%; background: ${colors[type] || colors.info}"></div>
            <div style="flex: 1; font-weight: 500;">${message}</div>
        `;

        container.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(10px)';
            setTimeout(() => toast.remove(), 400);
        }, 4000);
    },

    /**
     * Show/Hide loading states
     */
    setLoading: (elementId, isLoading) => {
        const el = document.getElementById(elementId);
        if (!el) return;
        if (isLoading) {
            el.classList.add('loading-state');
            el.innerHTML = '<div class="skeleton-pulse" style="height: 200px; border-radius: 20px;"></div>';
        }
    },

    /**
     * Format currency
     */
    formatCurrency: (amount) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(amount);
    },

    /**
     * Format date
     */
    formatDate: (dateString) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
};

// Export to window
window.UI = UI;
