# ⚡ НАЧНИ ЗДЕСЬ

## Что нужно сделать (3 шага):

### 1️⃣ Установи Node.js
https://nodejs.org/ (версия LTS)

### 2️⃣ Настрой .env файл
Открой `.env` и замени `<db_password>` на свой пароль от MongoDB Atlas:

```env
MONGODB_URI=mongodb+srv://zere127:МОЙ_ПАРОЛЬ@cluster0.pouu2nb.mongodb.net/lung-rehab?retryWrites=true&w=majority&appName=Cluster0
```

### 3️⃣ Запусти проект
```bash
npm install
npm start
```

Открой: **http://localhost:3000** 🎉

---

## ✅ Проверь что исправлено:

- [ ] PDF скачивается (не показывает окно печати)
- [ ] Нет дублирования в навигации
- [ ] Ответы в тесте перемешиваются (F12 → Console)

---

## 🐛 Проблемы?

**"Authentication failed"** → Проверь пароль в `.env`

**"IP not whitelisted"** → Atlas → Network Access → добавь `0.0.0.0/0`

**Ещё вопросы?** → Читай **README.md**

---

**Готово!** 🚀
