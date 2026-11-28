const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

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

// ==========================================
// دیتابیس موقت در حافظه (برای ثبت‌نام و ورود)
// ==========================================
let users = [];
let nextUserId = 1;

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
// مسیرهای ثبت‌نام و ورود (اضافه شده)
// ==========================================
app.post('/api/register', (req, res) => {
  const { firstName, lastName, studentId, email, password } = req.body;

  // چک کردن اینکه کاربر قبلا ثبت‌نام نکرده باشه
  const existingUser = users.find(u => u.studentId === studentId);
  if (existingUser) {
    return res.status(400).json({ message: 'این شماره دانشجویی قبلا ثبت شده است' });
  }

  const newUser = {
    id: nextUserId++,
    firstName: firstName,
    lastName: lastName,
    studentId: studentId,
    email: email
  };

  // ذخیره کاربر همراه با رمز عبور در آرایه
  users.push({ ...newUser, password: password });

  res.status(200).json({
    message: 'ثبت‌نام با موفقیت انجام شد',
    user: newUser
  });
});

app.post('/api/login', (req, res) => {
  const { studentId, password } = req.body;

  // پیدا کردن کاربر با شماره دانشجویی و رمز عبور
  const user = users.find(u => u.studentId === studentId && u.password === password);

  if (!user) {
    return res.status(401).json({ message: 'اطلاعات وارد شده صحیح نیست' });
  }

  // حذف رمز عبور از اطلاعاتی که به اپ فرستاده میشه (برای امنیت)
  const { password: _, ...userWithoutPassword } = user;

  res.status(200).json({
    message: 'ورود با موفقیت انجام شد',
    user: userWithoutPassword
  });
});

app.listen(port, () => {
  console.log('Server running on port ' + port);
});
