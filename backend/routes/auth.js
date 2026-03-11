const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Student = require('../models/Student');

// Register New Student
router.post('/register', async (req, res) => {
    try {
        const { name, studentId, password, email } = req.body;

        // Validation
        if (!name || !studentId || !password || !email) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }

        // Check if student already exists
        const existingStudent = await Student.findOne({
            $or: [{ studentId }, { email }]
        });

        if (existingStudent) {
            return res.status(400).json({
                success: false,
                message: 'Student ID or Email already exists'
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create new student
        const student = new Student({
            name,
            studentId,
            password: hashedPassword,
            email
        });

        await student.save();

        // Generate JWT token
        const token = jwt.sign(
            { studentId: student.studentId },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRE || '24h' }
        );

        res.status(201).json({
            success: true,
            message: 'Registration successful',
            token,
            student: {
                id: student._id,
                name: student.name,
                studentId: student.studentId,
                email: student.email
            }
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error during registration',
            error: error.message
        });
    }
});

// Login Student
router.post('/login', async (req, res) => {
    try {
        const { studentId, password } = req.body;

        // Validation
        if (!studentId || !password) {
            return res.status(400).json({
                success: false,
                message: 'Student ID and Password are required'
            });
        }

        // Find student
        const student = await Student.findOne({ studentId }).select('+password');

        if (!student) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Verify password
        const isMatch = await bcrypt.compare(password, student.password);

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            { studentId: student.studentId },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRE || '24h' }
        );

        res.json({
            success: true,
            message: 'Login successful',
            token,
            student: {
                id: student._id,
                name: student.name,
                studentId: student.studentId,
                email: student.email
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error during login',
            error: error.message
        });
    }
});

// Get Current Student
router.get('/me', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'No token provided'
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const student = await Student.findById(decoded.studentId)
            .populate('enrolledCourses')
            .select('-password');

        if (!student) {
            return res.status(404).json({
                success: false,
                message: 'Student not found'
            });
        }

        res.json({
            success: true,
            student
        });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(401).json({
            success: false,
            message: 'Invalid token'
        });
    }
});

module.exports = router;