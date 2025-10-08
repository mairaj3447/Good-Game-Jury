// 🚨 IMMEDIATE CHECK - Only run on admin pages
(function() {
    const currentPage = window.location.pathname.split('/').pop();
    console.log('📄 Current page:', currentPage);
    
    if (currentPage !== 'admin.html' && !currentPage.includes('admin')) {
        console.log('🛑 admin.js: Not on admin page, stopping execution');
        return;
    }
    console.log('✅ admin.js: Running on admin page');
})();

// Admin System with JSON Data Integration and RAWG API
document.addEventListener('DOMContentLoaded', async function() {
    console.log('🚀 Initializing admin panel...');

    // RAWG API Configuration
    const RAWG_API_KEY = '382fa89b5adb43d2addedc7a97a3fcc5';
    const API_BASE_URL = 'https://api.rawg.io/api';
    
    let gamesCache = [];
    let currentGamesPage = 1;
    let totalGamesCount = 0;

    // CHECK ADMIN AUTHENTICATION FIRST
    const loggedInUser = localStorage.getItem("loggedInUser");
    const userRole = localStorage.getItem("userRole");
    
    console.log('🔐 Admin panel auth check:', { loggedInUser, userRole });
    
    if (!loggedInUser || userRole !== 'admin') {
        alert('❌ Access denied! Admin privileges required.');
        window.location.href = 'index.html';
        return;
    }

    // Ensure dataManager is available
    if (typeof dataManager === 'undefined') {
        console.error('❌ dataManager not found!');
        alert('Data manager not loaded. Please refresh the page.');
        return;
    }

    // Load JSON data if not already loaded
    if (!dataManager.loaded) {
        console.log('📥 Loading JSON data for admin...');
        await dataManager.loadData();
    }

    // Debug: Show what data we have
    dataManager.debugData();

    // DOM Elements - ADD NULL CHECKS
    const sections = document.querySelectorAll('.admin-section');
    const navLinks = document.querySelectorAll('.admin-nav a');
    const reviewFilter = document.getElementById('review-filter');
    const logoutBtn = document.getElementById('admin-logout');
    const closeModalBtns = document.querySelectorAll('.close-modal');

    console.log('🔍 DOM Elements found:');
    console.log('- Sections:', sections.length);
    console.log('- Nav links:', navLinks.length);
    console.log('- Review filter:', reviewFilter ? 'Found' : 'Not found');
    console.log('- Logout button:', logoutBtn ? 'Found' : 'Not found');
    console.log('- Close modal buttons:', closeModalBtns.length);

    // Show admin welcome
    const adminUser = dataManager.getUserByEmail(loggedInUser);
    if (adminUser) {
        console.log(`👋 Welcome, ${adminUser.name}!`);
        document.title = `Admin Panel - ${adminUser.name}`;
        // Update admin user display in header
        const adminUserElement = document.querySelector('.admin-user span');
        if (adminUserElement) {
            adminUserElement.textContent = adminUser.name;
        }
    }

    // Initialize dashboard stats
    await updateDashboardStats();

    // Navigation
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Remove active class from all links and sections
            navLinks.forEach(l => l.parentElement.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));
            
            // Add active class to clicked link
            this.parentElement.classList.add('active');
            
            // Show corresponding section
            const sectionId = this.getAttribute('href').substring(1);
            const targetSection = document.getElementById(sectionId);
            if (targetSection) {
                targetSection.classList.add('active');
            }
            
            // Load section-specific data
            if (sectionId === 'games') {
                loadGamesTable();
            } else if (sectionId === 'reviews') {
                loadReviewsTable();
            } else if (sectionId === 'users') {
                loadUsersTable();
                updateUserStats();
            } else if (sectionId === 'dashboard') {
                updateDashboardStats();
            }
        });
    });

    // Dark/Light Mode Toggle
const darkModeToggle = document.getElementById('dark-mode');
const settingsLogoutBtn = document.getElementById('settings-logout-btn'); // Updated ID
const headerLogoutBtn = document.getElementById('admin-logout'); // Header logout button

