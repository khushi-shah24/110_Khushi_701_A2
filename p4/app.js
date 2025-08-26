require('dotenv').config();
const express = require('express');
const session = require('express-session');
const mongoose = require('mongoose');
const MongoStore = require('connect-mongo');
const bcrypt = require('bcrypt');
const nodemailer = require('nodemailer');

const Admin = require('./models/Admin');
const Employee = require('./models/Employee');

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

const app = express();

app.use(express.urlencoded({ extended: true }));
app.set('view engine', 'ejs');

// --- Session Store
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: process.env.MONGODB_URI }),
    cookie: { maxAge: 3600000 }
  })
);

// --- Connect Mongoose
mongoose.connect(process.env.MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true });

// --- Nodemailer transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// --- Utility: Generate Random EmpID/Password
function generateEmpid() {
  return 'EMP' + Math.floor(1000 + Math.random() * 9000);
}
function generatePassword() {
  return Math.random().toString(36).slice(-8);
}

// --- Middleware: Auth
function ensureAdmin(req, res, next) {
  if (!req.session.adminId) return res.redirect('/login');
  next();
}

// --- Admin user initialize if not exists
Admin.findOne({ username: process.env.ADMIN_USERNAME }).then(async admin => {
  if (!admin) {
    const newAdmin = new Admin({ username: process.env.ADMIN_USERNAME, password: process.env.ADMIN_PASSWORD });
    await newAdmin.save();
    console.log('Default admin created');
  }
});

// --- ROUTES ---
app.get('/', (req, res) => {
  res.redirect('/login');
});

app.get('/login', (req, res) => {
  res.render('login', { errors: [], formData: {} });
});

app.post('/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const admin = await Admin.findOne({ username });
    if (admin && await admin.comparePassword(password)) {
      req.session.adminId = admin._id;
      return res.redirect('/dashboard');
    } else {
      return res.render('login', { errors: [{ msg: 'Invalid credentials' }], formData: req.body });
    }
  } catch (error) {
    return res.render('login', { errors: [{ msg: 'Login failed. Please try again.' }], formData: req.body });
  }
});

app.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

// --- Admin Dashboard
app.get('/dashboard', ensureAdmin, async (req, res) => {
  const count = await Employee.countDocuments();
  res.render('dashboard', { admin: req.session.adminId, count });
});

// --- List Employees
app.get('/employees', ensureAdmin, async (req, res) => {
  const employees = await Employee.find();
  res.render('employees', { employees });
});

// --- Add Employee Form
app.get('/employees/add', ensureAdmin, (req, res) => {
  res.render('add_employee', { error: null });
});

// --- Add Employee POST
app.post('/employees/add', ensureAdmin, async (req, res) => {
  const { name, email, baseSalary = 0, allowance = 0, deductions = 0, password } = req.body;
  const empid = generateEmpid();
  
  // Validate that password is provided
  if (!password || password.trim() === '') {
    return res.render('add_employee', { error: 'Password is required' });
  }
  
  const rawPassword = password.trim();
  
  try {
    const employee = new Employee({ empid, name, email, baseSalary, allowance, deductions, password: rawPassword });
    await employee.save();
    
    // Try to send email, but don't fail if email sending fails
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: 'Welcome to ERP System',
        text: `Hello ${name}, Your EMPID: ${empid}. Password: ${rawPassword}`
      });
      console.log(`Email sent successfully to ${email}`);
    } catch (emailError) {
      console.log(`Email sending failed for ${email}:`, emailError.message);
      console.log(`\n=== EMPLOYEE CREDENTIALS ===`);
      console.log(`EMPID: ${empid}`);
      console.log(`Password: ${rawPassword}`);
      console.log(`Email: ${email}`);
      console.log(`Name: ${name}`);
      console.log(`============================\n`);
    }
    
    res.redirect('/employees');
  } catch (e) {
    res.render('add_employee', { error: 'Could not add employee: ' + e.message });
  }
});

// --- Edit Employee Form
app.get('/employees/edit/:id', ensureAdmin, async (req, res) => {
  const emp = await Employee.findById(req.params.id);
  if (!emp) return res.redirect('/employees');
  res.render('edit_employee', { employee: emp, error: null });
});

// --- Edit Employee POST
app.post('/employees/edit/:id', ensureAdmin, async (req, res) => {
  try {
    const { name, email, baseSalary = 0, allowance = 0, deductions = 0 } = req.body;
    const emp = await Employee.findById(req.params.id);
    if (!emp) return res.redirect('/employees');
    emp.name = name;
    emp.email = email;
    emp.baseSalary = baseSalary;
    emp.allowance = allowance;
    emp.deductions = deductions;
    await emp.save();
    res.redirect('/employees');
  } catch (e) {
    res.render('edit_employee', { employee: emp, error: 'Update failed' });
  }
});

// --- Delete Employee
app.post('/employees/delete/:id', ensureAdmin, async (req, res) => {
  await Employee.findByIdAndDelete(req.params.id);
  res.redirect('/employees');
});

// --- Leave Management Routes
app.get('/leaves', ensureAdmin, async (req, res) => {
  try {
    const leaves = await Leave.find().populate('employeeId', 'name empid email').sort({ createdAt: -1 });
    res.render('leaves', { leaves });
  } catch (error) {
    res.redirect('/dashboard');
  }
});

app.post('/leaves/approve/:id', ensureAdmin, async (req, res) => {
  try {
    await Leave.findByIdAndUpdate(req.params.id, { status: 'approved' });
    res.redirect('/leaves');
  } catch (error) {
    res.redirect('/leaves');
  }
});

app.post('/leaves/reject/:id', ensureAdmin, async (req, res) => {
  try {
    await Leave.findByIdAndUpdate(req.params.id, { status: 'rejected' });
    res.redirect('/leaves');
  } catch (error) {
    res.redirect('/leaves');
  }
});

// --- Start Server
const PORT = process.env.PORT || 8000;
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));