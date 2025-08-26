require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const path = require('path');

const Employee = require('../p4/models/Employee');

const app = express();

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static('D:/Code/MERN(Full stack)/Ass_MERN/110_khushi_701_A2/p4/public'));

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true });

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'employee_jwt_secret';

// Leave Application Schema
const LeaveSchema = new mongoose.Schema({
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  empid: String,
  date: { type: Date, required: true },
  reason: { type: String, required: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

const Leave = mongoose.model('Leave', LeaveSchema);

// JWT Middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
}

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../p4/public', 'employee_login.html'));});

// Employee Login API
app.post('/api/login', async (req, res) => {
  try {
    const { empid, password } = req.body;
    console.log('Login attempt:', { empid, password }); // Debug log
    
    // Try to find by empid first, then by email as fallback
    let employee = await Employee.findOne({ empid });
    if (!employee) {
      employee = await Employee.findOne({ email: empid });
    }
    
    console.log('Employee found:', employee ? 'Yes' : 'No'); // Debug log
    if (employee) {
      console.log('Found employee:', { empid: employee.empid, email: employee.email, name: employee.name });
    }
    
    if (!employee) {
      return res.status(401).json({ error: 'Employee not found with that EMPID or email' });
    }
    
    const passwordMatch = await employee.checkPassword(password);
    console.log('Password match:', passwordMatch); // Debug log
    
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid password' });
    }

    const token = jwt.sign(
      { id: employee._id, empid: employee.empid, name: employee.name },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({ token, employee: { id: employee._id, empid: employee.empid, name: employee.name, email: employee.email } });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed: ' + error.message });
  }
});

// Get Employee Profile
app.get('/api/profile', authenticateToken, async (req, res) => {
  try {
    const employee = await Employee.findById(req.user.id);
    if (!employee) return res.status(404).json({ error: 'Employee not found' });
    
    res.json({
      empid: employee.empid,
      name: employee.name,
      email: employee.email,
      baseSalary: employee.baseSalary,
      allowance: employee.allowance,
      deductions: employee.deductions,
      netSalary: (employee.baseSalary || 0) + (employee.allowance || 0) - (employee.deductions || 0),
      createdAt: employee.createdAt
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// Apply for Leave
app.post('/api/leave', authenticateToken, async (req, res) => {
  try {
    const { date, reason } = req.body;
    
    const leave = new Leave({
      employeeId: req.user.id,
      empid: req.user.empid,
      date: new Date(date),
      reason
    });

    await leave.save();
    res.json({ message: 'Leave application submitted successfully', leave });
  } catch (error) {
    res.status(500).json({ error: 'Failed to submit leave application' });
  }
});

// Get Leave Applications
app.get('/api/leaves', authenticateToken, async (req, res) => {
  try {
    const leaves = await Leave.find({ employeeId: req.user.id }).sort({ createdAt: -1 });
    res.json(leaves);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch leave applications' });
  }
});

// Static pages
app.get('/profile', (req, res) => {
  res.sendFile(path.join(__dirname, '../p4/public', 'profile.html'));
});

app.get('/leave', (req, res) => {
  res.sendFile(path.join(__dirname, '../p4/public', 'leave.html'));
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Employee portal running at http://localhost:${PORT}`));