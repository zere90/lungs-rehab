# 🚀 УСТАНОВКА И ЗАПУСК - Lung Rehabilitation (MongoDB версия)

## ✅ ЧТО ИСПРАВЛЕНО:

1. ✅ **Переход на MongoDB Atlas** - облачная база данных
2. ✅ **PDF скачивается напрямую** - больше нет окна печати!
3. ✅ **Исправлено дублирование** в навигации (zere127 | Выход)
4. ✅ **Рандомизация ответов** работает с логами в консоли
5. ✅ **Готово к деплою** на Render/Railway/Heroku

---

## ⚡ БЫСТРЫЙ СТАРТ (5 шагов):

### Шаг 1: Установи Node.js

Скачай и установи с https://nodejs.org/ (версия LTS)

### Шаг 2: Настрой MongoDB Atlas

У тебя уже есть connection string:
```
mongodb+srv://zere127:<db_password>@cluster0.pouu2nb.mongodb.net/...
```

**ВАЖНО:** В файле `.env` замени `<db_password>` на свой настоящий пароль от MongoDB Atlas!

### Шаг 3: Установи зависимости

Открой терминал в папке проекта:
```bash
npm install
```

### Шаг 4: Настрой .env файл

Открой файл `.env` и **ОБЯЗАТЕЛЬНО** замени `<db_password>` на свой пароль:

```env
MONGODB_URI=mongodb+srv://zere127:ТВОЙ_ПАРОЛЬ_СЮДА@cluster0.pouu2nb.mongodb.net/lung-rehab?retryWrites=true&w=majority&appName=Cluster0
```

### Шаг 5: Запусти сервер

```bash
npm start
```

Откроется на **http://localhost:3000** 🎉

---

## 📝 ПОЛНАЯ ИНСТРУКЦИЯ:

### 1. Подготовка MongoDB Atlas

Если ещё не создавал кластер:

1. Зайди на https://cloud.mongodb.com
2. Войди в аккаунт
3. Убедись что кластер создан и работает (Status: Active)

**Создание пользователя БД:**
1. В Atlas: Database Access → Add New Database User
2. Username: `zere127`
3. Password: придумай и **СОХРАНИ**
4. Database User Privileges: `Read and write to any database`
5. Add User

**Настройка IP доступа:**
1. Network Access → Add IP Address
2. Вариант А: `0.0.0.0/0` (доступ отовсюда - для разработки)
3. Вариант Б: Добавь свой IP
4. Confirm

### 2. Установка проекта

```bash
# Распакуй проект (если ещё не сделал)
cd lung-rehabilitation-mongodb

# Установи зависимости
npm install
```

**Если ошибки с Puppeteer:**
```bash
npm install puppeteer --ignore-scripts=false
```

### 3. Настройка .env

Открой `.env` в текстовом редакторе и измени:

**БЫЛО:**
```env
MONGODB_URI=mongodb+srv://zere127:<db_password>@cluster0...
```

**СТАЛО:**
```env
MONGODB_URI=mongodb+srv://zere127:МОЙ_НАСТОЯЩИЙ_ПАРОЛЬ@cluster0.pouu2nb.mongodb.net/lung-rehab?retryWrites=true&w=majority&appName=Cluster0
```

