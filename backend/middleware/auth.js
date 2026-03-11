const jwt = require('jsonwebtoken');
const Student = require('../models/Student');

// Verify JWT Token
const authenticateToken = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'No token provided'
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        const student = await Student.findById(decoded.studentId);

        if (!student) {
            return res.status(401).json({
                success: false,
                message: 'Invalid token'
            });
        }

        req.student = student;
        req.studentId = decoded.studentId;
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Token expired'
            });
        }
        
        return res.status(401).json({
            success: false,
            message: 'Invalid token'
        });
    }
};

// Check if student is enrolled in course
const checkEnrollment = async (req, res, next) => {
    try {
        const { courseId } = req.body;
        const studentId = req.studentId;

        const Enrollment = require('../models/Enrollment');
        const enrollment = await Enrollment.findOne({
            student: studentId,
            course: courseId
        });

        if (!enrollment) {
            return res.status(403).json({
                success: false,
                message: 'Not enrolled in this course'
            });
        }

        req.enrollment = enrollment;
        next();
    } catch (error) {
        console.error('Check enrollment error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

module.exports = { authenticateToken, checkEnrollment };