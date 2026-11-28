const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const axios = require('axios'); // اضافه شد برای ارتباط با هوش مصنوعی

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '50mb' })); // افزایش حجم برای ارسال عکس در آینده

// ==========================================
// اتصال به دیتابیس MongoDB
// ==========================================
const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://manif125837_db_user:رمز_خودت@cluster0.qvqy5wo.mongodb.net/daneshyar?retryWrites=true&w=majority';

mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// ==========================================
// مدل کاربر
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
// مسیرهای ثبت‌نام و ورود
// ==========================================
app.post('/api/register', async (req, res) => {
  try {
    const { firstName, lastName, studentId, email, password } = req.body;
    const existingUser = await User.findOne({ studentId });
    if (existingUser) {
      return res.status(400).json({ message: 'این شماره دانشجویی قبلا ثبت شده است' });
    }
    const newUser = await User.create({ firstName, lastName, studentId, email, password });
    res.status(200).json({
      message: 'ثبت‌نام با موفقیت انجام شد',
      user: { id: newUser._id.toString(), firstName: newUser.firstName, lastName: newUser.lastName, studentId: newUser.studentId, email: newUser.email }
    });
  } catch (error) {
    res.status(500).json({ message: 'خطا در سرور' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { studentId, password } = req.body;
    const user = await User.findOne({ studentId, password });
    if (!user) {
      return res.status(401).json({ message: 'اطلاعات وارد شده صحیح نیست' });
    }
    res.status(200).json({
      message: 'ورود با موفقیت انجام شد',
      user: { id: user._id.toString(), firstName: user.firstName, lastName: user.lastName, studentId: user.studentId, email: user.email }
    });
  } catch (error) {
    res.status(500).json({ message: 'خطا در سرور' });
  }
});

// ==========================================
// مسیر جدید: ارتباط با هوش مصنوعی (پروکسی امن)
// ==========================================
app.post('/api/chat', async (req, res) => {
  try {
    const apiKey = process.env.AI_API_KEY; // گرفتن کلید از Environment Render
    if (!apiKey) {
      return res.status(500).json({ error: 'AI API Key is not configured on server.' });
    }

    // دریافت اطلاعات از اپلیکیشن اندروید و ارسال به GapGPT
    const response = await axios.post('https://api.gapgpt.app/v1/chat/completions', req.body, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    });

    // برگرداندن جواب هوش مصنوعی به اپلیکیشن
    res.status(200).json(response.data);
  } catch (error) {
    console.error('AI API Error:', error.response ? error.response.data : error.message);
    res.status(error.response ? error.response.status : 500).json({ 
      error: 'خطا در ارتباط با هوش مصنوعی',
      details: error.response ? error.response.data : error.message
    });
  }
});

app.listen(port, () => {
  console.log('Server running on port ' + port);
});
