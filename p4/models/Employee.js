const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const EmployeeSchema = new mongoose.Schema({
  empid: { type: String, required: true, unique: true },
  name: String,
  email: String,
  password: { type: String, required: true },
  baseSalary: Number,
  allowance: Number,
  deductions: Number,
  createdAt: { type: Date, default: Date.now },
});

EmployeeSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

EmployeeSchema.methods.checkPassword = function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

EmployeeSchema.virtual('netSalary').get(function() {
  return (this.baseSalary || 0) + (this.allowance || 0) - (this.deductions || 0);
});

module.exports = mongoose.model('Employee', EmployeeSchema);