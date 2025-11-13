// DOM Elements
const booksGrid = document.getElementById('books-grid');
const cartModal = document.getElementById('cart-modal');
const loginModal = document.getElementById('login-modal');
const signupModal = document.getElementById('signup-modal');
const cartItems = document.getElementById('cart-items');
const cartCount = document.getElementById('cart-count');
const totalItems = document.getElementById('total-items');
const totalPrice = document.getElementById('total-price');
const categoryButtons = document.querySelectorAll('.category-btn');
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const loginBtn = document.getElementById('login-btn');
const signupBtn = document.getElementById('signup-btn');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const loginStatus = document.getElementById('login-status');
const clearCartBtn = document.getElementById('clear-cart');
const checkoutBtn = document.getElementById('checkout-btn');
const cartIcon = document.querySelector('.cart');

// Global variables
let books = [];
let cart = [];
let currentUser = null;
let currentFilter = 'all';
let searchQuery = '';

// Initialize application
document.addEventListener('DOMContentLoaded', () => {
    fetchBooks();
    setupEventListeners();
    loadCart();
    checkLoginStatus();
});

// Fetch books from the server
async function fetchBooks() {
    try {
        const response = await fetch('/api/books');
        books = await response.json();
        displayBooks();
    } catch (error) {
        console.error('Error fetching books:', error);
        // For demo purposes, load sample data if server is not available
        loadSampleBooks();
    }
}

// Load sample books (for demo without backend)
function loadSampleBooks() {
    books = [
        {
            id: 1,
            title: 'The Great Gatsby',
            author: 'F. Scott Fitzgerald',
            price: 12.99,
            cover: 'https://source.unsplash.com/random/300x400/?book,classic',
            category: 'fiction'
        },
        {
            id: 2,
            title: 'To Kill a Mockingbird',
            author: 'Harper Lee',
            price: 14.95,
            cover: 'https://source.unsplash.com/random/300x400/?book,novel',
            category: 'fiction'
        },
        {
            id: 3,
            title: 'A Brief History of Time',
            author: 'Stephen Hawking',
            price: 18.50,
            cover: 'https://source.unsplash.com/random/300x400/?book,science',
            category: 'science'
        },
        {
            id: 4,
            title: 'Becoming',
            author: 'Michelle Obama',
            price: 24.99,
            cover: 'https://source.unsplash.com/random/300x400/?book,biography',
            category: 'biography'
        },
        {
            id: 5,
            title: 'Thinking, Fast and Slow',
            author: 'Daniel Kahneman',
            price: 16.75,
            cover: 'https://source.unsplash.com/random/300x400/?book,psychology',
            category: 'non-fiction'
        },
        {
            id: 6,
            title: '1984',
            author: 'George Orwell',
            price: 11.99,
            cover: 'https://source.unsplash.com/random/300x400/?book,dystopian',
            category: 'fiction'
        },
        {
            id: 7,
            title: 'The Selfish Gene',
            author: 'Richard Dawkins',
            price: 15.25,
            cover: 'https://source.unsplash.com/random/300x400/?book,biology',
            category: 'science'
        },
        {
            id: 8,
            title: 'Educated',
            author: 'Tara Westover',
            price: 13.99,
            cover: 'https://source.unsplash.com/random/300x400/?book,memoir',
            category: 'biography'
        }
    ];
    displayBooks();
}

// Display books in the grid
function displayBooks() {
    const filteredBooks = filterBooks();
    
    booksGrid.innerHTML = '';
    
    if (filteredBooks.length === 0) {
        booksGrid.innerHTML = '<div class="loading">No books found matching your criteria.</div>';
        return;
    }
    
    filteredBooks.forEach(book => {
        const bookCard = document.createElement('div');
        bookCard.className = 'book-card';
        
        bookCard.innerHTML = `
            <div class="book-cover">
                <img src="${book.cover}" alt="${book.title}">
            </div>
            <div class="book-info">
                <h3 class="book-title">${book.title}</h3>
                <p class="book-author">by ${book.author}</p>
                <p class="book-price">$${book.price.toFixed(2)}</p>
                <div class="book-actions">
                    <button class="add-to-cart" data-id="${book.id}">Add to Cart</button>
                    <button class="view-details" data-id="${book.id}">Details</button>
                </div>
            </div>
        `;
        
        booksGrid.appendChild(bookCard);
    });
    
    // Add event listeners to new buttons
    document.querySelectorAll('.add-to-cart').forEach(button => {
        button.addEventListener('click', addToCart);
    });
    
    document.querySelectorAll('.view-details').forEach(button => {
        button.addEventListener('click', viewBookDetails);
    });
}

// Filter books based on category and search query
function filterBooks() {
    return books.filter(book => {
        const matchesCategory = currentFilter === 'all' || book.category === currentFilter;
        const matchesSearch = searchQuery === '' || 
            book.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
            book.author.toLowerCase().includes(searchQuery.toLowerCase());
        
        return matchesCategory && matchesSearch;
    });
}

