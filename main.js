// API key for RAWG.io
const RAWG_API_KEY = '382fa89b5adb43d2addedc7a97a3fcc5'; 
const API_BASE_URL = 'https://api.rawg.io/api';

// DOM elements
const topGamesContainer = document.getElementById('top-games');
const mostPlayedContainer = document.getElementById('most-played');
const mostCriticizedContainer = document.getElementById('most-criticized');
const reviewsContainer = document.getElementById('reviews');
const favoritesContainer = document.getElementById('favorites-carousel');
const loginPopup = document.getElementById('login-popup');
const registerPopup = document.getElementById('register-popup');
const reviewPopup = document.getElementById('review-popup');
const gameDetailsPopup = document.getElementById('game-details-popup');
const genreOverlay = document.getElementById('genre-games-overlay');
const discoverBtn = document.getElementById('discover-btn');
const dropdownContent = document.querySelector('.dropdown-content');
const profilePopup = document.getElementById('profile-popup');
const settingsPopup = document.getElementById('settings-popup');
const settingsBtn = document.getElementById('settings-btn');
const myReviewsPopup = document.getElementById('my-reviews-popup');
const myFavoritesPopup = document.getElementById('my-favorites-popup');
const myReviewsContainer = document.getElementById('my-reviews-container');
const myFavoritesContainer = document.getElementById('my-favorites-container');
const globalThemeToggle = document.getElementById('global-theme-toggle');
const editProfileBtn = document.getElementById('edit-profile-btn');
const viewReviewsBtn = document.getElementById('view-reviews-btn');
const viewFavoritesBtn = document.getElementById('view-favorites-btn');
const logoutSettingsBtn = document.getElementById('logout-settings-btn');

// Global variables0
let favorites = JSON.parse(localStorage.getItem('favorites')) || [];
let allGames = [];
let selectedRating = 0;
let currentGameId = null;
let userReviews = JSON.parse(localStorage.getItem('userReviews')) || {};

// ===============================
// INITIALIZATION
// ===============================
document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 Initializing application...');
    
    // Wait for dataManager to load JSON data
    if (typeof dataManager !== 'undefined') {
        await dataManager.loadData();
        console.log('✅ Data manager loaded');
    } else {
        console.error('❌ dataManager not found');
    }
    
    displayGames();
    initPopups();
    initSlideshow();
    initReviewTabs();
    initReviewPopup();
    initDiscoverDropdown();
    
    // Load reviews with a slight delay to ensure everything is ready
    setTimeout(() => {
        loadReviews();
    }, 500);
    
     updateCommunityStats();

    initSettings();
    
    // Check if user is already logged in
    checkLoginStatus();
    
    console.log('🔧 Initialization complete');
});

// ===============================
// AUTHENTICATION & USER MANAGEMENT 
// ===============================
function initPopups() {
    console.log('🔧 Initializing popups...');

    // Login form - FIXED
    const loginForm = document.getElementById("login-form");
    if (loginForm) {
        loginForm.addEventListener("submit", handleLogin);
        console.log('✅ Login form initialized');
    } else {
        console.error('❌ Login form not found! Check your HTML ID');
    }

    // Register form
    const registerForm = document.getElementById("register-form");
    if (registerForm) {
        registerForm.addEventListener("submit", handleRegister);
    }

    // Navbar buttons
    const loginNavBtn = document.getElementById('login-btn');
    const registerNavBtn = document.getElementById('signup-btn');

    if (loginNavBtn) {
        loginNavBtn.addEventListener('click', e => {
            e.preventDefault();
            console.log('🔑 Login button clicked');
            loginPopup.classList.add('active');
        });
    }

    if (registerNavBtn) {
        registerNavBtn.addEventListener('click', e => {
            e.preventDefault();
            registerPopup.classList.add('active');
        });
    }

    // Switch between login/register
    const showRegisterBtn = document.getElementById('show-register');
    const showLoginBtn = document.getElementById('show-login');

    if (showRegisterBtn) {
        showRegisterBtn.addEventListener('click', e => {
            e.preventDefault();
            loginPopup.classList.remove('active');
            registerPopup.classList.add('active');
        });
    }

    if (showLoginBtn) {
        showLoginBtn.addEventListener('click', e => {
            e.preventDefault();
            registerPopup.classList.remove('active');
            loginPopup.classList.add('active');
        });
    }

    // Close buttons
    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            btn.closest('.popup-overlay').classList.remove('active');
        });
    });

    // Close when clicking overlay
    [loginPopup, registerPopup].forEach(popup => {
        if (popup) {
            popup.addEventListener('click', e => {
                if (e.target === popup) {
                    popup.classList.remove('active');
                }
            });
        }
    });
}

// FIXED LOGIN HANDLER
function handleLogin(e) {
    e.preventDefault();
    console.log('🔐 Login form submitted');

    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value;

    console.log('📧 Login attempt for:', email);

    if (!email || !password) {
        alert('❌ Please enter both email and password');
        return;
    }

    // Check for user in JSON data
    const user = dataManager.getUserByEmail(email);
    
    if (!user) {
        console.log('❌ User not found:', email);
        alert('❌ No account found with this email. Please register first.');
        return;
    }

    console.log('👤 User found:', user.name);
    console.log('🔑 Checking password...');

    if (user.password !== password) {
        console.log('❌ Invalid password for:', email);
        alert('❌ Invalid password!');
        return;
    }

    // SUCCESSFUL LOGIN
    console.log('✅ Login successful for:', user.name);
    
    // Store session
    localStorage.setItem('loggedInUser', email);
    localStorage.setItem('userRole', user.isAdmin ? 'admin' : 'user');
    
    // Update user last login
    user.lastLogin = new Date().toISOString();
    dataManager.saveUser(user);

    alert(`✅ Welcome back, ${user.name}!`);
    loginPopup.classList.remove('active');
    
    // Clear form
    const loginForm = document.getElementById("login-form");
    if (loginForm) loginForm.reset();

    // Update UI
    updateUIAfterAuth();
    
    // Redirect admin to admin panel
    if (user.isAdmin) {
        console.log('👑 Admin detected, redirecting to admin panel...');
        setTimeout(() => {
            window.location.href = 'admin.html';
        }, 1000);
    }
}

