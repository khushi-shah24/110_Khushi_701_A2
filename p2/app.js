const express = require('express');
const session = require('express-session');
const FileStore = require('session-file-store')(session);
const bodyParser = require('body-parser');
const app = express();

app.use(bodyParser.urlencoded({ extended: false }));
app.set('view engine', 'ejs');

app.use(session({
  store: new FileStore({
    path: './sessions',       // directory to store session files
    logFn: function(){}       // optional, suppress file store logs
  }),
  secret: 'my_secret_key',    // change to your own secret
  resave: false,
  saveUninitialized: false
}));

// Simple login page
app.get('/login', (req, res) => {
  res.render('login');
});

// Handle login logic
app.post('/login', (req, res) => {
  // Basic check, replace with your auth logic
  if (req.body.username === 'admin' && req.body.password === 'password') {
    req.session.user = req.body.username;
    res.redirect('/dashboard');
  } else {
    res.send('Invalid credentials! <a href="/login">Try again</a>');
  }
});

// Simple dashboard to check login status
app.get('/dashboard', (req, res) => {
  if (req.session.user) {
    res.send(`Hello, ${req.session.user}! <a href="/logout">Logout</a>`);
  } else {
    res.redirect('/login');
  }
});

app.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
});

app.listen(8000, () => console.log('Server running on http://localhost:8000'));