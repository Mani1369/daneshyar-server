const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// ==========================================
// اتصال به دیتابیس MongoDB
// ==========================================
// به جای <db_password> رمز واقعی خودت رو بذار (اگر از Env Var استفاده نکنی)
const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://manif125837_db_user:<db_password>@cluster0.qvqy5wo.mongodb.net/daneshyar?retryWrites=true&w=majority';

mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// ==========================================
// مدل کاربر برای دیتابیس
// ==========================================
const userSchema = new mongoose.Schema({
  firstName: String,
  lastName: String,
  studentId: { type: String, unique: true, required: true },
  email: String,
  password: String
});

const User = mongoose.model('User', userSchema);

// ==========================================
// بارگذاری اطلاعات دروس
// ==========================================
const coursesData = {};
const dataDir = path.join(__dirname, 'data');

try {
  const files = fs.readdirSync(dataDir);
  files.forEach(file => {
    if (file.endsWith('.json')) {
      const content = fs.readFileSync(path.join(dataDir, file), 'utf8');
      const data = JSON.parse(content);
      coursesData[data.field] = data;
    }
  });
} catch (err) {
  console.log('Data folder not found or empty.');
}

// --- مسیرهای مربوط به دروس ---
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running!' });
});

app.get('/api/fields', (req, res) => {
  res.json(Object.keys(coursesData));
});

app.get('/api/courses/:fieldName', (req, res) => {
  const fieldName = decodeURIComponent(req.params.fieldName);
  const data = coursesData[fieldName];
  data ? res.json(data) : res.status(404).json({ error: 'Not found' });
});

app.get('/api/all-courses', (req, res) => {
  res.json(coursesData);
});

// ==========================================
// مسیرهای ثبت‌نام و ورود (متصل به دیتابیس)
// ==========================================
app.post('/api/register', async (req, res) => {
  try {
    const { firstName, lastName, studentId, email, password } = req.body;

    // چک کردن اینکه کاربر قبلا ثبت‌نام نکرده باشه
    const existingUser = await User.findOne({ studentId });
    if (existingUser) {
      return res.status(400).json({ message: 'این شماره دانشجویی قبلا ثبت شده است' });
    }

    // ساخت کاربر جدید در دیتابیس
    const newUser = await User.create({
      firstName,
      lastName,
      studentId,
      email,
      password
    });

    res.status(200).json({
      message: 'ثبت‌نام با موفقیت انجام شد',
      user: {
        id: newUser._id,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        studentId: newUser.studentId,
        email: newUser.email
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'خطا در سرور' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { studentId, password } = req.body;

    // پیدا کردن کاربر در دیتابیس
    const user = await User.findOne({ studentId, password });

    if (!user) {
      return res.status(401).json({ message: 'اطلاعات وارد شده صحیح نیست' });
    }

    res.status(200).json({
      message: 'ورود با موفقیت انجام شد',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        studentId: user.studentId,
        email: user.email
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'خطا در سرور' });
  }
});

app.listen(port, () => {
  console.log('Server running on port ' + port);
});