function handleRegister(e) {
    e.preventDefault();
    console.log('📝 Register form submitted');

    const email = document.getElementById('register-email').value.trim().toLowerCase();
    const password = document.getElementById('register-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    // Validation
    if (!email || !password) {
        alert('❌ Please fill in all fields');
        return;
    }

    if (password !== confirmPassword) {
        alert('❌ Passwords do not match!');
        return;
    }

    if (password.length < 6) {
        alert('❌ Password must be at least 6 characters long!');
        return;
    }

    // Check if user already exists
    const existingUser = dataManager.getUserByEmail(email);
    if (existingUser) {
        alert('❌ User with this email already exists!');
        return;
    }

    // Create new user
    const newUser = {
        id: 'u' + (dataManager.getUsersArray().length + 100),
        name: email.split('@')[0],
        email: email,
        password: password,
        theme: 'light',
        icon: 'default',
        isAdmin: false,
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString()
    };

    // Save user
    dataManager.saveUser(newUser);
    console.log('✅ New user registered:', newUser);

    alert('✅ Registration successful! Please login.');
    registerPopup.classList.remove('active');
    
    // Clear form
    const registerForm = document.getElementById("register-form");
    if (registerForm) registerForm.reset();
    
    loginPopup.classList.add('active');
}

function checkLoginStatus() {
    const loggedInUser = localStorage.getItem('loggedInUser');
    console.log('🔍 Checking login status:', loggedInUser);

    if (loggedInUser) {
        const user = dataManager.getUserByEmail(loggedInUser);
        if (user) {
            updateUIAfterAuth();
            console.log('✅ User is logged in:', user.name);
        } else {
            console.log('❌ User not found in database, logging out');
            logout();
        }
    } else {
        console.log('❌ No user logged in');
        resetNavbar();
    }
}

// Add this debug function to test
window.testLogin = function() {
    console.log('=== LOGIN TEST ===');
    console.log('Available users from JSON:');
    dataManager.getUsersArray().forEach(user => {
        console.log(`- ${user.email} (${user.name}) - Password: ${user.password}`);
    });
    console.log('Test with: admin@example.com / adminpass');
    console.log('Test with: alice@example.com / alice123');
    console.log('==================');
};

function updateUIAfterAuth() {
    const loggedInUser = localStorage.getItem('loggedInUser');
    const userRole = localStorage.getItem('userRole');
    const user = dataManager.getUserByEmail(loggedInUser);

    console.log('🎨 Updating UI for:', user);

    if (user) {
        updateNavbarWithProfile(user.name || user.email, userRole === 'admin');
        updateHeartIcons();
        showFavoritesSection();
        applyTheme(user.theme || 'light');
    }
}

function updateNavbarWithProfile(name, isAdmin = false) {
    const loginItem = document.getElementById('login-btn')?.parentElement;
    const signupItem = document.getElementById('signup-btn')?.parentElement;

    if (loginItem && signupItem) {
        loginItem.style.display = 'none';
        signupItem.style.display = 'none';
        
         // Create profile button
        const userNavArea = document.getElementById('user-nav-area');
        if (userNavArea) {
       const roleBadge = isAdmin ? ' <span class="admin-badge">Admin</span>' : '';
            userNavArea.innerHTML = `
                <a href="#" id="profile-btn">
                    <i class="fas fa-user"></i> ${name}${roleBadge}
                </a>
            `;

            // Add profile click event
            const profileBtn = document.getElementById('profile-btn');
            if (profileBtn) {
                profileBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    showProfilePopup();
                });
            }
        }
    }
    
    // Show settings icon when logged in
    if (document.getElementById('settings-icon')) {
        document.getElementById('settings-icon').style.display = 'list-item';
    }
}

function resetNavbar() {
    const loginItem = document.getElementById('login-btn')?.parentElement;
    const signupItem = document.getElementById('signup-btn')?.parentElement;
    const userNavArea = document.getElementById('user-nav-area');

    if (loginItem && signupItem && userNavArea) {
        // Show both login and signup buttons
        loginItem.style.display = 'list-item';
        signupItem.style.display = 'list-item';
        
        // Reset user nav area to original state
        userNavArea.innerHTML = `
            <a href="#" id="login-btn">Login</a>
            <a href="#" id="signup-btn">Signup</a>
        `;
        
        // Re-attach login event
        const newLoginBtn = document.getElementById('login-btn');
        if (newLoginBtn) {
            newLoginBtn.addEventListener('click', e => {
                e.preventDefault();
                loginPopup.classList.add('active');
            });
        }
        
        // Re-attach signup event
        const newSignupBtn = document.getElementById('signup-btn');
        if (newSignupBtn) {
            newSignupBtn.addEventListener('click', e => {
                e.preventDefault();
                registerPopup.classList.add('active');
            });
        }
    }
    
    // Hide settings icon when logged out
    if (document.getElementById('settings-icon')) {
        document.getElementById('settings-icon').style.display = 'none';
    }
}

function logout() {
    console.log('🚪 Logging out...');
    localStorage.removeItem('loggedInUser');
    localStorage.removeItem('userRole');
    favorites = [];
    localStorage.removeItem('favorites');
    
    // Reset all heart icons to empty state
    resetHeartIcons();
    
    resetNavbar();
    hideFavoritesSection();
    applyTheme('light');
    
    // Close all popups
    [profilePopup, settingsPopup, myReviewsPopup, myFavoritesPopup].forEach(popup => {
        if (popup) popup.classList.remove('active');
    });
    
    alert('✅ Logged out successfully!');
}

// Add this new function to reset heart icons
function resetHeartIcons() {
    const heartIcons = document.querySelectorAll('.heart-icon');
    
    heartIcons.forEach(icon => {
        // Reset to empty heart and add disabled class
        icon.classList.remove('fas', 'favorited');
        icon.classList.add('far', 'disabled');
        icon.style.cursor = 'not-allowed';
        
        // Remove any click events that might interfere
        icon.onclick = null;
    });
    
    console.log('💔 All heart icons reset to empty state');
}

