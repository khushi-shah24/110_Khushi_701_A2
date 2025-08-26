const express = require('express');
const session = require('express-session');
const { createClient } = require('redis');
const { RedisStore } = require('connect-redis');  // For connect-redis v9.x
const bodyParser = require('body-parser');
const app = express();

// Create Redis client using Redis Cloud
const redisClient = createClient({ 
  url: 'redis://default:3Pqhm8AkydpXHHjQqQH8V1iuCHQq9J8V@redis-10465.c265.us-east-1-2.ec2.redns.redis-cloud.com:10465'
});
redisClient.connect().catch(console.error);

app.use(bodyParser.urlencoded({ extended: false }));

app.use(session({
  store: new RedisStore({ 
    client: redisClient,
    prefix: 'myapp:'
  }),
  secret: 'your_secret_key_here',  // Replace with your actual secret
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false }        // Set true if HTTPS
}));

app.set('view engine', 'ejs'); // Use EJS for templates

// Login form route
app.get('/login', (req, res) => {
  res.render('login');  // Make sure login.ejs exists in /views folder
});

// Handle login
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (username === 'admin' && password === 'password') {  // Dummy authentication
    req.session.user = username;
    res.redirect('/dashboard');
  } else {
    res.render('login', { error: 'Invalid credentials' });
  }
});

// Dashboard route
app.get('/dashboard', (req, res) => {
  if (req.session.user) {
    res.send(`Welcome, ${req.session.user}! <a href="/logout">Logout</a>`);
  } else {
    res.redirect('/login');
  }
});

// Logout route
app.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
});

app.listen(8000, () => {
  console.log('Server running on http://localhost:8000');
});
