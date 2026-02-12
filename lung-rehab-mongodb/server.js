const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const path = require('path');
const puppeteer = require('puppeteer');
const fs = require('fs');
const { User, LessonProgress, TestResult, Certificate } = require('./models');

const app = express();
const PORT = process.env.PORT || 3000;

// Важно для Render / прокси (иначе secure cookies могут не работать)
app.set('trust proxy', 1);

// ============ ПОДКЛЮЧЕНИЕ К MONGODB ============
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/lung-rehab';

mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ MongoDB подключена успешно'))
  .catch(err => console.error('❌ Ошибка подключения к MongoDB:', err));

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// ============ СТАТИКА + ГЛАВНАЯ СТРАНИЦА ============
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// (не обязательно, но очень удобно для проверки что сервер жив)
app.get("/health", (req, res) => {
  res.json({ ok: true });
});

// ============ СЕССИИ ============
app.use(session({
  secret: process.env.SESSION_SECRET || 'lung-rehab-secret-key-2026',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: MONGODB_URI,
    touchAfter: 24 * 3600 // Обновлять сессию раз в 24 часа
  }),
  cookie: {
    maxAge: 24 * 60 * 60 * 1000, // 24 часа
    secure: process.env.NODE_ENV === 'production', // HTTPS в продакшене
    sameSite: 'lax'
  }
}));

// ============ ПАПКА ДЛЯ СЕРТИФИКАТОВ ============
const certificatesDir = path.join(__dirname, 'certificates');
if (!fs.existsSync(certificatesDir)) {
  fs.mkdirSync(certificatesDir, { recursive: true });
}

// Middleware для проверки авторизации
function isAuthenticated(req, res, next) {
  if (req.session.userId) {
    next();
  } else {
    res.status(401).json({ error: 'Необходима авторизация' });
  }
}

// ============ РЕГИСТРАЦИЯ ============
app.post('/api/register', async (req, res) => {
  const { username, email, password, full_name } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Заполните все обязательные поля' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      username,
      email,
      password: hashedPassword,
      full_name
    });

    await user.save();

    // Инициализация прогресса для всех уроков
    const progressPromises = [];
    for (let i = 1; i <= 7; i++) {
      progressPromises.push(
        new LessonProgress({
          user_id: user._id,
          lesson_number: i
        }).save()
      );
    }
    await Promise.all(progressPromises);

    res.json({ success: true, message: 'Регистрация успешна' });
  } catch (error) {
    console.error('Ошибка регистрации:', error);
    if (error.code === 11000) {
      res.status(400).json({ error: 'Пользователь с таким email или логином уже существует' });
    } else {
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  }
});