// ===============================
// PROFILE & SETTINGS
// ===============================
function initSettings() {
    // Settings button click
    if (settingsBtn) {
        settingsBtn.addEventListener('click', (e) => {
            e.preventDefault();
            showSettingsPopup();
        });
    }

    // Global theme toggle
    if (globalThemeToggle) {
        globalThemeToggle.addEventListener('change', function() {
            const theme = this.checked ? 'dark' : 'light';
            applyTheme(theme);
            
            // Save theme preference
            const loggedInUser = localStorage.getItem("loggedInUser");
            if (loggedInUser) {
                const user = dataManager.getUserByEmail(loggedInUser);
                if (user) {
                    user.theme = theme;
                    dataManager.saveUser(user);
                }
            }
        });
    }

    // Edit profile button
    if (editProfileBtn) {
        editProfileBtn.addEventListener('click', () => {
            settingsPopup.classList.remove('active');
            showProfilePopup();
        });
    }

    // View reviews button
    if (viewReviewsBtn) {
        viewReviewsBtn.addEventListener('click', () => {
            settingsPopup.classList.remove('active');
            showMyReviews();
        });
    }

    // View favorites button
    if (viewFavoritesBtn) {
        viewFavoritesBtn.addEventListener('click', () => {
            settingsPopup.classList.remove('active');
            showMyFavorites();
        });
    }

    // Logout from settings
    if (logoutSettingsBtn) {
        logoutSettingsBtn.addEventListener('click', () => {
            settingsPopup.classList.remove('active');
            logout();
        });
    }

    // Close popups when clicking outside
    [settingsPopup, myReviewsPopup, myFavoritesPopup, profilePopup].forEach(popup => {
        if (popup) {
            popup.addEventListener('click', (e) => {
                if (e.target === popup) {
                    popup.classList.remove('active');
                }
            });
        }
    });

    // Close buttons
    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const popup = this.closest('.popup-overlay');
            if (popup) popup.classList.remove('active');
        });
    });
}

function showProfilePopup() {
    loadUserProfile();
    profilePopup.classList.add('active');
}

function loadUserProfile() {
    const loggedInUser = localStorage.getItem("loggedInUser");
    const user = dataManager.getUserByEmail(loggedInUser);
    
    if (user && document.getElementById('profile-name')) {
        document.getElementById('profile-name').value = user.name || user.email.split('@')[0];
        document.getElementById('profile-email').value = user.email;
        
        // Set theme toggle
        const themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) {
            themeToggle.checked = user.theme === 'dark';
        }
    }
}

function saveProfile() {
    const loggedInUser = localStorage.getItem("loggedInUser");
    const user = dataManager.getUserByEmail(loggedInUser);
    
    if (user && document.getElementById('profile-name')) {
        user.name = document.getElementById('profile-name').value;
        user.theme = document.getElementById('theme-toggle').checked ? 'dark' : 'light';
        
        dataManager.saveUser(user);
        
        alert("✅ Profile updated successfully!");
        profilePopup.classList.remove('active');
        updateNavbarWithProfile(user.name, user.isAdmin);
        applyTheme(user.theme);
    }
}

function applyTheme(theme) {
    document.body.classList.remove('dark-theme', 'light-theme');
    if (theme === 'dark') {
        document.body.classList.add('dark-theme');
    }
    
    // Update theme toggles
    const themeToggles = [globalThemeToggle, document.getElementById('theme-toggle')];
    themeToggles.forEach(toggle => {
        if (toggle) {
            toggle.checked = theme === 'dark';
        }
    });
}

function showSettingsPopup() {
    const loggedInUser = localStorage.getItem("loggedInUser");
    const user = dataManager.getUserByEmail(loggedInUser);
    
    if (globalThemeToggle && user) {
        globalThemeToggle.checked = user.theme === 'dark';
    }
    settingsPopup.classList.add('active');
}

function showMyReviews() {
    myReviewsPopup.classList.add('active');
    loadMyReviews();
}

function showMyFavorites() {
    myFavoritesPopup.classList.add('active');
    loadMyFavorites();
}

function loadMyReviews() {
    const userEmail = localStorage.getItem("loggedInUser");
    const userReviews = JSON.parse(localStorage.getItem('userReviews')) || {};
    
    if (!myReviewsContainer) return;
    
    if (!userEmail || !userReviews[userEmail]) {
        myReviewsContainer.innerHTML = `
            <div class="no-reviews">
                <i class="far fa-star"></i>
                <h3>No Reviews Yet</h3>
                <p>You haven't written any reviews yet.</p>
            </div>
        `;
        return;
    }

    const userGameReviews = userReviews[userEmail];
    const gameIds = Object.keys(userGameReviews);
    
    if (gameIds.length === 0) {
        myReviewsContainer.innerHTML = `
            <div class="no-reviews">
                <i class="far fa-star"></i>
                <h3>No Reviews Yet</h3>
                <p>You haven't written any reviews yet.</p>
            </div>
        `;
        return;
    }

    myReviewsContainer.innerHTML = '<div class="loading">Loading your reviews...</div>';

    // Fetch game details for each reviewed game
    Promise.all(
        gameIds.map(async (gameId) => {
            const game = await fetchGameDetails(gameId);
            const review = userGameReviews[gameId];
            return { game, review };
        })
    ).then(reviewsWithGames => {
        myReviewsContainer.innerHTML = '';
        
        reviewsWithGames.forEach(({ game, review }) => {
            if (!game) return;
            
            const reviewItem = document.createElement('div');
            reviewItem.className = 'review-item';
            reviewItem.innerHTML = `
                <div class="review-game-title">${game.name}</div>
                <div class="review-rating-stars">
                    ${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}
                    <span style="margin-left: 10px; color: #666;">${review.rating}/5</span>
                </div>
                <div class="review-text">${review.review}</div>
                <div class="review-date">
                    Reviewed on: ${new Date(review.date).toLocaleDateString()}
                </div>
                <button class="edit-review-btn" data-game-id="${game.id}">
                    <i class="fas fa-edit"></i> Edit Review
                </button>
            `;
            
            // Add click event to edit review button
            const editBtn = reviewItem.querySelector('.edit-review-btn');
            editBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                myReviewsPopup.classList.remove('active');
                showGameDetails(game.id);
            });
            
            reviewItem.addEventListener('click', () => {
                myReviewsPopup.classList.remove('active');
                showGameDetails(game.id);
            });
            myReviewsContainer.appendChild(reviewItem);
        });
    }).catch(error => {
        console.error('Error loading user reviews:', error);
        myReviewsContainer.innerHTML = '<div class="error">Failed to load reviews</div>';
    });
}