// Set up event listeners
function setupEventListeners() {
    // Category filters
    categoryButtons.forEach(button => {
        button.addEventListener('click', () => {
            categoryButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            currentFilter = button.dataset.category;
            displayBooks();
        });
    });
    
    // Search functionality
    searchBtn.addEventListener('click', () => {
        searchQuery = searchInput.value.trim();
        displayBooks();
    });
    
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            searchQuery = searchInput.value.trim();
            displayBooks();
        }
    });
    
    // Cart modal
    cartIcon.addEventListener('click', openCartModal);
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', closeModals);
    });
    
    window.addEventListener('click', (e) => {
        if (e.target === cartModal || e.target === loginModal || e.target === signupModal) {
            closeModals();
        }
    });
    
    // Auth modals
    loginBtn.addEventListener('click', () => {
        loginModal.style.display = 'block';
    });
    
    signupBtn.addEventListener('click', () => {
        signupModal.style.display = 'block';
    });
    
    // Forms
    loginForm.addEventListener('submit', handleLogin);
    signupForm.addEventListener('submit', handleSignup);
    
    // Cart operations
    clearCartBtn.addEventListener('click', clearCart);
    checkoutBtn.addEventListener('click', checkout);
}

// Add item to cart
function addToCart(e) {
    const bookId = parseInt(e.target.dataset.id);
    const book = books.find(book => book.id === bookId);
    
    if (!book) return;
    
    const existingItem = cart.find(item => item.id === bookId);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            id: book.id,
            title: book.title,
            price: book.price,
            cover: book.cover,
            quantity: 1
        });
    }
    
    updateCartUI();
    saveCart();
    
    // Show brief confirmation
    const button = e.target;
    const originalText = button.textContent;
    button.textContent = 'Added!';
    button.disabled = true;
    setTimeout(() => {
        button.textContent = originalText;
        button.disabled = false;
    }, 1500);
}

// View book details (placeholder function)
function viewBookDetails(e) {
    const bookId = parseInt(e.target.dataset.id);
    const book = books.find(book => book.id === bookId);
    
    if (book) {
        alert(`Title: ${book.title}\nAuthor: ${book.author}\nPrice: $${book.price.toFixed(2)}\nCategory: ${book.category}`);
    }
}

// Open cart modal
function openCartModal() {
    cartModal.style.display = 'block';
    renderCartItems();
}

// Close all modals
function closeModals() {
    cartModal.style.display = 'none';
    loginModal.style.display = 'none';
    signupModal.style.display = 'none';
}

// Render cart items in modal
function renderCartItems() {
    cartItems.innerHTML = '';
    
    if (cart.length === 0) {
        cartItems.innerHTML = '<p>Your cart is empty.</p>';
        return;
    }
    
    cart.forEach(item => {
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        
        cartItem.innerHTML = `
            <img src="${item.cover}" alt="${item.title}">
            <div class="cart-item-info">
                <h4 class="cart-item-title">${item.title}</h4>
                <p class="cart-item-price">$${item.price.toFixed(2)}</p>
                <div class="cart-item-quantity">
                    <button class="decrease-quantity" data-id="${item.id}">-</button>
                    <span>${item.quantity}</span>
                    <button class="increase-quantity" data-id="${item.id}">+</button>
                </div>
            </div>
            <button class="remove-item" data-id="${item.id}">×</button>
        `;
        
        cartItems.appendChild(cartItem);
    });
    
    // Add event listeners for cart item actions
    document.querySelectorAll('.decrease-quantity').forEach(button => {
        button.addEventListener('click', decreaseQuantity);
    });
    
    document.querySelectorAll('.increase-quantity').forEach(button => {
        button.addEventListener('click', increaseQuantity);
    });
    
    document.querySelectorAll('.remove-item').forEach(button => {
        button.addEventListener('click', removeItem);
    });
}

// Decrease item quantity
function decreaseQuantity(e) {
    const itemId = parseInt(e.target.dataset.id);
    const item = cart.find(item => item.id === itemId);
    
    if (item) {
        item.quantity -= 1;
        
        if (item.quantity <= 0) {
            cart = cart.filter(cartItem => cartItem.id !== itemId);
        }
        
        updateCartUI();
        saveCart();
        renderCartItems();
    }
}

// Increase item quantity
function increaseQuantity(e) {
    const itemId = parseInt(e.target.dataset.id);
    const item = cart.find(item => item.id === itemId);
    
    if (item) {
        item.quantity += 1;
        updateCartUI();
        saveCart();
        renderCartItems();
    }
}

// Remove item from cart
function removeItem(e) {
    const itemId = parseInt(e.target.dataset.id);
    cart = cart.filter(item => item.id !== itemId);
    updateCartUI();
    saveCart();
    renderCartItems();
}

