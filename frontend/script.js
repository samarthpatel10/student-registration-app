// JAVASCRIPT LOGIC - Frontend Application

// API Configuration
const API_URL = 'http://localhost:5000/api';

// State Management
let currentUser = null;
let enrolledCourses = [];

// DOM Elements
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const navLinks = document.getElementById('nav-links');
const courseList = document.getElementById('course-list');
const enrolledList = document.getElementById('enrolled-list');
const userNameDisplay = document.getElementById('user-name-display');

// Initialize on Page Load
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
});

// Check Authentication Status
function checkAuth() {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (token && user) {
        currentUser = JSON.parse(user);
        updateNav();
        showPage('dashboard-page');
    } else {
        updateNav();
        showPage('login-page');
    }
}

// Page Navigation
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.add('hidden');
    });
    
    document.getElementById(pageId).classList.remove('hidden');
    
    if (pageId === 'dashboard-page') {
        loadCourses();
        loadEnrolledCourses();
    }
}

// Update Navigation
function updateNav() {
    if (currentUser) {
        userNameDisplay.textContent = currentUser.name;
        navLinks.innerHTML = `
            <span>Welcome, ${currentUser.name}</span>
            <button onclick="logout()">Logout</button>
        `;
    } else {
        navLinks.innerHTML = `
            <button onclick="showPage('login-page')">Login</button>
            <button onclick="showPage('register-page')">Register</button>
        `;
    }
}

// Show Error Message
function showError(element, message) {
    element.textContent = message;
    element.classList.add('show');
    setTimeout(() => {
        element.classList.remove('show');
    }, 5000);
}

// ==================== AUTHENTICATION ====================

// Register New Student
registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const name = document.getElementById('reg-name').value.trim();
    const studentId = document.getElementById('reg-id').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-pass').value;
    const errorElement = document.getElementById('register-error');
    
    // Client-side validation
    if (!name || !studentId || !email || !password) {
        showError(errorElement, 'All fields are required');
        return;
    }
    
    if (password.length < 6) {
        showError(errorElement, 'Password must be at least 6 characters');
        return;
    }
    
    if (!isValidEmail(email)) {
        showError(errorElement, 'Please enter a valid email address');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name, studentId, email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert('Registration successful! Please log in.');
            showPage('login-page');
            registerForm.reset();
        } else {
            showError(errorElement, data.message || 'Registration failed');
        }
    } catch (error) {
        showError(errorElement, 'Network error. Please try again.');
        console.error('Registration error:', error);
    }
});

// Login Student
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const studentId = document.getElementById('login-id').value.trim();
    const password = document.getElementById('login-pass').value;
    const errorElement = document.getElementById('login-error');
    
    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ studentId, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.student));
            
            currentUser = data.student;
            updateNav();
            showPage('dashboard-page');
            loginForm.reset();
        } else {
            showError(errorElement, data.message || 'Login failed');
        }
    } catch (error) {
        showError(errorElement, 'Network error. Please try again.');
        console.error('Login error:', error);
    }
});

// Logout
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    currentUser = null;
    enrolledCourses = [];
    updateNav();
    showPage('login-page');
}

// ==================== COURSE MANAGEMENT ====================

// Load Available Courses
async function loadCourses() {
    try {
        const response = await fetch(`${API_URL}/courses`);
        const data = await response.json();
        
        if (!data.success) {
            courseList.innerHTML = '<p>Error loading courses. Please try again.</p>';
            return;
        }
        
        courseList.innerHTML = '';
        
        if (data.data.length === 0) {
            courseList.innerHTML = '<p>No courses available at the moment.</p>';
            return;
        }
        
        data.data.forEach(course => {
            const isEnrolled = enrolledCourses.includes(course._id);
            const card = createCourseCard(course, isEnrolled);
            courseList.appendChild(card);
        });
    } catch (error) {
        console.error('Error loading courses:', error);
        courseList.innerHTML = '<p>Error loading courses. Please try again.</p>';
    }
}

// Load Enrolled Courses
async function loadEnrolledCourses() {
    const token = localStorage.getItem('token');
    
    if (!token) {
        enrolledList.innerHTML = '<p>Please log in to view enrolled courses.</p>';
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/enrollments`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (!data.success) {
            enrolledList.innerHTML = '<p>Error loading enrolled courses.</p>';
            return;
        }
        
        enrolledList.innerHTML = '';
        
        if (data.data.length === 0) {
            enrolledList.innerHTML = '<p>No courses enrolled yet.</p>';
            return;
        }
        
        data.data.forEach(enrollment => {
            const card = createCourseCard(enrollment.course, true, enrollment._id);
            enrolledList.appendChild(card);
        });
    } catch (error) {
        console.error('Error loading enrolled courses:', error);
        enrolledList.innerHTML = '<p>Error loading enrolled courses.</p>';
    }
}

// Create Course Card
function createCourseCard(course, isEnrolled, enrollmentId = null) {
    const card = document.createElement('div');
    card.className = 'course-card';
    
    let actionButton = '';
    
    if (isEnrolled) {
        actionButton = `
            <span class="enrolled-badge">Enrolled</span>
            <button class="drop-btn" onclick="dropCourse('${enrollmentId}')">Drop</button>
        `;
    } else {
        actionButton = `<button class="enroll-btn" onclick="enrollCourse('${course._id}')">Enroll</button>`;
    }
    
    card.innerHTML = `
        <h3>${course.title}</h3>
        <p><strong>Code:</strong> ${course.code} | <strong>Credits:</strong> ${course.credits}</p>
        <p><strong>Instructor:</strong> ${course.instructor}</p>
        <p><strong>Capacity:</strong> ${course.enrolledStudents?.length || 0}/${course.capacity}</p>
        ${actionButton}
    `;
    
    return card;
}

// Enroll in Course
async function enrollCourse(courseId) {
    const token = localStorage.getItem('token');
    
    if (!token) {
        alert('Please log in to enroll in courses.');
        showPage('login-page');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/enrollments/enroll`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ courseId })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert('Course enrolled successfully!');
            enrolledCourses.push(courseId);
            loadCourses();
            loadEnrolledCourses();
        } else {
            alert(data.message || 'Enrollment failed');
        }
    } catch (error) {
        console.error('Enrollment error:', error);
        alert('Network error. Please try again.');
    }
}

// Drop Course
async function dropCourse(enrollmentId) {
    const token = localStorage.getItem('token');
    
    if (!token) {
        alert('Please log in to drop courses.');
        showPage('login-page');
        return;
    }
    
    if (!confirm('Are you sure you want to drop this course?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/enrollments/${enrollmentId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert('Course dropped successfully!');
            enrolledCourses = enrolledCourses.filter(id => id !== data.data?.course?._id);
            loadCourses();
            loadEnrolledCourses();
        } else {
            alert(data.message || 'Dropping course failed');
        }
    } catch (error) {
        console.error('Drop course error:', error);
        alert('Network error. Please try again.');
    }
}

// ==================== UTILITY FUNCTIONS ====================

// Validate Email
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Format Date
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

// Get Course Status
function getCourseStatus(status) {
    const statusMap = {
        'enrolled': 'Enrolled',
        'completed': 'Completed',
        'dropped': 'Dropped',
        'failed': 'Failed'
    };
    return statusMap[status] || status;
}