function loadMyFavorites() {
    const favorites = JSON.parse(localStorage.getItem('favorites')) || [];
    
    if (!myFavoritesContainer) return;
    
    if (favorites.length === 0) {
        myFavoritesContainer.innerHTML = `
            <div class="no-favorites">
                <i class="far fa-heart"></i>
                <h3>No Favorites Yet</h3>
                <p>You haven't added any games to favorites yet.</p>
            </div>
        `;
        return;
    }

    myFavoritesContainer.innerHTML = '<div class="loading">Loading your favorites...</div>';

    // Fetch game details for each favorite
    Promise.all(
        favorites.map(async (gameId) => {
            const game = await fetchGameDetails(gameId);
            return game;
        })
    ).then(favoriteGames => {
        myFavoritesContainer.innerHTML = '';
        
        favoriteGames.forEach((game) => {
            if (!game) return;
            
            const favoriteItem = document.createElement('div');
            favoriteItem.className = 'favorite-item';
            favoriteItem.innerHTML = `
                <div class="favorite-game-image">
                    <img src="${game.background_image || 'https://via.placeholder.com/80x60?text=No+Img'}" 
                         alt="${game.name}"
                         onerror="this.src='https://via.placeholder.com/80x60?text=No+Img'">
                </div>
                <div class="favorite-game-info">
                    <div class="favorite-game-title">${game.name}</div>
                    <div class="favorite-game-rating">
                        <span class="rating-stars">${'★'.repeat(Math.floor(game.rating || 0))}${'☆'.repeat(5 - Math.floor(game.rating || 0))}</span>
                        <span class="rating-value">${game.rating || 'N/A'}/5</span>
                    </div>
                    <div class="favorite-game-released">Released: ${game.released || 'TBA'}</div>
                </div>
                <div class="favorite-actions">
                    <button class="remove-favorite-btn" data-game-id="${game.id}" title="Remove from favorites">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `;
            
            // Add click event to remove favorite button
            const removeBtn = favoriteItem.querySelector('.remove-favorite-btn');
            removeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const gameId = parseInt(e.target.closest('.remove-favorite-btn').dataset.gameId);
                toggleFavorite(gameId);
                loadMyFavorites(); // Reload the list
            });
            
            favoriteItem.addEventListener('click', () => {
                myFavoritesPopup.classList.remove('active');
                showGameDetails(game.id);
            });
            myFavoritesContainer.appendChild(favoriteItem);
        });
    }).catch(error => {
        console.error('Error loading favorites:', error);
        myFavoritesContainer.innerHTML = '<div class="error">Failed to load favorites</div>';
    });
}

// ===============================
// GAMES & FAVORITES
// ===============================
async function fetchGames() {
    try {
        const [topRatedRes, mostPlayedRes] = await Promise.all([
            fetch(`${API_BASE_URL}/games?key=${RAWG_API_KEY}&ordering=-rating&page_size=6`),
            fetch(`${API_BASE_URL}/games?key=${RAWG_API_KEY}&ordering=-added&page_size=6`)
        ]);

        if (!topRatedRes.ok || !mostPlayedRes.ok) {
            throw new Error('Failed to fetch games');
        }

        const topRated = await topRatedRes.json();
        const mostPlayed = await mostPlayedRes.json();

        return {
            topRated: topRated.results,
            mostPlayed: mostPlayed.results
        };
    } catch (error) {
        console.error('Error fetching games:', error);
        return { topRated: [], mostPlayed: [] };
    }
}

async function fetchGameDetails(gameId) {
    try {
        const res = await fetch(`${API_BASE_URL}/games/${gameId}?key=${RAWG_API_KEY}`);
        if (!res.ok) throw new Error('Failed to fetch game details');
        return await res.json();
    } catch (error) {
        console.error('Error fetching game details:', error);
        return null;
    }
}

function createGameCard(game) {
    const gameCard = document.createElement('div');
    gameCard.className = 'game-card';
    gameCard.dataset.id = game.id;

    const isLoggedIn = localStorage.getItem("loggedInUser");
    const isFavorited = isLoggedIn && favorites.includes(game.id);
    const imageUrl = game.background_image || 'https://via.placeholder.com/200x120?text=No+Image';

    gameCard.innerHTML = `
        <i class="heart-icon ${isFavorited ? 'fas favorited' : 'far'} ${!isLoggedIn ? 'disabled' : ''} fa-heart" 
           data-id="${game.id}" 
           style="${!isLoggedIn ? 'cursor: not-allowed;' : 'cursor: pointer;'}">
        </i>
        <img src="${imageUrl}" alt="${game.name}" onerror="this.src='https://via.placeholder.com/200x120?text=No+Image'">
        <div class="game-card-info">
            <h3>${game.name}</h3>
            <p>${game.released || 'Release date not available'}</p>
            <p>Rating: ${game.rating || 'N/A'}/5</p>
        </div>
    `;

    gameCard.addEventListener('click', (e) => {
        if (!e.target.classList.contains('heart-icon')) {
            showGameDetails(game.id);
        }
    });

    return gameCard;
}function createGameCard(game) {
    const gameCard = document.createElement('div');
    gameCard.className = 'game-card';
    gameCard.dataset.id = game.id;

    const isLoggedIn = localStorage.getItem("loggedInUser");
    const isFavorited = isLoggedIn && favorites.includes(game.id);
    const imageUrl = game.background_image || 'https://via.placeholder.com/200x120?text=No+Image';

    gameCard.innerHTML = `
        <i class="heart-icon ${isFavorited ? 'fas favorited' : 'far'} ${!isLoggedIn ? 'disabled' : ''} fa-heart" 
           data-id="${game.id}" 
           style="${!isLoggedIn ? 'cursor: not-allowed;' : 'cursor: pointer;'}">
        </i>
        <img src="${imageUrl}" alt="${game.name}" onerror="this.src='https://via.placeholder.com/200x120?text=No+Image'">
        <div class="game-card-info">
            <h3>${game.name}</h3>
            <p>${game.released || 'Release date not available'}</p>
            <p>Rating: ${game.rating || 'N/A'}/5</p>
        </div>
    `;

    gameCard.addEventListener('click', (e) => {
        if (!e.target.classList.contains('heart-icon')) {
            showGameDetails(game.id);
        }
    });

    return gameCard;
}

document.addEventListener('click', (e) => {
    if (e.target.classList.contains('heart-icon')) {
        e.stopPropagation();
        const gameId = parseInt(e.target.dataset.id);
        toggleFavorite(gameId);
    }
});