// Load current theme
if (darkModeToggle) {
    const savedTheme = localStorage.getItem('admin-theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const currentTheme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
    
    darkModeToggle.checked = currentTheme === 'dark';
    document.body.classList.toggle('dark-theme', currentTheme === 'dark');
    
    darkModeToggle.addEventListener('change', function() {
        if (this.checked) {
            document.body.classList.add('dark-theme');
            localStorage.setItem('admin-theme', 'dark');
            console.log('🌙 Dark mode enabled');
        } else {
            document.body.classList.remove('dark-theme');
            localStorage.setItem('admin-theme', 'light');
            console.log('☀️ Light mode enabled');
        }
    });
}

// Logout function
function logoutUser() {
    if (confirm('Are you sure you want to logout?')) {
        console.log('🚪 Logging out admin user...');
        
        // Clear admin authentication
        localStorage.removeItem("loggedInUser");
        localStorage.removeItem("userRole");
        
        // Redirect to main site and force reload
        console.log('🔄 Redirecting to main site...');
        window.location.href = 'index.html';
    }
}

// Settings logout button
if (settingsLogoutBtn) {
    settingsLogoutBtn.addEventListener('click', logoutUser);
    console.log('✅ Settings logout button initialized');
} else {
    console.log('❌ Settings logout button not found');
}

// Header logout button (if exists)
if (headerLogoutBtn) {
    headerLogoutBtn.addEventListener('click', logoutUser);
    console.log('✅ Header logout button initialized');
}

    // Fetch games from RAWG API
    async function fetchGamesFromRAWG(page = 1, search = '') {
        try {
            console.log(`🎮 Fetching games from RAWG API - Page: ${page}`);
            
            let url = `${API_BASE_URL}/games?key=${RAWG_API_KEY}&page=${page}&page_size=20`;
            
            if (search) {
                url += `&search=${encodeURIComponent(search)}`;
            }
            
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`API request failed: ${response.status}`);
            }
            
            const data = await response.json();
            console.log(`✅ Fetched ${data.results.length} games from RAWG API`);
            
            return {
                games: data.results,
                count: data.count,
                next: data.next,
                previous: data.previous
            };
        } catch (error) {
            console.error('❌ Error fetching games from RAWG:', error);
            showNotification('Failed to load games from RAWG API', 'error');
            return { games: [], count: 0, next: null, previous: null };
        }
    }

    // Update dashboard stats with RAWG data
    async function updateDashboardStats() {
        console.log('📊 Updating dashboard stats...');
        
        const users = dataManager.getUsersArray();
        const reviews = dataManager.getReviews();
        const pendingReviews = dataManager.getPendingReviews();
        
        // Fetch total games count from RAWG
        const gamesData = await fetchGamesFromRAWG(1, '');
        totalGamesCount = gamesData.count;

        // Calculate active users (logged in last 7 days)
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        const activeUsers = users.filter(user => {
            return user.lastLogin && new Date(user.lastLogin) > sevenDaysAgo;
        }).length;

        // Update stats in the UI
        const totalGamesEl = document.getElementById('total-games');
        const pendingReviewsEl = document.getElementById('pending-reviews');
        const totalUsersEl = document.getElementById('total-users');

        if (totalGamesEl) totalGamesEl.textContent = totalGamesCount.toLocaleString();
        if (pendingReviewsEl) pendingReviewsEl.textContent = pendingReviews.length;
        if (totalUsersEl) totalUsersEl.textContent = users.length;

        console.log('📈 Dashboard stats updated');
    }

    // Update user management stats
    function updateUserStats() {
        const users = dataManager.getUsersArray();
        const today = new Date().toDateString();
        
        // Calculate new users today
        const newUsersToday = users.filter(user => {
            if (!user.createdAt) return false;
            return new Date(user.createdAt).toDateString() === today;
        }).length;

        // Calculate active users now (last 24 hours)
        const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const activeUsersNow = users.filter(user => {
            return user.lastLogin && new Date(user.lastLogin) > twentyFourHoursAgo;
        }).length;

        // Update user stats
        const totalUsersCountEl = document.getElementById('total-users-count');
        const activeUsersCountEl = document.getElementById('active-users-count');
        const newUsersTodayEl = document.getElementById('new-users-today');

        if (totalUsersCountEl) totalUsersCountEl.textContent = users.length;
        if (activeUsersCountEl) activeUsersCountEl.textContent = activeUsersNow;
        if (newUsersTodayEl) newUsersTodayEl.textContent = newUsersToday;
    }

    // Load games table FROM RAWG API
    async function loadGamesTable() {
        const tableBody = document.getElementById('games-table-body');
        if (!tableBody) {
            console.error('❌ Games table body not found');
            return;
        }
        
        tableBody.innerHTML = '<tr><td colspan="7" class="loading">Loading games from RAWG API...</td></tr>';
        
        const gamesData = await fetchGamesFromRAWG(currentGamesPage);
        
        if (gamesData.games.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" class="empty-state">No games found</td></tr>';
            return;
        }
        
        tableBody.innerHTML = '';
        
        gamesData.games.forEach(game => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${game.id}</td>
                <td>
                    <img src="${game.background_image || 'https://via.placeholder.com/50x50?text=No+Image'}" 
                         alt="${game.name}" 
                         class="table-cover"
                         onerror="this.src='https://via.placeholder.com/50x50?text=No+Image'">
                </td>
                <td>
                    <strong>${game.name}</strong>
                    <br><small>Released: ${game.released || 'TBA'}</small>
                </td>
                <td>${game.developers ? game.developers.map(d => d.name).join(', ') : 'N/A'}</td>
                <td>
                    <div style="color: gold;">
                        ${game.rating ? '★'.repeat(Math.round(game.rating)) : '☆'}
                    </div>
                    <small>${game.rating ? game.rating.toFixed(1) + '/5' : 'N/A'}</small>
                </td>
                <td>
                    <span class="status-badge status-approved">Active</span>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn view-game" data-id="${game.id}" title="View Game">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="action-btn" title="Edit Game" disabled>
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn" title="Delete Game" disabled>
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            `;
            tableBody.appendChild(row);
        });
        
        console.log(`✅ Games table loaded: ${gamesData.games.length} games from RAWG API`);
    }

    // Load reviews table FROM JSON (via dataManager)
    function loadReviewsTable(filter = 'all') {
        const tableBody = document.getElementById('reviews-table-body');
        if (!tableBody) {
            console.error('❌ Reviews table body not found');
            return;
        }
        
        tableBody.innerHTML = '';
        
        let reviewsToShow = dataManager.getReviews();
        
        // Apply filter
        if (filter !== 'all') {
            reviewsToShow = reviewsToShow.filter(r => r.status === filter);
        }
        
        console.log(`📝 Loading ${reviewsToShow.length} reviews (filter: ${filter})`);
        
        if (reviewsToShow.length === 0) {
            const row = document.createElement('tr');
            row.innerHTML = `<td colspan="7" class="empty-state">No ${filter !== 'all' ? filter : ''} reviews found</td>`;
            tableBody.appendChild(row);
            return;
        }
        
        reviewsToShow.forEach(review => {
            const user = dataManager.getUserByEmail(review.user);
            const userName = user ? user.name : review.user;
            const gameTitle = getGameTitle(review.gameId);
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${review.id}</td>
                <td>
                    <strong>${gameTitle}</strong>
                    <br><small>ID: ${review.gameId}</small>
                </td>
                <td>
                    <strong>${userName}</strong>
                    <br><small>${review.user}</small>
                </td>
                <td>
                    <div style="color: gold; font-size: 16px;">
                        ${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}
                    </div>
                    <small>${review.rating}/5</small>
                </td>
                <td>
                    <div class="review-preview">${review.review}</div>
                    <small>${review.review.length > 100 ? '...' : ''}</small>
                </td>
                <td>
                    <span class="status-badge status-${review.status}">
                        ${review.status.charAt(0).toUpperCase() + review.status.slice(1)}
                    </span>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn view-review" data-id="${review.id}" title="View Review">
                            <i class="fas fa-eye"></i>
                        </button>
                        ${review.status === 'pending' ? `
                            <button class="action-btn approve-review" data-id="${review.id}" title="Approve Review">
                                <i class="fas fa-check"></i>
                            </button>
                            <button class="action-btn reject-review" data-id="${review.id}" title="Reject Review">
                                <i class="fas fa-times"></i>
                            </button>
                        ` : ''}
                        ${review.status === 'approved' ? `
                            <button class="action-btn reject-review" data-id="${review.id}" title="Reject Review">
                                <i class="fas fa-times"></i>
                            </button>
                        ` : ''}
                        ${review.status === 'rejected' ? `
                            <button class="action-btn approve-review" data-id="${review.id}" title="Approve Review">
                                <i class="fas fa-check"></i>
                            </button>
                        ` : ''}
                    </div>
                </td>
            `;
            tableBody.appendChild(row);
        });
        
        // Add event listeners to action buttons
        document.querySelectorAll('.view-review').forEach(btn => {
            btn.addEventListener('click', () => viewReview(btn.dataset.id));
        });
        
        document.querySelectorAll('.approve-review').forEach(btn => {
            btn.addEventListener('click', () => approveReview(btn.dataset.id));
        });
        
        document.querySelectorAll('.reject-review').forEach(btn => {
            btn.addEventListener('click', () => rejectReview(btn.dataset.id));
        });
        
        console.log(`✅ Reviews table loaded: ${reviewsToShow.length} reviews`);
    }

    // Load users table FROM JSON (via dataManager)
    function loadUsersTable() {
        const usersTableBody = document.getElementById('users-table-body');
        if (!usersTableBody) {
            console.error('❌ Users table body not found');
            return;
        }
        
        usersTableBody.innerHTML = '';
        
        const users = dataManager.getUsersArray();
        
        console.log(`👥 Loading ${users.length} users`);
        
        if (users.length === 0) {
            const row = document.createElement('tr');
            row.innerHTML = `<td colspan="6" class="empty-state">No users found</td>`;
            usersTableBody.appendChild(row);
            return;
        }
        
        users.forEach(user => {
            const lastLoginDate = user.lastLogin ? new Date(user.lastLogin) : null;
            const createdDate = user.createdAt ? new Date(user.createdAt) : null;
            const isActive = lastLoginDate && (Date.now() - lastLoginDate.getTime() < 7 * 24 * 60 * 60 * 1000);
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>
                    <strong>${user.email}</strong>
                    ${user.isAdmin ? '<br><small class="admin-tag">👑 Admin</small>' : ''}
                </td>
                <td>${user.name || 'N/A'}</td>
                <td>
                    ${createdDate ? createdDate.toLocaleDateString() : 'N/A'}
                    ${createdDate ? `<br><small>${createdDate.toLocaleTimeString()}</small>` : ''}
                </td>
                <td>
                    ${lastLoginDate ? lastLoginDate.toLocaleDateString() : 'Never'}
                    ${lastLoginDate ? `<br><small>${lastLoginDate.toLocaleTimeString()}</small>` : ''}
                </td>
                <td>
                    <span class="status-badge ${isActive ? 'status-approved' : 'status-pending'}">
                        ${isActive ? '🟢 Online' : '🔴 Offline'}
                    </span>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn view-user" data-email="${user.email}" title="View User">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="action-btn" title="Edit User" disabled>
                            <i class="fas fa-edit"></i>
                        </button>
                    </div>
                </td>
            `;
            usersTableBody.appendChild(row);
        });
        
        // Add event listeners to user view buttons
        document.querySelectorAll('.view-user').forEach(btn => {
            btn.addEventListener('click', () => viewUser(btn.dataset.email));
        });
        
        console.log(`✅ Users table loaded: ${users.length} users`);
    }

    // Helper function to get game titles
    function getGameTitle(gameId) {
        const gameTitles = {
            3498: "The Witcher 3: Wild Hunt",
            4200: "Portal 2", 
            3328: "The Witcher 3: Wild Hunt",
            5679: "The Elder Scrolls V: Skyrim",
            5286: "The Last of Us",
            13536: "Fall Guys: Ultimate Knockout",
            58134: "Cyberpunk 2077",
            27586: "Dark Souls III",
            802: "Counter-Strike: Global Offensive",
            11959: "Stardew Valley"
        };
        return gameTitles[gameId] || `Game #${gameId}`;
    }

    // View review FROM JSON
    function viewReview(id) {
        console.log(`👀 Viewing review: ${id}`);
        
        const reviews = dataManager.getReviews();
        const review = reviews.find(r => r.id == id);
        
        if (!review) {
            alert('❌ Review not found!');
            return;
        }
        
        const user = dataManager.getUserByEmail(review.user);
        const userName = user ? user.name : review.user;
        const gameTitle = getGameTitle(review.gameId);
        
        // Populate review modal
        document.getElementById('review-game-title').textContent = gameTitle;
        document.getElementById('review-user').textContent = `${userName} (${review.user})`;
        document.getElementById('review-date').textContent = new Date(review.date).toLocaleDateString();
        document.getElementById('review-full-content').textContent = review.review;
        
        const starsContainer = document.getElementById('review-rating-stars');
        starsContainer.innerHTML = '';
        for (let i = 0; i < 5; i++) {
            const star = document.createElement('i');
            star.className = i < review.rating ? 'fas fa-star' : 'far fa-star';
            star.style.color = 'gold';
            star.style.margin = '0 2px';
            starsContainer.appendChild(star);
        }
        
        // Update action buttons based on current status
        const reviewActions = document.querySelector('.review-actions');
        if (reviewActions) {
            let actionsHTML = '';
            
            if (review.status === 'pending') {
                actionsHTML = `
                    <button class="btn-approve" onclick="approveReview('${review.id}')">
                        <i class="fas fa-check"></i> Approve Review
                    </button>
                    <button class="btn-reject" onclick="rejectReview('${review.id}')">
                        <i class="fas fa-times"></i> Reject Review
                    </button>
                `;
            } else if (review.status === 'approved') {
                actionsHTML = `
                    <button class="btn-reject" onclick="rejectReview('${review.id}')">
                        <i class="fas fa-times"></i> Reject Review
                    </button>
                `;
            } else if (review.status === 'rejected') {
                actionsHTML = `
                    <button class="btn-approve" onclick="approveReview('${review.id}')">
                        <i class="fas fa-check"></i> Approve Review
                    </button>
                `;
            }
            
            actionsHTML += `<button class="btn-secondary close-modal">Close</button>`;
            reviewActions.innerHTML = actionsHTML;
        }
        
        openModal(reviewModal);
        console.log(`✅ Review modal opened for: ${id}`);
    }

    // View user details
    function viewUser(email) {
        console.log(`👀 Viewing user: ${email}`);
        
        const user = dataManager.getUserByEmail(email);
        if (!user) {
            alert('❌ User not found!');
            return;
        }
        
        // Populate user modal
        document.getElementById('user-detail-name').textContent = user.name || 'No Name';
        document.getElementById('user-detail-email').textContent = user.email;
        
        const lastLoginDate = user.lastLogin ? new Date(user.lastLogin) : null;
        const isActive = lastLoginDate && (Date.now() - lastLoginDate.getTime() < 7 * 24 * 60 * 60 * 1000);
        document.getElementById('user-detail-status').textContent = isActive ? 'Online' : 'Offline';
        document.getElementById('user-detail-status').className = `status-badge ${isActive ? 'status-approved' : 'status-pending'}`;
        
        // Calculate user stats
        const userReviews = dataManager.getReviews().filter(r => r.user === email);
        const joinedDate = user.createdAt ? new Date(user.createdAt) : new Date();
        const daysSinceJoined = Math.floor((Date.now() - joinedDate.getTime()) / (1000 * 60 * 60 * 24));
        
        document.getElementById('user-reviews-count').textContent = userReviews.length;
        document.getElementById('user-favorites-count').textContent = user.favorites ? user.favorites.length : 0;
        document.getElementById('user-joined-days').textContent = daysSinceJoined;
        
        // Populate recent activity
        const activityList = document.getElementById('user-activity-list');
        activityList.innerHTML = '';
        
        if (userReviews.length === 0) {
            activityList.innerHTML = '<div class="empty-state">No recent activity</div>';
        } else {
            const recentReviews = userReviews
                .sort((a, b) => new Date(b.date) - new Date(a.date))
                .slice(0, 5);
            
            recentReviews.forEach(review => {
                const gameTitle = getGameTitle(review.gameId);
                const activityItem = document.createElement('div');
                activityItem.className = 'activity-item';
                activityItem.innerHTML = `
                    <i class="fas fa-star"></i>
                    <span>Reviewed "${gameTitle}" - ${new Date(review.date).toLocaleDateString()}</span>
                `;
                activityList.appendChild(activityItem);
            });
        }
        
        openModal(userModal);
        console.log(`✅ User modal opened for: ${email}`);
    }

    // Approve review IN JSON
    function approveReview(id) {
        console.log(`✅ Approving review: ${id}`);
        
        const success = dataManager.updateReviewStatus(id, 'approved');
        if (success) {
            // Reload the current filter
            const currentFilter = reviewFilter ? reviewFilter.value : 'all';
            loadReviewsTable(currentFilter);
            updateDashboardStats();
            closeModal(reviewModal);
            
            // Show success message
            showNotification(`Review ${id} approved successfully!`, 'success');
        } else {
            showNotification(`Failed to approve review ${id}`, 'error');
        }
    }

    // Reject review IN JSON
    function rejectReview(id) {
        console.log(`❌ Rejecting review: ${id}`);
        
        const success = dataManager.updateReviewStatus(id, 'rejected');
        if (success) {
            // Reload the current filter
            const currentFilter = reviewFilter ? reviewFilter.value : 'all';
            loadReviewsTable(currentFilter);
            updateDashboardStats();
            closeModal(reviewModal);
            
            // Show success message
            showNotification(`Review ${id} rejected successfully!`, 'success');
        } else {
            showNotification(`Failed to reject review ${id}`, 'error');
        }
    }

    // Modal functions
    function openModal(modal) {
        if (modal) {
            modal.classList.add('active');
            console.log(`📂 Modal opened: ${modal.id}`);
        }
    }

    function closeModal(modal) {
        if (modal) {
            modal.classList.remove('active');
            console.log(`📂 Modal closed: ${modal.id}`);
        }
    }

    // Close modal buttons
    closeModalBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const modal = this.closest('.admin-modal');
            closeModal(modal);
        });
    });

    // Close modal when clicking outside
    window.addEventListener('click', function(e) {
        if (e.target.classList.contains('admin-modal')) {
            closeModal(e.target);
        }
    });

    // Notification system
    function showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `admin-notification admin-notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas fa-${type === 'success' ? 'check' : type === 'error' ? 'exclamation-triangle' : 'info'}"></i>
                <span>${message}</span>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        // Show notification
        setTimeout(() => notification.classList.add('show'), 100);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    // Make functions global for modal buttons
    window.approveReview = approveReview;
    window.rejectReview = rejectReview;

    // Initialize all tables
    loadGamesTable();
    loadReviewsTable();
    loadUsersTable();
    updateUserStats();
    
    console.log('✅ Admin panel fully initialized!');
});

// Dark/Light Mode Toggle
const darkModeToggle = document.getElementById('dark-mode');
const settingsLogoutBtn = document.getElementById('settings-logout');

// Load current theme
if (darkModeToggle) {
    // Check if user has a theme preference, otherwise use system preference
    const savedTheme = localStorage.getItem('admin-theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const currentTheme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
    
    darkModeToggle.checked = currentTheme === 'dark';
    document.body.classList.toggle('dark-theme', currentTheme === 'dark');
    
    darkModeToggle.addEventListener('change', function() {
        if (this.checked) {
            document.body.classList.add('dark-theme');
            localStorage.setItem('admin-theme', 'dark');
            console.log('🌙 Dark mode enabled');
        } else {
            document.body.classList.remove('dark-theme');
            localStorage.setItem('admin-theme', 'light');
            console.log('☀️ Light mode enabled');
        }
    });
}

// Settings logout
if (settingsLogoutBtn) {
    settingsLogoutBtn.addEventListener('click', function() {
        if (confirm('Are you sure you want to logout?')) {
            localStorage.removeItem("loggedInUser");
            localStorage.removeItem("userRole");
            window.location.href = 'index.html';
        }
    });

}