// ============ ВХОД ============
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    const validPassword = await bcrypt.compare(password, user.password);

    if (!validPassword) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    req.session.userId = user._id.toString();
    req.session.username = user.username;

    res.json({
      success: true,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        full_name: user.full_name
      }
    });
  } catch (error) {
    console.error('Ошибка входа:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ============ ВЫХОД ============
app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

// ============ ПОЛУЧИТЬ ТЕКУЩЕГО ПОЛЬЗОВАТЕЛЯ ============
app.get('/api/user', isAuthenticated, async (req, res) => {
  try {
    const user = await User.findById(req.session.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }
    res.json({
      id: user._id,
      username: user.username,
      email: user.email,
      full_name: user.full_name,
      created_at: user.created_at
    });
  } catch (error) {
    console.error('Ошибка получения пользователя:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ============ ОТМЕТИТЬ УРОК КАК ПРОЙДЕННЫЙ ============
app.post('/api/lesson/complete', isAuthenticated, async (req, res) => {
  const { lesson_number } = req.body;

  try {
    await LessonProgress.updateOne(
      { user_id: req.session.userId, lesson_number },
      {
        completed: true,
        completed_at: new Date()
      }
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Ошибка обновления прогресса:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ============ ПОЛУЧИТЬ ПРОГРЕСС ПОЛЬЗОВАТЕЛЯ ============
app.get('/api/progress', isAuthenticated, async (req, res) => {
  try {
    const progress = await LessonProgress.find({ user_id: req.session.userId })
      .sort({ lesson_number: 1 })
      .select('lesson_number completed completed_at');

    res.json(progress);
  } catch (error) {
    console.error('Ошибка получения прогресса:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ============ СОХРАНИТЬ РЕЗУЛЬТАТ ТЕСТА ============
app.post('/api/test/submit', isAuthenticated, async (req, res) => {
  const { score, total_questions, answers } = req.body;
  const passed = score >= 14;

  try {
    // Обновляем test_score в модели User
    await User.updateOne(
      { _id: req.session.userId },
      { test_score: score }
    );

    const testResult = new TestResult({
      user_id: req.session.userId,
      score,
      total_questions,
      answers: JSON.stringify(answers),
      passed
    });

    await testResult.save();

    res.json({ success: true, passed });
  } catch (error) {
    console.error('Ошибка сохранения теста:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ============ ПОЛУЧИТЬ РЕЗУЛЬТАТЫ ТЕСТОВ ============
app.get('/api/test/results', isAuthenticated, async (req, res) => {
  try {
    const results = await TestResult.find({ user_id: req.session.userId })
      .sort({ taken_at: -1 })
      .select('score total_questions passed taken_at');

    res.json({ results });
  } catch (error) {
    console.error('Ошибка получения результатов:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ============ ГЕНЕРАЦИЯ СЕРТИФИКАТА ============
app.post('/api/certificate', async (req, res) => {
  try {
    const { username } = req.body;

    if (!username) {
      return res.status(400).json({ error: 'Username required' });
    }

    // Находим пользователя
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Проверяем что тест пройден
    if (!user.test_score || user.test_score < 14) {
      return res.status(400).json({ error: 'Test not passed. Minimum score is 14/20' });
    }

    console.log('Generating certificate for:', user.full_name || username);

    // HTML сертификата (ДОБАВЛЕНО!)
    const certificateHTML = `
<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: 'Georgia', serif;
    width: 210mm;
    height: 297mm;
    padding: 40mm;
    background: white;
    position: relative;
  }
  .border {
    position: absolute;
    top: 15mm;
    left: 15mm;
    right: 15mm;
    bottom: 15mm;
    border: 3px solid #3b82f6;
  }
  .header {
    text-align: center;
    margin-bottom: 40px;
  }
  .icon {
    font-size: 80px;
    margin-bottom: 20px;
  }
  h1 {
    font-size: 48px;
    color: #1e293b;
    margin-bottom: 10px;
    letter-spacing: 3px;
    text-transform: uppercase;
  }
  .subtitle {
    font-size: 18px;
    color: #64748b;
    font-style: italic;
  }
  .body {
    text-align: center;
    margin: 60px 0;
    line-height: 2;
  }
  .text {
    font-size: 18px;
    color: #334155;
  }
  .name {
    font-size: 42px;
    color: #3b82f6;
    font-weight: 700;
    margin: 30px 0;
    text-decoration: underline;
    text-decoration-thickness: 3px;
  }
  .description {
    font-size: 18px;
    color: #475569;
    margin: 30px 0;
  }
  .stats {
    display: flex;
    justify-content: center;
    gap: 60px;
    margin: 40px 0;
  }
  .stat {
    text-align: center;
  }
  .stat-value {
    font-size: 36px;
    color: #3b82f6;
    font-weight: 700;
  }
  .stat-label {
    font-size: 14px;
    color: #64748b;
    text-transform: uppercase;
    letter-spacing: 1px;
  }
  .footer {
    display: flex;
    justify-content: space-between;
    margin-top: 80px;
    padding-top: 30px;
    border-top: 2px solid #e2e8f0;
  }
  .signature {
    text-align: center;
  }
  .signature-line {
    width: 200px;
    border-bottom: 2px solid #334155;
    margin-bottom: 10px;
  }
  .date {
    text-align: right;
    font-size: 14px;
    color: #64748b;
  }
  .watermark {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%) rotate(-45deg);
    font-size: 120px;
    color: rgba(59, 130, 246, 0.03);
    font-weight: 900;
    z-index: -1;
  }
</style>
</head>
<body>
  <div class="border"></div>
  <div class="watermark">СЕРТИФИКАТ</div>
  
  <div class="header">
    <div class="icon">🫁</div>
    <h1>Сертификат</h1>
    <p class="subtitle">о прохождении образовательной программы</p>
  </div>

  <div class="body">
    <p class="text">Настоящий сертификат подтверждает, что</p>
    <div class="name">${user.full_name || user.username}</div>
    <p class="description">
      успешно завершил(а) образовательную программу<br>
      <strong>«Реабилитация лёгких после лечения онкологических заболеваний»</strong>
    </p>

    <div class="stats">
      <div class="stat">
        <div class="stat-value">7</div>
        <div class="stat-label">Уроков</div>
      </div>
      <div class="stat">
        <div class="stat-value">${user.test_score}</div>
        <div class="stat-label">Баллов</div>
      </div>
      <div class="stat">
        <div class="stat-value">100%</div>
        <div class="stat-label">Прогресс</div>
      </div>
    </div>
  </div>

  <div class="footer">
    <div class="signature">
      <div class="signature-line"></div>
      <div>Руководитель программы</div>
      <div style="font-style: italic; font-size: 12px; color: #64748b;">Образовательная платформа</div>
    </div>
    <div class="date">
      Выдан: ${new Date().toLocaleDateString('ru-RU', { year: 'numeric', month: 'long', day: 'numeric' })}
    </div>
  </div>
</body>
</html>
    `;

    // Настройки Puppeteer для Render.com
    const puppeteerOptions = {
      headless: 'new', // Новый headless режим
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu'
      ],
      timeout: 60000 // 60 секунд таймаут
    };

    // Если на production (Render) - используем системный Chrome
    if (process.env.NODE_ENV === 'production') {
      puppeteerOptions.executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || '/usr/bin/chromium-browser';
    }

    const browser = await puppeteer.launch(puppeteerOptions);
    const page = await browser.newPage();

    await page.setContent(certificateHTML, {
      waitUntil: 'networkidle0',
      timeout: 30000
    });

    // Генерируем PDF
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '0mm',
        right: '0mm',
        bottom: '0mm',
        left: '0mm'
      }
    });

    await browser.close();

    console.log('Certificate generated successfully');

    // Отправляем PDF
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=certificate-${username}.pdf`);
    res.send(pdfBuffer);

  } catch (error) {
    console.error('Certificate generation error:', error);
    res.status(500).json({ 
      error: 'Failed to generate certificate',
      details: error.message 
    });
  }
});

// ============ СКАЧАТЬ СЕРТИФИКАТ ============
app.get('/api/certificate/download', isAuthenticated, async (req, res) => {
  try {
    const cert = await Certificate.findOne({ user_id: req.session.userId });

    if (!cert) {
      return res.status(404).json({ error: 'Сертификат не найден' });
    }

    // Получаем данные пользователя для имени файла
    const user = await User.findById(req.session.userId).select('full_name username');

    const userName = user.full_name || user.username;
    const fileName = `Сертификат_${userName.replace(/\s+/g, '_')}.pdf`;

    // Абсолютный путь (на всякий случай поддержим и старые относительные пути)
    const filePath = path.isAbsolute(cert.pdf_path)
      ? cert.pdf_path
      : path.join(__dirname, cert.pdf_path);

    // Заголовки для скачивания
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);
    res.setHeader('Cache-Control', 'no-cache');

    res.sendFile(filePath);
  } catch (error) {
    console.error('Ошибка скачивания сертификата:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Запуск сервера
app.listen(PORT, () => {
  console.log(`🚀 Сервер запущен на http://localhost:${PORT}`);
});

module.exports = app;