function toggleFavorite(gameId) {
    const isLoggedIn = localStorage.getItem("loggedInUser");
    if (!isLoggedIn) {
        alert("Please login to add favorites");
        loginPopup.classList.add('active');
        return;
    }

    const index = favorites.indexOf(gameId);

    if (index === -1) {
        favorites.push(gameId);
    } else {
        favorites.splice(index, 1);
    }

    localStorage.setItem('favorites', JSON.stringify(favorites));

    document.querySelectorAll(`.heart-icon[data-id="${gameId}"]`).forEach(icon => {
        if (favorites.includes(gameId)) {
            icon.classList.add('fas', 'favorited');
            icon.classList.remove('far');
        } else {
            icon.classList.add('far');
            icon.classList.remove('fas', 'favorited');
        }
    });

    updateFavoritesDisplay();
}

async function updateFavoritesDisplay() {
    const favoritesContainer = document.getElementById('favorites-carousel');
    const emptyMessage = document.getElementById('favorites-empty');
    
    if (!favoritesContainer) return;
    
    favoritesContainer.innerHTML = '';

    if (favorites.length === 0) {
        if (emptyMessage) emptyMessage.style.display = 'block';
        return;
    }
    
    if (emptyMessage) emptyMessage.style.display = 'none';

    for (const id of favorites) {
        const game = allGames.find(g => g.id === id) || await fetchGameDetails(id);
        if (game) {
            const card = createGameCard(game);
            favoritesContainer.appendChild(card);
        }
    }
}

async function displayGames() {
    if (!topGamesContainer || !mostPlayedContainer || !mostCriticizedContainer) return;

    // Get games from API
    const { topRated, mostPlayed } = await fetchGames();

    allGames = [...topRated, ...mostPlayed]; 

    // Clear containers
    [topGamesContainer, mostPlayedContainer, mostCriticizedContainer].forEach(container => {
        if (container) container.innerHTML = '';
    });

    // Create game cards from API data
    topRated.forEach(game => {
        if (topGamesContainer) topGamesContainer.appendChild(createGameCard(game));
    });
    mostPlayed.forEach(game => {
        if (mostPlayedContainer) mostPlayedContainer.appendChild(createGameCard(game));
    });
    topRated.forEach(game => {
        if (mostCriticizedContainer) mostCriticizedContainer.appendChild(createGameCard(game));
    });

    updateFavoritesDisplay();
}

// ===============================
// GAME DETAILS & REVIEWS
// ===============================
async function showGameDetails(gameId) {
    currentGameId = gameId;
    const game = await fetchGameDetails(gameId);
    if (!game) return;

    document.getElementById('game-title').textContent = game.name;
    document.getElementById('game-developer').textContent =
        game.developers?.map(d => d.name).join(', ') || 'Unknown developer';
    document.getElementById('game-rating').textContent = `${game.rating || 'N/A'}/5`;
    document.getElementById('game-description').textContent =
        game.description_raw || 'No description available';

    const genresContainer = document.getElementById('game-genres');
    genresContainer.innerHTML = '';
    game.genres?.forEach(g => {
        const span = document.createElement('span');
        span.className = 'genre-tag';
        span.textContent = g.name;
        genresContainer.appendChild(span);
    });

    const platformsContainer = document.getElementById('game-platforms');
    platformsContainer.innerHTML = '';
    game.platforms?.forEach(p => {
        const span = document.createElement('span');
        span.className = 'platform-tag';
        span.textContent = p.platform.name;
        platformsContainer.appendChild(span);
    });

    loadUserReviewForGame(gameId);
    gameDetailsPopup.classList.add('active');
}

async function loadReviews() {
    console.log('🔄 Loading reviews...');
    
    // Debug first
    const approvedReviews = debugReviews();
    
    if (!reviewsContainer) {
        console.error('❌ reviewsContainer not found!');
        return;
    }

    // Clear container
    reviewsContainer.innerHTML = '';

    if (approvedReviews.length === 0) {
        console.log('ℹ️ No approved reviews found');
        reviewsContainer.innerHTML = '<div class="no-reviews">No approved reviews yet. Be the first to review!</div>';
        return;
    }

    console.log(`✅ Found ${approvedReviews.length} approved reviews`);

    // Create simple review cards without API calls
    approvedReviews.forEach((review, index) => {
        console.log(`Creating review card ${index + 1}:`, review);
        
        const user = dataManager.getUserByEmail(review.user);
        const userName = user?.name || review.user.split('@')[0];
        
        const reviewCard = document.createElement('div');
        reviewCard.className = 'review-card';
        reviewCard.innerHTML = `
            <div class="review-card-header">
                <div class="review-game-icon">🎮</div>
                <div class="review-header-info">
                    <div class="review-user">${userName}</div>
                    <div class="review-game">Game ID: ${review.gameId}</div>
                </div>
            </div>
            <div class="review-content">
                <p>"${review.review}"</p>
            </div>
            <div class="review-rating">
                <span class="rating-stars">${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}</span>
                <span class="rating-value">${review.rating}/5</span>
            </div>
            <div class="review-date">
                ${new Date(review.date).toLocaleDateString()}
            </div>
        `;
        
        // Make it clickable
        reviewCard.style.cursor = 'pointer';
        reviewCard.addEventListener('click', () => {
            showGameDetails(review.gameId);
        });
        
        reviewsContainer.appendChild(reviewCard);
    });

    console.log('✅ Reviews loaded successfully');
}

// Alternative version that works without API calls (uses only JSON data)
function loadReviewsSimple() {
    try {
        // Get approved reviews from JSON data
        const approvedReviews = dataManager.getReviews().filter(review => review.status === 'approved');

        if (!reviewsContainer) return;

        reviewsContainer.innerHTML = '';

        if (approvedReviews.length === 0) {
            reviewsContainer.innerHTML = '<div class="no-reviews">No approved reviews yet. Be the first to review!</div>';
            return;
        }

        // Display reviews using only the data we have in JSON
        approvedReviews.forEach((review) => {
            const user = dataManager.getUserByEmail(review.user);
            const userName = user?.name || review.user.split('@')[0];
            
            const reviewCard = document.createElement('div');
            reviewCard.className = 'review-card';
            reviewCard.innerHTML = `
                <div class="review-card-header">
                    <img src="https://via.placeholder.com/60x60?text=Game" 
                         alt="Game ${review.gameId}">
                    <div class="review-header-info">
                        <div class="review-user">${userName}</div>
                        <div class="review-game">Game #${review.gameId}</div>
                    </div>
                </div>
                <div class="review-content">
                    <p>${review.review}</p>
                </div>
                <div class="review-rating">
                    <span class="rating-stars">${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}</span>
                    <span class="rating-value">${review.rating}/5</span>
                </div>
                <div class="review-date">
                    ${new Date(review.date).toLocaleDateString()}
                </div>
            `;
            
            // Add click event to view game details if possible
            reviewCard.style.cursor = 'pointer';
            reviewCard.addEventListener('click', async () => {
                // Try to fetch game details when clicked
                const game = await fetchGameDetails(review.gameId);
                if (game) {
                    showGameDetails(review.gameId);
                } else {
                    alert(`Cannot load details for Game #${review.gameId}`);
                }
            });
            
            reviewsContainer.appendChild(reviewCard);
        });

    } catch (error) {
        console.error('Error loading reviews:', error);
        if (reviewsContainer) {
            reviewsContainer.innerHTML = '<div class="error">Failed to load reviews. Please try again later.</div>';
        }
    }
}

