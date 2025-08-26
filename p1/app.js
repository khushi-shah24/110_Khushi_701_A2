const express=require('express');
const bodyparser=require('body-parser');
const multer=require('multer');
const session=require('express-session');
const path=require('path');
const app=express();
app.use(bodyparser.urlencoded({extended:true}));
app.use(session({
  secret: 'secret-key',
  resave: false,
  saveUninitialized: true
}));

app.use(express.static('uploads'));
app.set('view engine', 'ejs');

const storage=multer.diskStorage({
  destination: function(req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function(req, file, cb) {
    cb(null, Date.now() + '-' + path.extname(file.originalname));
  }
});

const upload=multer({storage: storage,
     fileFilter: (req, file, cb) => {
        const filetypes = /jpeg|jpg|png/;
        const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
        if (extname) return cb(null, true);
        cb('Error: Images Only!');
    }
});

app.get('/', (req, res) => {    
    res.render('form', { errors: {}, old: {}, files: {} });
});

app.post("/",upload.fields([
        { name: 'profile_pic', maxCount: 1 },
        { name: 'other_pics', maxCount: 5 }
    ]),
    (req, res) => {
        const { username, password, confirm_password, email, gender, hobbies } = req.body;
        let errors = {};

        // Basic validations
        if (!username || username.trim().length < 3) errors.username = 'Username must be at least 3 characters.';
        if (!password || password.length < 5) errors.password = 'Password must be at least 5 characters.';
        if (password !== confirm_password) errors.confirm_password = 'Passwords do not match.';
        if (!email || !/^\S+@\S+\.\S+$/.test(email)) errors.email = 'Invalid email.';
        if (!gender) errors.gender = 'Gender is required.';
        if (!hobbies) errors.hobbies = 'Select at least one hobby.';
        if (!req.files['profile_pic']) errors.profile_pic = 'Profile picture required.';

        // If errors, render form again with old values and error messages
        if (Object.keys(errors).length > 0) {
            res.render('form', {
                errors,
                old: req.body,
                files: req.files
            });
        } else {
            res.render('display', {
                data: {
                    username,
                    email,
                    gender,
                    hobbies: Array.isArray(hobbies) ? hobbies : [hobbies]
                },
                files: req.files
            });
        }
    }
);

app.listen(8000, () => console.log('Server running on http://localhost:8000'));