// Update cart UI
function updateCartUI() {
    const totalQuantity = cart.reduce((total, item) => total + item.quantity, 0);
    cartCount.textContent = totalQuantity;
    totalItems.textContent = totalQuantity;
    
    const totalAmount = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    totalPrice.textContent = totalAmount.toFixed(2);
}

// Save cart to local storage
function saveCart() {
    localStorage.setItem('bookstore-cart', JSON.stringify(cart));
}

// Load cart from local storage
function loadCart() {
    const savedCart = localStorage.getItem('bookstore-cart');
    
    if (savedCart) {
        cart = JSON.parse(savedCart);
        updateCartUI();
    }
}

// Clear cart
function clearCart() {
    cart = [];
    updateCartUI();
    saveCart();
    renderCartItems();
}

// Checkout function
function checkout() {
    if (cart.length === 0) {
        alert('Your cart is empty.');
        return;
    }
    
    if (!currentUser) {
        alert('Please log in to proceed with checkout.');
        cartModal.style.display = 'none';
        loginModal.style.display = 'block';
        return;
    }
    
    // Implement checkout process
    processOrder();
}

// Process order (placeholder)
async function processOrder() {
    try {
        // Send order to server
        const orderData = {
            userId: currentUser.id,
            items: cart,
            total: cart.reduce((total, item) => total + (item.price * item.quantity), 0)
        };
        
        // For demo, just show success message
        alert('Order processed successfully! Thank you for shopping with BookHaven.');
        clearCart();
        closeModals();
        
        // In a real app, you would send this to your server
        // const response = await fetch('/api/orders', {
        //     method: 'POST',
        //     headers: {
        //         'Content-Type': 'application/json',
        //         'Authorization': `Bearer ${currentUser.token}`
        //     },
        //     body: JSON.stringify(orderData)
        // });
        // const result = await response.json();
    } catch (error) {
        console.error('Error processing order:', error);
        alert('There was an error processing your order. Please try again.');
    }
}

// Handle login form submission
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    try {
        // Send login request to server
        // For demo, simulate successful login
        currentUser = {
            id: 1,
            name: 'Demo User',
            email: email,
            token: 'demo-token'
        };
        
        // Save user to local storage
        localStorage.setItem('bookstore-user', JSON.stringify(currentUser));
        
        // Update UI
        updateLoginUI();
        closeModals();
        
        // In a real app, you would send this to your server
        // const response = await fetch('/api/login', {
        //     method: 'POST',
        //     headers: {
        //         'Content-Type': 'application/json'
        //     },
        //     body: JSON.stringify({ email, password })
        // });
        // const userData = await response.json();
        // currentUser = userData;
    } catch (error) {
        console.error('Login error:', error);
        alert('Login failed. Please check your credentials and try again.');
    }
}

// Handle signup form submission
async function handleSignup(e) {
    e.preventDefault();
    
    const name = document.getElementById('new-name').value;
    const email = document.getElementById('new-email').value;
    const password = document.getElementById('new-password').value;
    
    try {
        // Send signup request to server
        // For demo, simulate successful signup
        currentUser = {
            id: 1,
            name: name,
            email: email,
            token: 'demo-token'
        };
        
        // Save user to local storage
        localStorage.setItem('bookstore-user', JSON.stringify(currentUser));
        
        // Update UI
        updateLoginUI();
        closeModals();
        
        // In a real app, you would send this to your server
        // const response = await fetch('/api/signup', {
        //     method: 'POST',
        //     headers: {
        //         'Content-Type': 'application/json'
        //     },
        //     body: JSON.stringify({ name, email, password })
        // });
        // const userData = await response.json();
        // currentUser = userData;
    } catch (error) {
        console.error('Signup error:', error);
        alert('Signup failed. Please try again.');
    }
}

// Check if user is logged in
function checkLoginStatus() {
    const savedUser = localStorage.getItem('bookstore-user');
    
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        updateLoginUI();
    }
}

// Update login UI
function updateLoginUI() {
    if (currentUser) {
        loginStatus.innerHTML = `
            <span>Welcome, ${currentUser.name}!</span>
            <button id="logout-btn">Logout</button>
        `;
        
        document.getElementById('logout-btn').addEventListener('click', logout);
    } else {
        loginStatus.innerHTML = `
            <button id="login-btn">Login</button>
            <button id="signup-btn">Sign Up</button>
        `;
        
        document.getElementById('login-btn').addEventListener('click', () => {
            loginModal.style.display = 'block';
        });
        
        document.getElementById('signup-btn').addEventListener('click', () => {
            signupModal.style.display = 'block';
        });
    }
}

// Logout function
function logout() {
    currentUser = null;
    localStorage.removeItem('bookstore-user');
    updateLoginUI();
}