// Debug function to check reviews
function debugReviews() {
    console.log('=== REVIEWS DEBUG ===');
    const allReviews = dataManager.getReviews();
    console.log('All reviews from JSON:', allReviews);
    
    const approvedReviews = allReviews.filter(review => review.status === 'approved');
    console.log('Approved reviews:', approvedReviews);
    
    console.log('Reviews container exists:', !!reviewsContainer);
    console.log('====================');
    
    return approvedReviews;
}

// Call this in your initialization to debug
document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 Initializing application...');
    
    // Wait for dataManager to load JSON data
    if (typeof dataManager !== 'undefined') {
        await dataManager.loadData();
    }
    
    // Debug reviews
    debugReviews();
    
    displayGames();
    initPopups();
    initReviewTabs();
    initReviewPopup();
    initDiscoverDropdown();
    loadReviews(); // This should now show your JSON reviews
    initSettings();
    
    // Check if user is already logged in
    checkLoginStatus();
});

function initReviewTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    if (tabBtns.length === 0 || tabContents.length === 0) {
        console.warn('Review tab elements not found');
        return;
    }

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.style.display = 'none');

            btn.classList.add('active');
            const tabId = btn.getAttribute('data-tab');
            const targetTab = document.getElementById(`tab-${tabId}`);
            
            if (targetTab) {
                targetTab.style.display = 'block';
            }
        });
    });

    if (tabBtns.length > 0) {
        tabBtns[0].click();
    }
}

function initReviewPopup() {
    const reviewIconBtn = document.querySelector('.review-icon-btn');
    const reviewStars = document.querySelectorAll('.rating-stars i');
    const ratingText = document.querySelector('.rating-text');
    const reviewForm = document.getElementById('review-form');
    
    if (reviewIconBtn) {
        reviewIconBtn.addEventListener('click', () => {
            if (!localStorage.getItem("loggedInUser")) {
                alert("Please login to write a review");
                loginPopup.classList.add('active');
                return;
            }
            reviewPopup.classList.add('active');
        });
    }

    if (reviewStars.length > 0) {
        reviewStars.forEach(star => {
            star.addEventListener('click', () => {
                selectedRating = parseInt(star.getAttribute('data-rating'));
                updateStars();
            });
        });
    }

    function updateStars() {
        if (reviewStars.length > 0) {
            reviewStars.forEach(star => {
                const rating = parseInt(star.getAttribute('data-rating'));
                if (rating <= selectedRating) {
                    star.classList.remove('far');
                    star.classList.add('fas');
                } else {
                    star.classList.remove('fas');
                    star.classList.add('far');
                }
            });
        }
        
        if (ratingText) {
            ratingText.textContent = `${selectedRating}/5`;
        }
    }

    if (reviewForm) {
        reviewForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const reviewText = document.getElementById('review-text')?.value;

            if (selectedRating === 0) {
                alert('Please select a rating');
                return;
            }
            if (!reviewText || reviewText.trim() === '') {
                alert('Please write your review');
                return;
            }

            saveUserReview(currentGameId, selectedRating, reviewText);
            alert(`Review submitted for admin approval!\nRating: ${selectedRating}/5\nReview: ${reviewText}`);
            reviewPopup.classList.remove('active');
            selectedRating = 0;
            updateStars();
            
            const reviewTextArea = document.getElementById('review-text');
            if (reviewTextArea) {
                reviewTextArea.value = '';
            }
        });
    }
}

function saveUserReview(gameId, rating, reviewText) {
    const userEmail = localStorage.getItem("loggedInUser");
    const user = dataManager.getUserByEmail(userEmail);
    
    if (!userEmail) return;
    
    // Save to JSON data system with pending status
    const gameTitle = document.getElementById('game-title')?.textContent || 'Unknown Game';
    const review = {
        id: 'r' + (dataManager.getReviews().length + 1),
        gameId: parseInt(gameId),
        gameTitle: gameTitle,
        user: userEmail,
        userName: user?.name || userEmail.split('@')[0],
        rating: rating,
        review: reviewText,
        status: 'pending',
        date: new Date().toISOString()
    };
    
    dataManager.saveReview(review);
    
    // Also save to local userReviews for immediate display in "My Reviews"
    const userReviews = JSON.parse(localStorage.getItem('userReviews')) || {};
    if (!userReviews[userEmail]) {
        userReviews[userEmail] = {};
    }
    
    userReviews[userEmail][gameId] = {
        rating: rating,
        review: reviewText,
        date: new Date().toISOString()
    };
    
    localStorage.setItem('userReviews', JSON.stringify(userReviews));
    loadUserReviewForGame(gameId);
}

function loadUserReviewForGame(gameId) {
    const userEmail = localStorage.getItem('loggedInUser');
    const userReviews = JSON.parse(localStorage.getItem('userReviews')) || {};
    const myReviewContainer = document.getElementById('game-my-review');
    
    if (!myReviewContainer) return;
    
    if (userEmail && userReviews[userEmail] && userReviews[userEmail][gameId]) {
        const review = userReviews[userEmail][gameId];
        myReviewContainer.innerHTML = `
            <div class="user-review">
                <h3>Your Review (Pending Approval)</h3>
                <div class="review-rating">Rating: ${review.rating}/5</div>
                <div class="review-date">Submitted on: ${new Date(review.date).toLocaleDateString()}</div>
                <div class="review-text">${review.review}</div>
                <p class="review-note"><small>Your review is pending admin approval and will be visible to others once approved.</small></p>
            </div>
        `;
    } else {
        myReviewContainer.innerHTML = `
            <div class="no-review">
                <p>You haven't reviewed this game yet.</p>
                <p>Click the pencil icon to write your review!</p>
            </div>
        `;
    }
}