**ВАЖНО:** Если в пароле есть спецсимволы (типа @, #, %), нужно их закодировать:
- @ → %40
- # → %23
- % → %25

Или просто создай пароль без спецсимволов.

### 4. Запуск сервера

```bash
npm start
```

Должно появиться:
```
✅ MongoDB подключена успешно
🚀 Сервер запущен на http://localhost:3000
```

Если видишь эти сообщения - **УСПЕХ!** 🎉

---

## 🔍 ПРОВЕРКА РАБОТЫ:

### Тест 1: Регистрация
1. Открой http://localhost:3000
2. Нажми "Вход / Регистрация"
3. Зарегистрируй пользователя
4. **Проверь:** Должен войти в систему

### Тест 2: Нет дублирования
1. После входа посмотри на навигацию
2. **Проверь:** Имя пользователя и "Выход" показываются **ОДИН РАЗ**

### Тест 3: Рандомизация теста
1. Перейди в "Обучение" → "Пройти тест"
2. Нажми F12 → Console
3. **Проверь:** Видны сообщения `🎲 Генерация теста с рандомизацией...`
4. Обнови страницу несколько раз
5. **Проверь:** Порядок ответов меняется

### Тест 4: PDF скачивание
1. Пройди тест (минимум 5 из 7)
2. Нажми "Скачать PDF"
3. **Проверь:** Файл скачивается напрямую (НЕ показывает окно печати)

---

## 🐛 РЕШЕНИЕ ПРОБЛЕМ:

### Ошибка: "MongoServerError: Authentication failed"

**Причина:** Неправильный пароль в `.env`

**Решение:**
1. Проверь пароль в `.env` - нет лишних пробелов?
2. Закодировал ли спецсимволы?
3. Попробуй создать нового пользователя в Atlas

### Ошибка: "ECONNREFUSED 127.0.0.1:27017"

**Причина:** Пытается подключиться к локальной MongoDB вместо Atlas

**Решение:**
1. Проверь что в `.env` указан правильный `MONGODB_URI`
2. Должен начинаться с `mongodb+srv://`
3. НЕ `mongodb://localhost:27017`

### Ошибка: "IP not whitelisted"

**Причина:** Твой IP не добавлен в Network Access в Atlas

**Решение:**
1. Atlas → Network Access
2. Add IP Address → `0.0.0.0/0`
3. Или добавь свой конкретный IP

### Ошибка: "Cannot find module"

**Решение:**
```bash
rm -rf node_modules package-lock.json
npm install
```

### Порт 3000 занят

**Решение:** Измени PORT в `.env`:
```env
PORT=3001
```

---

## 📊 СТРУКТУРА ПРОЕКТА:

```
lung-rehabilitation-mongodb/
├── server.js              ← Сервер на MongoDB
├── models.js              ← Mongoose схемы
├── package.json           ← Зависимости
├── .env                   ← Секреты (НЕ коммитить!)
├── .env.example           ← Пример для других
├── .gitignore             ← Что игнорировать в Git
├── certificates/          ← Сгенерированные PDF
└── public/                ← Frontend файлы
    ├── index.html
    ├── auth.html
    ├── test.html         ← С рандомизацией
    ├── auth-check.js     ← Без дублирования
    └── ...
```

---

## 🌐 ДЕПЛОЙ НА RENDER.COM (БЕСПЛАТНО):

### 1. Создай репозиторий на GitHub

```bash
git init
git add .
git commit -m "Initial commit - MongoDB version"
git branch -M main
git remote add origin https://github.com/твой-username/lung-rehab.git
git push -u origin main
```

### 2. Зарегистрируйся на Render

https://render.com

### 3. Создай Web Service

1. New → Web Service
2. Подключи GitHub репозиторий
3. Name: `lung-rehabilitation`
4. Branch: `main`
5. Build Command: `npm install`
6. Start Command: `npm start`

### 4. Добавь Environment Variables

В Render → Environment:
```
MONGODB_URI=mongodb+srv://zere127:ТВОЙ_ПАРОЛЬ@cluster0.pouu2nb.mongodb.net/lung-rehab?retryWrites=true&w=majority&appName=Cluster0
SESSION_SECRET=смени-этот-секрет-на-любой-другой
NODE_ENV=production
```

### 5. Deploy!

Нажми "Create Web Service" и подожди 2-3 минуты.

Твой сайт будет доступен по адресу:
```
https://lung-rehabilitation.onrender.com
```

---

## 📱 ДОСТУП С ТЕЛЕФОНА (локально):

1. Узнай IP компьютера:
   - Windows: `ipconfig`
   - Mac/Linux: `ifconfig`

2. На телефоне открой:
   ```
   http://192.168.X.X:3000
   ```
   (Замени на свой IP)

---

## 💡 ПОЛЕЗНЫЕ КОМАНДЫ:

### Режим разработки (авто-перезагрузка):
```bash
npm install -g nodemon
npm run dev
```

### Просмотр БД через Compass:
1. Скачай MongoDB Compass
2. Подключись с тем же connection string
3. Графический интерфейс для данных

### Просмотр БД через Atlas:
1. Atlas → Browse Collections
2. Видишь все таблицы: users, lessonprogresses, etc.

---

## ✨ ЧТО НОВОГО:

### Backend:
- ✅ MongoDB вместо SQLite
- ✅ Mongoose ORM
- ✅ Сессии в MongoDB (connect-mongo)
- ✅ Асинхронные запросы
- ✅ Переменные окружения

### Frontend:
- ✅ Исправлен `auth-check.js` - нет дублирования
- ✅ Исправлен `test.html` - рандомизация с логами
- ✅ PDF скачивается правильно

### DevOps:
- ✅ `.env` для секретов
- ✅ `.gitignore` настроен
- ✅ Готово к деплою
- ✅ MongoDB Atlas интеграция

---

## 📞 ПОДДЕРЖКА:

**Email:** info@rehab-lung.kz  
**Телефон:** +7 (700) 000 00 00

---

## ⚠️ ВАЖНО:

1. **НЕ коммить .env в Git!** (уже в .gitignore)
2. **Меняй SESSION_SECRET** в продакшне
3. **Бэкапы** делает Atlas автоматически
4. **HTTPS** обязателен в продакшне (Render даёт бесплатно)

---

**Готово! Проект полностью переведён на MongoDB и все баги исправлены!** 🚀🎉

Если что-то не работает - пиши, помогу! 💪
