# QA Job Finder

Сайт для автоматичного пошуку QA вакансій з реальними даними з популярних джерел.

## Як запустити

### 1. Встановити залежності
```bash
npm install
```

### 2. Запустити backend сервер
```bash
npm start
```
Сервер запуститься на порту 3001

### 3. Запустити frontend
```bash
python3 -m http.server 8000
```
Сайт буде доступний на http://localhost:8000

## API Endpoints

- `GET http://localhost:3001/api/jobs` - отримати всі вакансії
- `GET http://localhost:3001/api/stats` - статистика вакансій
- `GET http://localhost:3001/api/refresh` - оновити дані
- `GET http://localhost:3001/api/sources` - список джерел

## Джерела вакансій

✅ **Dou.ua** - працює стабільно (20+ вакансій)
⚠️ **Djinni.co** - може блокуватися
⚠️ **Work.ua** - може блокуватися

## Функціонал

- 🔍 Пошук вакансій без резюме
- 📄 Завантаження резюме для автоматичного підбору
- 🎯 Алгоритм матчингу резюме з вакансіями
- 🔄 Автоматичне оновлення кожні 30 хвилин
- 📱 Адаптивний дизайн
- 🎨 Сучасний UI з TailwindCSS

## Фільтри

- За типом: Manual QA, Automation QA
- За рівнем: Junior, Middle, Senior
- За джерелом: Dou.ua, Djinni.co, Work.ua

## Технології

- **Backend**: Node.js, Express, Axios, Cheerio
- **Frontend**: HTML5, CSS3, JavaScript, TailwindCSS
- **Парсинг**: Web scraping з реальних сайтів

## Примітки

- Сайт використовує реальні дані з Dou.ua
- Інші сайти можуть блокувати парсинг
- Дані кешуються для швидкості
- Автоматичне оновлення кожні 30 хвилин