// ===============================
// SLIDESHOW & DISCOVER
// ===============================
async function initSlideshow() {
    const slideshowContainer = document.querySelector('.slideshow-container');
    const prevBtn = document.querySelector('.slideshow-prev');
    const nextBtn = document.querySelector('.slideshow-next');
    const dotsContainer = document.querySelector('.slideshow-dots');

    if (!slideshowContainer || !prevBtn || !nextBtn || !dotsContainer) return;

    try {
        const res = await fetch(`${API_BASE_URL}/games?key=${RAWG_API_KEY}&ordering=-rating&page_size=5`);
        if (!res.ok) throw new Error('Failed to fetch slideshow games');
        const { results: games } = await res.json();

        let currentSlide = 0;
        let slides = [];
        let dots = [];

        games.forEach((game, index) => {
            const slide = document.createElement('div');
            slide.className = `slide ${index === 0 ? 'active' : ''}`;
            slide.style.backgroundImage = `url('${game.background_image || 'https://via.placeholder.com/1400x400?text=No+Image'}')`;
            slide.innerHTML = `
                <div class="slide-overlay">
                    <h3>${game.name}</h3>
                    <p>${game.released || 'Release date not available'}</p>
                    <button class="slide-btn" data-id="${game.id}">View Game</button>
                </div>
            `;
            slideshowContainer.appendChild(slide);
            slides.push(slide);

            const dot = document.createElement('span');
            dot.className = `slideshow-dot ${index === 0 ? 'active' : ''}`;
            dot.dataset.index = index;
            dotsContainer.appendChild(dot);
            dots.push(dot);

            dot.addEventListener('click', () => goToSlide(index));
        });

        prevBtn.addEventListener('click', () => {
            currentSlide = (currentSlide - 1 + slides.length) % slides.length;
            goToSlide(currentSlide);
        });
        
        nextBtn.addEventListener('click', () => {
            currentSlide = (currentSlide + 1) % slides.length;
            goToSlide(currentSlide);
        });

        let slideInterval = setInterval(nextSlide, 5000);

        slideshowContainer.addEventListener('mouseenter', () => clearInterval(slideInterval));
        slideshowContainer.addEventListener('mouseleave', () => {
            slideInterval = setInterval(nextSlide, 5000);
        });

        slideshowContainer.addEventListener('click', (e) => {
            if (e.target.classList.contains('slide-btn')) {
                const gameId = e.target.dataset.id;
                showGameDetails(gameId);
            }
        });

        function goToSlide(index) {
            slides.forEach((slide, i) => {
                slide.classList.toggle('active', i === index);
            });
            dots.forEach((dot, i) => {
                dot.classList.toggle('active', i === index);
            });
            currentSlide = index;
        }

        function nextSlide() {
            currentSlide = (currentSlide + 1) % slides.length;
            goToSlide(currentSlide);
        }

    } catch (err) {
        console.error('Slideshow error:', err);
        slideshowContainer.innerHTML = '<div class="slide-error">Failed to load slideshow</div>';
    }
}

function initDiscoverDropdown() {
    console.log('🔧 Initializing discover dropdown...');
    
    const discoverBtn = document.getElementById('discover-btn');
    const dropdownContent = document.querySelector('.dropdown-content');
    
    console.log('Discover elements found:', {
        button: !!discoverBtn,
        dropdown: !!dropdownContent
    });

    if (discoverBtn && dropdownContent) {
        // Remove any existing event listeners
        const newDiscoverBtn = discoverBtn.cloneNode(true);
        discoverBtn.parentNode.replaceChild(newDiscoverBtn, discoverBtn);
        
        // Get fresh references
        const freshDiscoverBtn = document.getElementById('discover-btn');
        const freshDropdown = document.querySelector('.dropdown-content');
        
        // Add click event
        freshDiscoverBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('🎯 Discover button clicked!');
            freshDropdown.classList.toggle('active');
        });
        
        // Close when clicking outside
        document.addEventListener('click', function(e) {
            if (!e.target.closest('.dropdown')) {
                freshDropdown.classList.remove('active');
            }
        });
        
        // Handle genre clicks
        document.querySelectorAll('.filter-column a').forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                const genre = this.textContent.trim();
                console.log('🎯 Genre selected:', genre);
                freshDropdown.classList.remove('active');
                showGenreGames(genre);
            });
        });
        
        console.log('✅ Dropdown initialized successfully!');
    }
}

async function showGenreGames(genre) {
    const overlay = document.getElementById('genre-games-overlay');
    const container = document.getElementById('genre-games-container');
    const title = document.getElementById('genre-popup-title');

    if (!overlay || !container || !title) return;

    title.textContent = `${genre} Games`;
    container.innerHTML = '<div class="loading">Loading games...</div>';
    overlay.classList.add('active');

    try {
        const res = await fetch(`${API_BASE_URL}/games?key=${RAWG_API_KEY}&genres=${genre.toLowerCase()}&page_size=12`);
        if (!res.ok) throw new Error('Failed to fetch genre games');
        const { results: games } = await res.json();

        container.innerHTML = '';

        if (games.length === 0) {
            container.innerHTML = '<div class="no-games">No games found in this category</div>';
            return;
        }

        games.forEach(game => {
            const card = document.createElement('div');
            card.className = 'genre-game-card';
            card.innerHTML = `
                <img src="${game.background_image || 'https://via.placeholder.com/60x40?text=No+Img'}" 
                     alt="${game.name}">
                <div class="genre-game-info">
                    <div class="genre-game-title">${game.name}</div>
                    <div class="genre-game-rating">Rating: ${game.rating || 'N/A'}/5</div>
                </div>
            `;
            card.addEventListener('click', () => {
                overlay.classList.remove('active');
                showGameDetails(game.id);
            });
            container.appendChild(card);
        });

    } catch (err) {
        console.error(err);
        container.innerHTML = '<div class="error">Failed to load games. Try again later.</div>';
    }
}

// Initialize genre games
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.filter-column ul li a').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const genre = this.textContent.trim();
            showGenreGames(genre);
        });
    });

    const genreCloseBtn = genreOverlay?.querySelector('.close-btn');
    if (genreCloseBtn) {
        genreCloseBtn.addEventListener('click', () => {
            genreOverlay.classList.remove('active');
        });
    }
});

