const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Course title is required'],
        trim: true,
        minlength: [3, 'Title must be at least 3 characters'],
        maxlength: [200, 'Title cannot exceed 200 characters']
    },
    code: {
        type: String,
        required: [true, 'Course code is required'],
        unique: true,
        trim: true,
        uppercase: true,
        match: [/^[A-Z]{2,4}\d{3,4}$/, 'Course code must be in format like CS101']
    },
    credits: {
        type: Number,
        required: [true, 'Credits are required'],
        min: [1, 'Credits must be at least 1'],
        max: [6, 'Credits cannot exceed 6']
    },
    instructor: {
        type: String,
        required: [true, 'Instructor name is required'],
        trim: true,
        maxlength: [100, 'Instructor name cannot exceed 100 characters']
    },
    description: {
        type: String,
        trim: true,
        maxlength: [1000, 'Description cannot exceed 1000 characters']
    },
    capacity: {
        type: Number,
        required: [true, 'Course capacity is required'],
        min: [1, 'Capacity must be at least 1'],
        default: 30
    },
    enrolledStudents: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student'
    }],
    semester: {
        type: String,
        enum: ['Fall', 'Spring', 'Summer', 'Winter'],
        default: 'Fall'
    },
    year: {
        type: Number,
        required: true,
        default: new Date().getFullYear()
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Update the updatedAt timestamp before saving
courseSchema.pre('save', function(next) {
    this.updatedAt = Date.now();
    next();
});

// Index for faster queries
courseSchema.index({ code: 1 });
courseSchema.index({ instructor: 1 });
courseSchema.index({ semester: 1, year: 1 });

module.exports = mongoose.model('Course', courseSchema);