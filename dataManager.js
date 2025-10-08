// dataManager.js - Fixed data management
class DataManager {
    constructor() {
        this.data = null;
        this.loaded = false;
        this.storageKeys = {
            USERS: 'ggj_users',
            REVIEWS: 'ggj_reviews'
        };
    }

    async loadData() {
        try {
            console.log('📂 Loading JSON data from sample_data.json...');
            const response = await fetch('./sample_data.json');
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const jsonText = await response.text();
            console.log('📄 Raw JSON response:', jsonText.substring(0, 200) + '...');
            
            this.data = JSON.parse(jsonText);
            this.loaded = true;
            
            console.log('✅ JSON data loaded successfully!');
            console.log('👥 Users found:', this.data.users.length);
            console.log('📝 Reviews found:', this.data.reviews.length);
            
            this.initializeStorage();
            return this.data;
            
        } catch (error) {
            console.error('❌ Error loading JSON file:', error);
            console.log('🔄 Using fallback data...');
            return this.initializeWithFallbackData();
        }
    }

    initializeStorage() {
        console.log('💾 Initializing localStorage with JSON data...');
        
        // Always initialize from JSON data, overwrite existing
        if (this.data && this.data.users) {
            const usersObj = {};
            this.data.users.forEach(user => {
                usersObj[user.email] = user;
            });
            localStorage.setItem(this.storageKeys.USERS, JSON.stringify(usersObj));
            console.log(`✅ ${this.data.users.length} users stored in localStorage`);
        }

        if (this.data && this.data.reviews) {
            localStorage.setItem(this.storageKeys.REVIEWS, JSON.stringify(this.data.reviews));
            console.log(`✅ ${this.data.reviews.length} reviews stored in localStorage`);
        }
    }

    initializeWithFallbackData() {
        console.log('🔄 Initializing with fallback data...');
        
        const fallbackUsers = [
            {
                id: "admin1",
                name: "Admin User", 
                email: "admin@example.com",
                password: "adminpass",
                theme: "dark",
                icon: "avatar10",
                isAdmin: true,
                createdAt: new Date().toISOString(),
                lastLogin: new Date().toISOString()
            },
            {
                id: "u1",
                name: "Alice Johnson",
                email: "alice@example.com", 
                password: "alice123",
                theme: "light",
                icon: "avatar1",
                isAdmin: false,
                createdAt: new Date().toISOString(),
                lastLogin: new Date().toISOString()
            },
            {
                id: "u2",
                name: "Bob Smith", 
                email: "bob@example.com",
                password: "bob123",
                theme: "dark",
                icon: "avatar2",
                isAdmin: false,
                createdAt: new Date().toISOString(),
                lastLogin: new Date().toISOString()
            }
        ];

        const fallbackReviews = [];

        // Store fallback data
        const usersObj = {};
        fallbackUsers.forEach(user => {
            usersObj[user.email] = user;
        });
        
        localStorage.setItem(this.storageKeys.USERS, JSON.stringify(usersObj));
        localStorage.setItem(this.storageKeys.REVIEWS, JSON.stringify(fallbackReviews));
        
        console.log('✅ Fallback data initialized');
        return {
            users: fallbackUsers,
            reviews: fallbackReviews
        };
    }

    // User methods
    getUserByEmail(email) {
        try {
            const users = JSON.parse(localStorage.getItem(this.storageKeys.USERS)) || {};
            const user = users[email];
            console.log(`🔍 Looking up user ${email}:`, user ? 'Found' : 'Not found');
            return user || null;
        } catch (error) {
            console.error('Error getting user:', error);
            return null;
        }
    }

    saveUser(user) {
        const users = JSON.parse(localStorage.getItem(this.storageKeys.USERS)) || {};
        users[user.email] = user;
        localStorage.setItem(this.storageKeys.USERS, JSON.stringify(users));
        console.log('💾 User saved:', user.email);
        return user;
    }

    getAllUsers() {
        const users = JSON.parse(localStorage.getItem(this.storageKeys.USERS)) || {};
        console.log('👥 All users count:', Object.keys(users).length);
        return users;
    }

    getUsersArray() {
        const usersObj = this.getAllUsers();
        return Object.values(usersObj);
    }

    // Review methods
    getReviews() {
        const reviews = JSON.parse(localStorage.getItem(this.storageKeys.REVIEWS)) || [];
        console.log('📝 Reviews count:', reviews.length);
        return reviews;
    }

    getPendingReviews() {
        const reviews = this.getReviews();
        const pending = reviews.filter(review => review.status === 'pending');
        console.log('⏳ Pending reviews:', pending.length);
        return pending;
    }

    getApprovedReviews() {
        const reviews = this.getReviews();
        return reviews.filter(review => review.status === 'approved');
    }

    updateReviewStatus(reviewId, status) {
        const reviews = this.getReviews();
        const reviewIndex = reviews.findIndex(r => r.id === reviewId);
        
        if (reviewIndex !== -1) {
            reviews[reviewIndex].status = status;
            localStorage.setItem(this.storageKeys.REVIEWS, JSON.stringify(reviews));
            console.log(`✅ Review ${reviewId} ${status}`);
            return true;
        }
        console.log(`❌ Review ${reviewId} not found`);
        return false;
    }

    saveReview(review) {
        const reviews = this.getReviews();
        
        // Generate ID if not provided
        if (!review.id) {
            review.id = 'r' + (reviews.length + 1);
        }
        
        // Set creation date if not provided
        if (!review.date) {
            review.date = new Date().toISOString();
        }
        
        reviews.push(review);
        localStorage.setItem(this.storageKeys.REVIEWS, JSON.stringify(reviews));
        console.log('💾 Review saved:', review.id);
        return review;
    }

    // Debug method
    debugData() {
        console.log('=== DATA MANAGER DEBUG ===');
        console.log('JSON loaded:', this.loaded);
        console.log('Users in localStorage:', this.getUsersArray().length);
        console.log('Reviews in localStorage:', this.getReviews().length);
        console.log('All users:', this.getUsersArray());
        console.log('All reviews:', this.getReviews());
        console.log('========================');
    }
}

// Create global instance
window.dataManager = new DataManager();