// ===============================
// UTILITY FUNCTIONS
// ===============================
function updateHeartIcons() {
    const isLoggedIn = localStorage.getItem("loggedInUser");
    const heartIcons = document.querySelectorAll('.heart-icon');
    
    heartIcons.forEach(icon => {
        const gameId = parseInt(icon.dataset.id);
        const isFavorited = isLoggedIn && favorites.includes(gameId);
        
        if (!isLoggedIn) {
            // User is logged out - show empty heart and disable
            icon.classList.remove('fas', 'favorited');
            icon.classList.add('far', 'disabled');
            icon.style.cursor = 'not-allowed';
        } else {
            // User is logged in - show appropriate heart state
            icon.classList.remove('disabled');
            icon.style.cursor = 'pointer';
            
            if (isFavorited) {
                icon.classList.remove('far');
                icon.classList.add('fas', 'favorited');
            } else {
                icon.classList.remove('fas', 'favorited');
                icon.classList.add('far');
            }
        }
    });
}

function showFavoritesSection() {
    const favoritesSection = document.getElementById('favorites-section');
    if (favoritesSection) {
        favoritesSection.style.display = 'block';
        updateFavoritesDisplay();
    }
}

function hideFavoritesSection() {
    const favoritesSection = document.getElementById('favorites-section');
    if (favoritesSection) {
        favoritesSection.style.display = 'none';
    }
}

// Debug function
window.debugLogin = function() {
    console.log('=== DEBUG LOGIN ===');
    console.log('Logged in user:', localStorage.getItem('loggedInUser'));
    console.log('User role:', localStorage.getItem('userRole'));
    console.log('All users:', dataManager.getAllUsers());
    console.log('All reviews:', dataManager.getReviews());
    console.log('Favorites:', favorites);
    console.log('===================');
};

// ===============================
// COMMUNITY STATISTICS
// ===============================
async function updateCommunityStats() {
    console.log('📊 Updating community statistics...');
    
    try {
        // Get data from JSON
        const users = dataManager.getUsersArray();
        const reviews = dataManager.getReviews();
        
        // Calculate statistics from JSON data
        const totalUsers = users.length;
        const totalReviews = reviews.length;
        
        // Calculate recent reviews (last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const recentReviews = reviews.filter(review => 
            new Date(review.date) >= thirtyDaysAgo
        ).length;
        
        // Fetch game statistics from RAWG API
        const gamesStats = await fetchGamesStatistics();
        
        // Update DOM elements
        updateStatElement('total-users', totalUsers);
        updateStatElement('total-reviews', totalReviews);
        updateStatElement('total-games', gamesStats.totalGames || 'Loading...');
        updateStatElement('recent-games', gamesStats.recentGames || 'Loading...');
        updateStatElement('recent-reviews', recentReviews);
        
        console.log('✅ Community statistics updated');
        
    } catch (error) {
        console.error('❌ Error updating community stats:', error);
        // Set fallback values
        updateStatElement('total-users', 'Error');
        updateStatElement('total-reviews', 'Error');
        updateStatElement('total-games', 'Error');
        updateStatElement('recent-games', 'Error');
        updateStatElement('recent-reviews', 'Error');
    }
}

async function fetchGamesStatistics() {
    try {
        // Fetch total games count (using a small page size to get count)
        const res = await fetch(`${API_BASE_URL}/games?key=${RAWG_API_KEY}&page_size=1`);
        if (!res.ok) throw new Error('Failed to fetch games statistics');
        
        const data = await res.json();
        const totalGames = data.count || 'N/A';
        
        // Fetch recent games (last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const dateString = thirtyDaysAgo.toISOString().split('T')[0];
        
        const recentRes = await fetch(
            `${API_BASE_URL}/games?key=${RAWG_API_KEY}&dates=${dateString},2025-12-31&page_size=1`
        );
        
        let recentGames = 'N/A';
        if (recentRes.ok) {
            const recentData = await recentRes.json();
            recentGames = recentData.count || 'N/A';
        }
        
        return {
            totalGames: formatNumber(totalGames),
            recentGames: formatNumber(recentGames)
        };
        
    } catch (error) {
        console.error('Error fetching games statistics:', error);
        return {
            totalGames: 'N/A',
            recentGames: 'N/A'
        };
    }
}

function updateStatElement(elementId, value) {
    const element = document.getElementById(elementId);
    if (element) {
        // Animate the number counting up
        animateCount(element, value);
    }
}

function animateCount(element, targetValue) {
    const currentValue = parseInt(element.textContent) || 0;
    const target = typeof targetValue === 'number' ? targetValue : 
                   targetValue === 'N/A' ? 0 : parseInt(targetValue) || 0;
    
    if (target === currentValue) return;
    
    const duration = 1000; // 1 second
    const steps = 60;
    const stepValue = (target - currentValue) / steps;
    let currentStep = 0;
    
    const timer = setInterval(() => {
        currentStep++;
        const newValue = Math.floor(currentValue + (stepValue * currentStep));
        
        if (currentStep >= steps || 
            (stepValue > 0 && newValue >= target) || 
            (stepValue < 0 && newValue <= target)) {
            element.textContent = typeof targetValue === 'number' ? 
                                 formatNumber(target) : targetValue;
            clearInterval(timer);
        } else {
            element.textContent = formatNumber(newValue);
        }
    }, duration / steps);
}

function formatNumber(num) {
    if (typeof num !== 'number') return num;
    
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
}

// Add this CSS for better stats display
const statsCSS = `
.stats-section {
    margin: 40px 0;
    padding: 30px 0;
    background: linear-gradient(135deg, var(--card-bg) 0%, var(--bg-color) 100%);
    border-radius: 15px;
}

.stats-container {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 20px;
    margin-top: 30px;
}

.stat-card {
    background: var(--bg-color);
    padding: 25px 20px;
    border-radius: 12px;
    text-align: center;
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
    border: 1px solid var(--border-color);
    transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.stat-card:hover {
    transform: translateY(-5px);
    box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
}

.stat-number {
    font-size: 2.5em;
    font-weight: bold;
    color: var(--accent-color);
    margin-bottom: 10px;
    font-family: 'Arial', sans-serif;
}

.stat-label {
    color: var(--text-muted);
    font-size: 0.9em;
    font-weight: 500;
}

/* Responsive design */
@media (max-width: 768px) {
    .stats-container {
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 15px;
    }
    
    .stat-number {
        font-size: 2em;
    }
    
    .stat-card {
        padding: 20px 15px;
    }
}
`;

// Inject the CSS
const styleSheet = document.createElement('style');
styleSheet.textContent = statsCSS;

document.head.appendChild(styleSheet);
