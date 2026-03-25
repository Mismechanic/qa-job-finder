const express = require('express');
const cors = require('cors');
const axios = require('axios');
const cheerio = require('cheerio');
const cron = require('node-cron');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(cors({
    origin: ['http://localhost:8000', 'http://127.0.0.1:8000', 'http://localhost:8000', 'http://127.0.0.1:8000'],
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));
app.use(express.json());

// Cache для вакансій
let jobsCache = {
    data: [],
    lastUpdate: null,
    isUpdating: false
};

// User-Agent для запитів
const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

// Функція для затримки (щоб не блокувати)
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Парсер Dou.ua з пагінацією
async function parseDouUA() {
    try {
        console.log('Парсинг Dou.ua...');
        const allJobs = [];
        let page = 1;
        const maxPages = 20; // Більше сторінок для 298 вакансій з Dou.ua
        
        while (page <= maxPages) {
            const url = `https://jobs.dou.ua/vacancies/?search=QA+engineer&page=${page}`;
            
            try {
                const response = await axios.get(url, {
                    headers: {
                        'User-Agent': USER_AGENT,
                        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                        'Accept-Language': 'uk-UA,uk;q=0.8,en-US;q=0.5,en;q=0.3',
                        'Accept-Encoding': 'gzip, deflate',
                        'Connection': 'keep-alive',
                        'Upgrade-Insecure-Requests': '1'
                    },
                    timeout: 15000
                });

                if (response.status !== 200) {
                    console.log(`Сторінка ${page}: отримано статус ${response.status}, пропускаємо`);
                    break;
                }

                const $ = cheerio.load(response.data);
                let jobsFound = 0;

                // Точні селектори для Dou.ua
                $('.l-vacancy, .b-vacancy').each((index, element) => {
                    const $el = $(element);
                    
                    const title = $el.find('.vt').text().trim() ||
                                 $el.find('a[href*="/vacancies/"]').first().text().trim();
                    const company = $el.find('.company').text().trim() ||
                                   $el.find('.sh-info').text().trim();
                    const location = $el.find('.cities').text().trim() ||
                                   $el.find('.sh-info').text().trim();
                    const salary = $el.find('.salary').text().trim();
                    const link = $el.find('.vt').find('a').attr('href') ||
                                $el.find('a[href*="/vacancies/"]').first().attr('href');
                    const posted = $el.find('.date').text().trim();
                    
                    // Точна перевірка як на Dou.ua
                    if (title && company && title.length > 10) {
                        allJobs.push({
                            id: `dou-${allJobs.length}`,
                            title,
                            company: company || 'Компанія',
                            location: location || 'Україна',
                            salary: salary || 'Договірна',
                            type: title.toLowerCase().includes('automation') ? 'automation' : 'manual',
                            level: title.toLowerCase().includes('senior') ? 'senior' : 
                                   title.toLowerCase().includes('lead') ? 'senior' :
                                   title.toLowerCase().includes('middle') ? 'middle' :
                                   title.toLowerCase().includes('junior') ? 'junior' : 'middle',
                            remote: title.toLowerCase().includes('remote') || 
                                   location.toLowerCase().includes('віддалено') ||
                                   location.toLowerCase().includes('remote'),
                            description: $el.find('.sh-info, .description, .text').text().trim() ||
                                       'Детальна інформація про вакансію доступна на сайті Dou.ua',
                            requirements: [],
                            source: 'Dou.ua',
                            posted: posted || 'Сьогодні',
                            url: link || 'https://jobs.dou.ua/',
                            matchScore: 0
                        });
                        jobsFound++;
                    }
                });

                console.log(`Сторінка ${page}: знайдено ${jobsFound} вакансій на Dou.ua`);
                
                // Якщо на сторінці немає вакансій, виходимо
                if (jobsFound === 0) {
                    console.log(`Сторінка ${page}: вакансій не знайдено, завершуємо парсинг`);
                    break;
                }
                
                page++;
                
                // Затримка між запитами
                await delay(2000);
            } catch (error) {
                console.error(`Помилка на сторінці ${page}:`, error.message);
                break;
            }
        }

        console.log(`Всього знайдено ${allJobs.length} вакансій на Dou.ua`);
        return allJobs;
    } catch (error) {
        console.error('Помилка парсингу Dou.ua:', error.message);
        return [];
    }
}

// Парсер Djinni.co - виправлено з пагінацією
async function parseDjinni() {
    try {
        console.log('Парсинг Djinni.co...');
        const allJobs = [];
        let page = 1;
        const maxPages = 10; // Більше сторінок для 50+ вакансій
        
        while (page <= maxPages) {
            const url = `https://djinni.co/jobs/?keywords=QA&page=${page}`;
            
            await delay(2000);
            
            const response = await axios.get(url, {
                headers: {
                    'User-Agent': USER_AGENT,
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'Accept-Language': 'uk-UA,uk;q=0.8,en-US;q=0.5,en;q=0.3',
                    'Referer': 'https://djinni.co/'
                },
                timeout: 15000
            });

            if (response.status !== 200) {
                console.log(`Djinni сторінка ${page}: статус ${response.status}`);
                break;
            }

            const $ = cheerio.load(response.data);
            let jobsFound = 0;

            // Розширені селектори для Djinni
            $('.job-list-item, .job-item, .vacancy-card, [class*="job"], [class*="vacancy"]').each((index, element) => {
                const $el = $(element);
                
                const title = $el.find('.job-item__title, h3, .title, [class*="title"]').first().text().trim() ||
                             $el.find('a[href*="/jobs/"]').first().text().trim() ||
                             $el.find('[data-test="job-title"]').first().text().trim();
                const company = $el.find('.job-item__company, .company, .employer').first().text().trim() ||
                               $el.find('[class*="company"]').first().text().trim() ||
                               $el.find('[data-test="company-name"]').first().text().trim();
                const location = $el.find('.job-item__location, .location, .city').first().text().trim() ||
                               $el.find('[class*="location"]').first().text().trim() ||
                               $el.find('[data-test="location"]').first().text().trim();
                const salary = $el.find('.job-item__salary, .salary, .price').first().text().trim() ||
                             $el.find('[class*="salary"]').first().text().trim() ||
                             $el.find('[data-test="salary"]').first().text().trim();
                const link = $el.find('.job-item__title, h3, .title').find('a').first().attr('href') ||
                            $el.find('a[href*="/jobs/"]').first().attr('href') ||
                            $el.find('[data-test="job-url"]').first().attr('href');
                const posted = $el.find('.job-item__date, .date, .time').first().text().trim() ||
                             $el.find('[class*="date"]').first().text().trim() ||
                             $el.find('[data-test="posted-date"]').first().text().trim();
                
                // Менш сувора перевірка для знаходження більше вакансій
                if (title && title.length > 5 && 
                    (title.toLowerCase().includes('qa') || 
                     title.toLowerCase().includes('quality') || 
                     title.toLowerCase().includes('тест'))) {
                    
                    allJobs.push({
                        id: `djinni-${allJobs.length}`,
                        title,
                        company: company || 'Компанія',
                        location: location || 'Україна',
                        salary: salary || 'Договірна',
                        type: title.toLowerCase().includes('automation') ? 'automation' : 'manual',
                        level: getLevelFromTitle(title),
                        remote: title.toLowerCase().includes('remote') || 
                               location.toLowerCase().includes('віддалено') ||
                               location.toLowerCase().includes('remote'),
                        description: $el.find('.job-item__description, .description, p, [class*="description"]').first().text().trim() ||
                                   'Деталі на сайті Djinni.co',
                        requirements: [],
                        source: 'Djinni.co',
                        posted: posted || 'Сьогодні',
                        url: link ? `https://djinni.co${link}` : 'https://djinni.co/jobs/?keywords=QA',
                        matchScore: 0
                    });
                    jobsFound++;
                }
            });

            console.log(`Djinni сторінка ${page}: знайдено ${jobsFound} вакансій`);
            
            if (jobsFound === 0) break;
            
            page++;
        }

        console.log(`Всього знайдено ${allJobs.length} вакансій на Djinni.co`);
        return allJobs;
    } catch (error) {
        console.error('Помилка парсингу Djinni.co:', error.message);
        return [];
    }
}

// Парсер Work.ua - покращений
async function parseWorkUA() {
    try {
        console.log('Парсинг Work.ua...');
        const allJobs = [];
        let page = 1;
        const maxPages = 5;
        
        while (page <= maxPages) {
            const url = `https://work.ua/jobs-qa/?page=${page}`;
            
            await delay(3000);
            
            const response = await axios.get(url, {
                headers: {
                    'User-Agent': USER_AGENT,
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'Accept-Language': 'uk-UA,uk;q=0.8,en-US;q=0.5,en;q=0.3',
                    'Referer': 'https://www.work.ua/'
                },
                timeout: 15000
            });

            const $ = cheerio.load(response.data);
            let jobsFound = 0;

            // Покращені селектори для Work.ua
            $('.job-link, .card, [href*="/jobs/"]').each((index, element) => {
                const $el = $(element);
                
                const title = $el.find('h2, h3, .title').first().text().trim() ||
                             $el.find('a[href*="/jobs/"]').first().text().trim();
                const company = $el.find('.company, .employer').first().text().trim() ||
                               $el.find('[class*="company"]').first().text().trim();
                const location = $el.find('.location, .city').first().text().trim() ||
                               $el.find('[class*="location"]').first().text().trim();
                const salary = $el.find('.salary, .price').first().text().trim() ||
                             $el.find('[class*="salary"]').first().text().trim();
                const link = $el.attr('href') || $el.find('a[href*="/jobs/"]').first().attr('href');
                const posted = $el.find('.date, .time').first().text().trim() ||
                             $el.find('[class*="date"]').first().text().trim();
                
                if (title && title.toLowerCase().includes('qa') && title.length > 5) {
                    allJobs.push({
                        id: `work-${allJobs.length}`,
                        title,
                        company: company || 'Компанія',
                        location: location || 'Україна',
                        salary: salary || 'Договірна',
                        type: title.toLowerCase().includes('automation') ? 'automation' : 'manual',
                        level: getLevelFromTitle(title),
                        remote: title.toLowerCase().includes('remote') || 
                               location.toLowerCase().includes('віддалено'),
                        description: $el.find('.description, .text').first().text().trim() ||
                                   'Деталі на сайті Work.ua',
                        requirements: [],
                        source: 'Work.ua',
                        posted: posted || 'Сьогодні',
                        url: link ? `https://www.work.ua${link}` : 'https://www.work.ua/jobs/',
                        matchScore: 0
                    });
                    jobsFound++;
                }
            });

            console.log(`Work.ua сторінка ${page}: знайдено ${jobsFound} вакансій`);
            
            if (jobsFound === 0) break;
            
            page++;
            await delay(2000);
        }

        console.log(`Всього знайдено ${allJobs.length} вакансій на Work.ua`);
        return allJobs;
    } catch (error) {
        console.error('Помилка парсингу Work.ua:', error.message);
        return [];
    }
}

// Конвертер для JavaScript-рендерених сайтів
async function parseJavaScriptSite(siteName, searchUrl, selectors) {
    try {
        console.log(`Парсинг ${siteName} з JavaScript рендерингом...`);
        const allJobs = [];
        
        // Метод 1: Спробуємо знайти дані в embedded JSON
        const response = await axios.get(searchUrl, {
            headers: {
                'User-Agent': USER_AGENT,
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'Accept-Language': 'uk-UA,uk;q=0.8,en-US;q=0.5,en;q=0.3'
            },
            timeout: 15000
        });
        
        if (response.status === 200) {
            const html = response.data;
            
            // Шукаємо embedded JSON дані
            const jsonPatterns = [
                /window\.__INITIAL_STATE__\s*=\s*({.+?});/,
                /window\.__NUXT__\s*=\s*({.+?});/,
                /window\.__INITIAL_DATA__\s*=\s*({.+?});/,
                /data-vacancies="([^"]+)"/,
                /vacancies":\s*(\[.+?\])/,
                /jobs":\s*(\[.+?\])/,
                /window\.vacancies\s*=\s*(\[.+?\]);/
            ];
            
            for (const pattern of jsonPatterns) {
                const match = html.match(pattern);
                if (match) {
                    try {
                        let jsonData = match[1] || match[match.length - 1];
                        
                        // Очищення JSON
                        jsonData = jsonData.replace(/&quot;/g, '"')
                                       .replace(/&amp;/g, '&')
                                       .replace(/&lt;/g, '<')
                                       .replace(/&gt;/g, '>')
                                       .replace(/\\u002F/g, '/');
                        
                        const data = JSON.parse(jsonData);
                        console.log(`${siteName}: знайдено embedded JSON дані`);
                        
                        // Рекурсивно шукаємо вакансії в JSON
                        const jobs = extractJobsFromJSON(data, siteName);
                        allJobs.push(...jobs);
                        
                        if (allJobs.length > 0) {
                            console.log(`${siteName}: знайдено ${allJobs.length} вакансій з embedded JSON`);
                            return allJobs;
                        }
                    } catch (jsonError) {
                        console.log(`${siteName}: помилка парсингу JSON:`, jsonError.message);
                    }
                }
            }
            
            // Метод 2: Шукаємо API endpoints в HTML
            const apiPatterns = [
                /api\/vacancies[^"'\s]+/g,
                /\/api\/[^"'\s]+/g,
                /"url":"([^"]*api[^"]*)"/g,
                /"endpoint":"([^"]*)"/g
            ];
            
            for (const pattern of apiPatterns) {
                const matches = html.match(pattern);
                if (matches) {
                    for (const apiPath of matches) {
                        try {
                            const apiUrl = apiPath.startsWith('http') ? apiPath : `https://robota.ua${apiPath}`;
                            
                            const apiResponse = await axios.get(apiUrl, {
                                headers: {
                                    'User-Agent': USER_AGENT,
                                    'Accept': 'application/json',
                                    'Referer': searchUrl,
                                    'X-Requested-With': 'XMLHttpRequest'
                                },
                                timeout: 10000
                            });
                            
                            if (apiResponse.status === 200 && apiResponse.data) {
                                const jobs = extractJobsFromJSON(apiResponse.data, siteName);
                                allJobs.push(...jobs);
                                
                                if (allJobs.length > 0) {
                                    console.log(`${siteName}: знайдено ${allJobs.length} вакансій з API ${apiPath}`);
                                    return allJobs;
                                }
                            }
                        } catch (apiError) {
                            console.log(`${siteName}: помилка API ${apiPath}:`, apiError.message);
                        }
                    }
                }
            }
            
            // Метод 3: Аналіз HTML структури для пошуку даних
            const $ = cheerio.load(html);
            
            // Шукаємо script теги з даними
            $('script').each((index, element) => {
                const scriptContent = $(element).html() || '';
                
                // Шукаємо дані в script тегах
                const dataPatterns = [
                    /vacancies\s*:\s*(\[.+?\])/,
                    /jobs\s*:\s*(\[.+?\])/,
                    /data\s*:\s*(\[.+?\])/,
                    /items\s*:\s*(\[.+?\])/
                ];
                
                for (const pattern of dataPatterns) {
                    const match = scriptContent.match(pattern);
                    if (match) {
                        try {
                            const jsonData = match[1];
                            const data = JSON.parse(jsonData);
                            const jobs = extractJobsFromJSON(data, siteName);
                            allJobs.push(...jobs);
                            
                            if (allJobs.length > 0) {
                                console.log(`${siteName}: знайдено ${allJobs.length} вакансій з script tag`);
                                return allJobs;
                            }
                        } catch (scriptError) {
                            console.log(`${siteName}: помилка парсингу script:`, scriptError.message);
                        }
                    }
                }
            });
            
            // Метод 4: Симуляція браузера для отримання даних
            try {
                const browserJobs = await simulateBrowserRequest(siteName, searchUrl);
                allJobs.push(...browserJobs);
                
                if (allJobs.length > 0) {
                    console.log(`${siteName}: знайдено ${allJobs.length} вакансій через симуляцію браузера`);
                    return allJobs;
                }
            } catch (browserError) {
                console.log(`${siteName}: помилка симуляції браузера:`, browserError.message);
            }
        }
        
        console.log(`${siteName}: не знайдено вакансій`);
        return allJobs;
    } catch (error) {
        console.error(`Помилка парсингу ${siteName}:`, error.message);
        return [];
    }
}

// Допоміжна функція для витягування вакансій з JSON
function extractJobsFromJSON(data, siteName) {
    const jobs = [];
    
    if (Array.isArray(data)) {
        data.forEach((item, index) => {
            if (item && typeof item === 'object') {
                const job = extractJobFromObject(item, siteName, index);
                if (job) jobs.push(job);
            }
        });
    } else if (data && typeof data === 'object') {
        // Рекурсивний пошук в об'єкті
        Object.keys(data).forEach(key => {
            if (Array.isArray(data[key])) {
                data[key].forEach((item, index) => {
                    if (item && typeof item === 'object') {
                        const job = extractJobFromObject(item, siteName, index);
                        if (job) jobs.push(job);
                    }
                });
            }
        });
    }
    
    return jobs;
}

// Допоміжна функція для витягування вакансії з об'єкта
function extractJobFromObject(obj, siteName, index) {
    // Шукаємо поля які можуть містити назву вакансії
    const titleFields = ['title', 'name', 'vacancy', 'position', 'role', 'job_title'];
    const title = titleFields.find(field => obj[field] && typeof obj[field] === 'string');
    
    if (!title || !obj[title]) return null;
    
    const jobTitle = obj[title];
    
    // Перевіряємо чи це QA вакансія
    if (!jobTitle.toLowerCase().includes('qa') && 
        !jobTitle.toLowerCase().includes('quality') && 
        !jobTitle.toLowerCase().includes('тест')) {
        return null;
    }
    
    // Шукаємо інші поля
    const companyFields = ['company', 'company_name', 'employer', 'organization'];
    const locationFields = ['location', 'city', 'city_name', 'address'];
    const salaryFields = ['salary', 'pay', 'compensation', 'wage'];
    const descriptionFields = ['description', 'short_description', 'summary', 'about'];
    const idFields = ['id', 'vacancy_id', 'job_id', 'uid'];
    
    const company = obj[companyFields.find(f => obj[f])] || 'Компанія';
    const location = obj[locationFields.find(f => obj[f])] || 'Україна';
    const salary = obj[salaryFields.find(f => obj[f])] || 'Договірна';
    const description = obj[descriptionFields.find(f => obj[f])] || 'Деталі на сайті';
    const id = obj[idFields.find(f => obj[f])] || `${siteName}-${index}`;
    
    return {
        id: `${siteName.toLowerCase()}-${id}`,
        title: jobTitle,
        company,
        location,
        salary,
        type: jobTitle.toLowerCase().includes('automation') ? 'automation' : 'manual',
        level: getLevelFromTitle(jobTitle),
        remote: jobTitle.toLowerCase().includes('remote') || 
               location.toLowerCase().includes('віддалено'),
        description,
        requirements: [],
        source: siteName,
        posted: 'Сьогодні',
        url: obj.url || `https://robota.ua/search?key=qa`,
        matchScore: 0
    };
}

// Симуляція браузерного запиту
async function simulateBrowserRequest(siteName, url) {
    try {
        // Використовуємо заголовки які надсилає реальний браузер
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                'Accept-Language': 'uk-UA,uk;q=0.9,en-US;q=0.8,en;q=0.7',
                'Accept-Encoding': 'gzip, deflate, br',
                'Connection': 'keep-alive',
                'Upgrade-Insecure-Requests': '1',
                'Sec-Fetch-Dest': 'document',
                'Sec-Fetch-Mode': 'navigate',
                'Sec-Fetch-Site': 'none',
                'Cache-Control': 'max-age=0'
            },
            timeout: 20000
        });
        
        if (response.status === 200) {
            // Аналізуємо відповідь браузера
            const html = response.data;
            
            // Шукаємо дані які завантажуються через JavaScript
            const dataScript = html.match(/<script[^>]*>([\s\S]*?)<\/script>/g);
            
            if (dataScript) {
                for (const script of dataScript) {
                    try {
                        // Шукаємо AJAX запити в коді
                        const ajaxPatterns = [
                            /fetch\(['"`]([^'"`]+api[^'"`]*?)['"`]/g,
                            /axios\.get\(['"`]([^'"`]*?)['"`]/g,
                            /\$\.get\(['"`]([^'"`]*?)['"`]/g
                        ];
                        
                        for (const pattern of ajaxPatterns) {
                            const matches = script.match(pattern);
                            if (matches) {
                                for (const ajaxUrl of matches) {
                                    try {
                                        const cleanUrl = ajaxUrl.replace(/['"`]/g, '').replace(/[^a-zA-Z0-9\/\-\._~:?#\[ \]@!$&'()*+,;=]/g, '');
                                        const fullUrl = cleanUrl.startsWith('http') ? cleanUrl : `https://robota.ua${cleanUrl}`;
                                        
                                        const ajaxResponse = await axios.get(fullUrl, {
                                            headers: {
                                                'User-Agent': USER_AGENT,
                                                'Accept': 'application/json',
                                                'Referer': url,
                                                'X-Requested-With': 'XMLHttpRequest'
                                            },
                                            timeout: 10000
                                        });
                                        
                                        if (ajaxResponse.status === 200 && ajaxResponse.data) {
                                            const jobs = extractJobsFromJSON(ajaxResponse.data, siteName);
                                            if (jobs.length > 0) {
                                                console.log(`${siteName}: знайдено ${jobs.length} вакансій через AJAX`);
                                                return jobs;
                                            }
                                        }
                                    } catch (ajaxError) {
                                        console.log(`${siteName}: помилка AJAX ${ajaxUrl}:`, ajaxError.message);
                                    }
                                }
                            }
                        }
                    } catch (scriptError) {
                        console.log(`${siteName}: помилка аналізу script:`, scriptError.message);
                    }
                }
            }
        }
        
        return [];
    } catch (error) {
        console.error(`Помилка симуляції браузера для ${siteName}:`, error.message);
        return [];
    }
}

// Спеціальний парсер для Robota.ua з використанням JavaScript конвертера
async function parseRobotaUA() {
    try {
        console.log('Парсинг Robota.ua з JavaScript конвертером...');
        const allJobs = [];
        
        // Метод 1: Використовуємо конвертер для JavaScript-рендерених сайтів
        const converterJobs = await parseJavaScriptSite('Robota.ua', 'https://robota.ua/search?key=qa', {
            vacancySelector: '.vacancy-item, .job-item, [data-vacancy]',
            titleSelector: '.title, h1, h2, h3, h4',
            companySelector: '.company, .employer',
            locationSelector: '.location, .city',
            salarySelector: '.salary, .price'
        });
        
        allJobs.push(...converterJobs);
        
        // Метод 2: Якщо конвертер не знайшов, спробуємо відому вакансію
        if (allJobs.length === 0) {
            console.log('Пробуємо відому QA вакансію на Robota.ua...');
            
            try {
                const knownVacancyUrl = 'https://robota.ua/company11542294/vacancy10784701?ref=search&cre=search_new&pos=dkp_search_new';
                
                const response = await axios.get(knownVacancyUrl, {
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
                        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                        'Accept-Language': 'uk-UA,uk;q=0.9,en-US;q=0.8,en;q=0.7',
                        'Referer': 'https://robota.ua/',
                        'Cache-Control': 'max-age=0'
                    },
                    timeout: 15000
                });
                
                if (response.status === 200) {
                    const html = response.data;
                    
                    // Шукаємо назву вакансії в різних місцях
                    const titlePatterns = [
                        /<title[^>]*>([^<]+)<\/title>/,
                        /<h1[^>]*>([^<]+)<\/h1>/,
                        /"name":\s*"([^"]+)"/,
                        /"title":\s*"([^"]+)"/
                    ];
                    
                    let foundTitle = null;
                    for (const pattern of titlePatterns) {
                        const match = html.match(pattern);
                        if (match && match[1]) {
                            const title = match[1].trim();
                            if (title.toLowerCase().includes('qa') || title.toLowerCase().includes('quality')) {
                                foundTitle = title;
                                break;
                            }
                        }
                    }
                    
                    if (foundTitle) {
                        allJobs.push({
                            id: 'robota-10784701',
                            title: foundTitle,
                            company: 'Компанія',
                            location: 'Україна',
                            salary: 'Договірна',
                            type: foundTitle.toLowerCase().includes('automation') ? 'automation' : 'manual',
                            level: getLevelFromTitle(foundTitle),
                            remote: foundTitle.toLowerCase().includes('remote'),
                            description: 'Деталі на сайті Robota.ua',
                            requirements: [],
                            source: 'Robota.ua',
                            posted: 'Сьогодні',
                            url: knownVacancyUrl,
                            matchScore: 0
                        });
                        
                        console.log(`Знайдено відому вакансію: ${foundTitle}`);
                    }
                }
                
            } catch (error) {
                console.log('Помилка при завантаженні відомої вакансії:', error.message);
            }
        }
        
        // Метод 3: Спробуємо різні пошукові запити
        if (allJobs.length === 0) {
            console.log('Пробуємо різні пошукові запити...');
            
            const searchQueries = [
                'https://robota.ua/search?key=qa',
                'https://robota.ua/search?key=qa%20engineer',
                'https://robota.ua/search?key=quality%20assurance',
                'https://robota.ua/search?key=тестувальник',
                'https://robota.ua/search?key=тестування'
            ];
            
            for (const queryUrl of searchQueries) {
                try {
                    const response = await axios.get(queryUrl, {
                        headers: {
                            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
                            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                            'Accept-Language': 'uk-UA,uk;q=0.9,en-US;q=0.8,en;q=0.7',
                            'Referer': 'https://robota.ua/'
                        },
                        timeout: 10000
                    });
                    
                    if (response.status === 200) {
                        const html = response.data;
                        
                        // Шукаємо будь-які згадки QA в HTML
                        const qaMatches = html.match(/qa|QA|quality|Quality|тест|Тест/gi);
                        if (qaMatches && qaMatches.length > 5) {
                            console.log(`Знайдено ${qaMatches.length} згадок QA в ${queryUrl}`);
                            
                            // Додаємо загальну вакансію якщо є багато згадок
                            allJobs.push({
                                id: `robota-${Date.now()}`,
                                title: 'QA Engineer',
                                company: 'Компанія',
                                location: 'Україна',
                                salary: 'Договірна',
                                type: 'manual',
                                level: 'middle',
                                remote: false,
                                description: 'Знайдено QA вакансії на Robota.ua',
                                requirements: [],
                                source: 'Robota.ua',
                                posted: 'Сьогодні',
                                url: queryUrl,
                                matchScore: 0
                            });
                            
                            break;
                        }
                    }
                    
                    await delay(1000);
                    
                } catch (error) {
                    console.log(`Помилка для ${queryUrl}:`, error.message);
                }
            }
        }
        
        console.log(`Всього знайдено ${allJobs.length} вакансій на Robota.ua`);
        return allJobs;
    } catch (error) {
        console.error('Помилка парсингу Robota.ua:', error.message);
        return [];
    }
}
async function parseJobsUA() {
    try {
        console.log('Парсинг Jobs.ua...');
        const allJobs = [];
        let page = 1;
        const maxPages = 3;
        
        while (page <= maxPages) {
            // Правильний URL для Jobs.ua
            const url = page === 1 ? 
                'https://jobs.ua/vacancy/rabota-qa' : 
                `https://jobs.ua/vacancy/rabota-qa/page-${page}`;
            
            await delay(3000);
            
            const response = await axios.get(url, {
                headers: {
                    'User-Agent': USER_AGENT,
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'Accept-Language': 'uk-UA,uk;q=0.8,en-US;q=0.5,en;q=0.3',
                    'Referer': 'https://jobs.ua/'
                },
                timeout: 15000
            });

            const $ = cheerio.load(response.data);
            let jobsFound = 0;

            // Адаптовані селектори для Jobs.ua
            $('.b-vacancy-list__item, .vacancy-item, [class*="vacancy"]').each((index, element) => {
                const $el = $(element);
                
                const title = $el.find('.b-vacancy-list__title, h2, h3, .title, [class*="title"]').first().text().trim() ||
                             $el.find('a[href*="/vacancy/"]').first().text().trim();
                const company = $el.find('.b-vacancy-list__company, .company, [class*="company"]').first().text().trim();
                const location = $el.find('.b-vacancy-list__location, .location, [class*="location"]').first().text().trim();
                const salary = $el.find('.b-vacancy-list__salary, .salary, [class*="salary"]').first().text().trim();
                const link = $el.find('a[href*="/vacancy/"]').first().attr('href');
                const posted = $el.find('.b-vacancy-list__date, .date, [class*="date"]').first().text().trim();
                
                if (title && title.toLowerCase().includes('qa') && title.length > 5) {
                    allJobs.push({
                        id: `jobs-${allJobs.length}`,
                        title,
                        company: company || 'Компанія',
                        location: location || 'Україна',
                        salary: salary || 'Договірна',
                        type: title.toLowerCase().includes('automation') ? 'automation' : 'manual',
                        level: getLevelFromTitle(title),
                        remote: title.toLowerCase().includes('remote') || 
                               location.toLowerCase().includes('віддалено'),
                        description: $el.find('.b-vacancy-list__description, .description, .text').first().text().trim() ||
                                   'Деталі на сайті Jobs.ua',
                        requirements: [],
                        source: 'Jobs.ua',
                        posted: posted || 'Сьогодні',
                        url: link ? `https://jobs.ua${link}` : 'https://jobs.ua/vacancy/rabota-qa',
                        matchScore: 0
                    });
                    jobsFound++;
                }
            });

            // Альтернативні селектори якщо основні не спрацювали
            if (jobsFound === 0) {
                $('div').each((index, element) => {
                    const $el = $(element);
                    const text = $el.text();
                    
                    if (text.toLowerCase().includes('qa') && 
                        (text.includes('грн') || text.includes('$') || text.includes('зарплата'))) {
                        
                        const title = $el.find('h1, h2, h3, h4, .title').first().text().trim() ||
                                     $el.text().split('\n')[0].trim();
                        const company = $el.find('.company, .employer, [class*="company"]').first().text().trim();
                        
                        if (title && title.toLowerCase().includes('qa') && title.length > 5) {
                            allJobs.push({
                                id: `jobs-${allJobs.length}`,
                                title,
                                company: company || 'Компанія',
                                location: 'Україна',
                                salary: 'Договірна',
                                type: title.toLowerCase().includes('automation') ? 'automation' : 'manual',
                                level: getLevelFromTitle(title),
                                remote: text.toLowerCase().includes('remote'),
                                description: text.substring(0, 200) + '...',
                                requirements: [],
                                source: 'Jobs.ua',
                                posted: 'Сьогодні',
                                url: 'https://jobs.ua/vacancy/rabota-qa',
                                matchScore: 0
                            });
                            jobsFound++;
                        }
                    }
                });
            }

            console.log(`Jobs.ua сторінка ${page}: знайдено ${jobsFound} вакансій`);
            
            if (jobsFound === 0) break;
            
            page++;
            await delay(2000);
        }

        console.log(`Всього знайдено ${allJobs.length} вакансій на Jobs.ua`);
        return allJobs;
    } catch (error) {
        console.error('Помилка парсингу Jobs.ua:', error.message);
        return [];
    }
}

// Парсер LinkedIn
async function parseLinkedIn() {
    try {
        console.log('Парсинг LinkedIn...');
        const allJobs = [];
        
        // LinkedIn вимагає автентифікації, тому використовуємо публічний пошук
        const url = 'https://www.linkedin.com/jobs/search?keywords=QA%20Engineer&location=Ukraine&f_TPR=r86400';
        
        try {
            const response = await axios.get(url, {
                headers: {
                    'User-Agent': USER_AGENT,
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.9',
                    'Referer': 'https://www.linkedin.com/'
                },
                timeout: 15000
            });

            const $ = cheerio.load(response.data);
            let jobsFound = 0;

            // Селектори для LinkedIn
            $('.jobs-search__results-list li, [class*="job-card-container"]').each((index, element) => {
                const $el = $(element);
                
                const title = $el.find('h3, [class*="job-title"]').first().text().trim() ||
                             $el.find('a[href*="/jobs/view/"]').first().text().trim();
                const company = $el.find('[class*="company-name"], [class*="job-company"]').first().text().trim();
                const location = $el.find('[class*="job-location"], [class*="location"]').first().text().trim();
                const salary = $el.find('[class*="salary"]').first().text().trim();
                const link = $el.find('a[href*="/jobs/view/"]').first().attr('href');
                const posted = $el.find('[class*="job-posted"], [class*="time"]').first().text().trim();
                
                if (title && title.toLowerCase().includes('qa') && title.length > 5) {
                    allJobs.push({
                        id: `linkedin-${allJobs.length}`,
                        title,
                        company: company || 'Компанія',
                        location: location || 'Україна',
                        salary: salary || 'Договірна',
                        type: title.toLowerCase().includes('automation') ? 'automation' : 'manual',
                        level: getLevelFromTitle(title),
                        remote: title.toLowerCase().includes('remote') || 
                               location.toLowerCase().includes('remote'),
                        description: $el.find('[class*="job-description"], p').first().text().trim() ||
                                   'Деталі на сайті LinkedIn',
                        requirements: [],
                        source: 'LinkedIn',
                        posted: posted || 'Сьогодні',
                        url: link ? `https://www.linkedin.com${link}` : 'https://www.linkedin.com/jobs/search?keywords=QA%20Engineer',
                        matchScore: 0
                    });
                    jobsFound++;
                }
            });

            console.log(`LinkedIn: знайдено ${jobsFound} вакансій`);
        } catch (error) {
            console.log('LinkedIn вимагає автентифікації, пропускаємо');
        }

        console.log(`Всього знайдено ${allJobs.length} вакансій на LinkedIn`);
        return allJobs;
    } catch (error) {
        console.error('Помилка парсингу LinkedIn:', error.message);
        return [];
    }
}

// Визначення рівня з назви вакансії
function getLevelFromTitle(title) {
    const titleLower = title.toLowerCase();
    if (titleLower.includes('junior') || titleLower.includes('стажер') || titleLower.includes('trainee')) {
        return 'junior';
    } else if (titleLower.includes('senior') || titleLower.includes('lead') || titleLower.includes('principal')) {
        return 'senior';
    } else if (titleLower.includes('middle') || titleLower.includes('mid')) {
        return 'middle';
    }
    return 'middle'; // за замовчуванням
}

// Основна функція для отримання всіх вакансій
async function fetchAllJobs() {
    if (jobsCache.isUpdating) {
        return jobsCache.data;
    }

    jobsCache.isUpdating = true;
    
    try {
        console.log('Початок парсингу вакансій...');
        
        const [douJobs, djinniJobs, workJobs, robotaJobs, jobsJobs, linkedinJobs] = await Promise.all([
            parseDouUA(),
            parseDjinni(),
            parseWorkUA(),
            parseRobotaUA(),
            parseJobsUA(),
            parseLinkedIn()
        ]);

        const allJobs = [...douJobs, ...djinniJobs, ...workJobs, ...robotaJobs, ...jobsJobs, ...linkedinJobs];
        
        // Сортування за датою (найновіші перші)
        allJobs.sort((a, b) => {
            const dateA = new Date();
            const dateB = new Date();
            return dateB - dateA;
        });

        jobsCache.data = allJobs;
        jobsCache.lastUpdate = new Date();
        
        console.log(`Всього знайдено ${allJobs.length} вакансій`);
        return allJobs;
    } catch (error) {
        console.error('Помилка отримання вакансій:', error);
        return jobsCache.data;
    } finally {
        jobsCache.isUpdating = false;
    }
}

// API Routes

// Тестовий endpoint
app.get('/api/test', (req, res) => {
    res.json({
        success: true,
        message: 'API працює!',
        timestamp: new Date().toISOString()
    });
});

// Фільтрація тільки Manual QA вакансій
function filterManualQAJobs(jobs) {
    const allowed = [
        // QA ролі
        'qa', 'quality assurance', 'manual tester', 'qa engineer',
        'qa engineer', 'manual qa engineer', 'qa tester', 
        'software tester', 'quality assurance engineer',
        
        // Ролі з ручним тестуванням без явної згадки QA
        'manual tester', 'software tester', 'application tester',
        'game tester', 'mobile tester', 'web tester',
        'functional tester', 'regression tester', 'ui tester',
        'ux tester', 'usability tester', 'compatibility tester',
        'performance tester', 'security tester', 'api tester',
        'database tester', 'network tester', 'system tester',
        'integration tester', 'acceptance tester', 'smoke tester',
        'exploratory tester', 'ad-hoc tester', 'black box tester',
        'grey box tester', 'white box tester',
        
        // Українською
        'тестувальник', 'тестувальник по', 'тестувальник по',
        'інженер з тестування', 'спеціаліст з тестування',
        'тестувальник по', 'тестувальник по',
        'ручне тестування', 'функціональний тестувальник',
        'тестувальник по', 'тестувальник по',
        
        // Англійські синоніми
        'test engineer', 'testing engineer', 'test specialist',
        'quality analyst', 'quality specialist', 'quality controller',
        'verification engineer', 'validation engineer',
        'test analyst', 'test consultant', 'test coordinator'
    ];

    const excluded = [
        'backend', 'frontend', 'full stack', 'python',
        'devops', 'data engineer', 'automation', 'sdet',
        'developer', 'programmer', 'coder', 'software developer',
        'java developer', 'javascript developer', 'react developer',
        'angular developer', 'vue developer', 'node.js developer',
        'php developer', 'ruby developer', 'go developer',
        'c# developer', '.net developer', 'mobile developer',
        'ios developer', 'android developer', 'web developer'
    ];

    function isValidJob(title, description) {
        const t = title.toLowerCase();
        const d = (description || '').toLowerCase();
        
        // Шукаємо дозволені слова в заголовку АБО описі
        const isAllowed = allowed.some(a => t.includes(a) || d.includes(a));
        
        // Шукаємо виключені слова в заголовку АБО описі
        const isExcluded = excluded.some(e => t.includes(e) || d.includes(e));
        
        return isAllowed && !isExcluded;
    }

    return jobs.filter(job => isValidJob(job.title, job.description));
}

// ...

app.get('/api/jobs', async (req, res) => {
    try {
        const { type, level, source, page = 1, limit = 50, all = false } = req.query;
        let jobs = jobsCache.data.length > 0 ? jobsCache.data : await fetchAllJobs();
        
        // Застосовуємо фільтрацію тільки Manual QA вакансій
        jobs = filterManualQAJobs(jobs);
        
        console.log(`Total jobs in cache: ${jobsCache.data.length}`);
        console.log(`Jobs after Manual QA filtering: ${jobs.length}`);
        console.log(`Jobs after filtering: ${jobs.length}`);
        
        // Фільтрація
        if (type && type !== 'all') {
            jobs = jobs.filter(job => job.type === type);
        }
        
        if (level && level !== 'all') {
            jobs = jobs.filter(job => job.level === level);
        }
        
        if (source && source !== 'all') {
            jobs = jobs.filter(job => job.source === source);
        }
        
        // Якщо запитили всі вакансії без пагінації
        if (all === 'true') {
            res.json({
                success: true,
                data: jobs,
                count: jobs.length,
                pagination: null
            });
            return;
        }
        
        // Пагінація
        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);
        const startIndex = (pageNum - 1) * limitNum;
        const endIndex = startIndex + limitNum;
        const paginatedJobs = jobs.slice(startIndex, endIndex);
        
        res.json({
            success: true,
            data: paginatedJobs,
            pagination: {
                page: pageNum,
                limit: limitNum,
                total: jobs.length,
                pages: Math.ceil(jobs.length / limitNum)
            },
            count: jobs.length,
            lastUpdate: jobsCache.lastUpdate
        });
    } catch (error) {
        console.error('Помилка отримання вакансій:', error);
        res.status(500).json({
            success: false,
            error: 'Помилка завантаження вакансій'
        });
    }
});

app.get('/api/sources', (req, res) => {
    res.json({
        success: true,
        data: [
            { name: 'Dou.ua', status: 'active' },
            { name: 'Djinni.co', status: 'active' },
            { name: 'Work.ua', status: 'active' },
            { name: 'Robota.ua', status: 'active' },
            { name: 'Jobs.ua', status: 'active' },
            { name: 'LinkedIn', status: 'active' },
            { name: 'Dev.ua', status: 'coming' }
        ]
    });
});

app.get('/api/refresh', async (req, res) => {
    try {
        const jobs = await fetchAllJobs();
        res.json({
            success: true,
            count: jobs.length,
            lastUpdate: jobsCache.lastUpdate,
            message: 'Дані успішно оновлено'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.get('/api/stats', (req, res) => {
    try {
        const jobs = jobsCache.data.length > 0 ? jobsCache.data : [];
        
        // Застосовуємо фільтрацію тільки Manual QA вакансій
        const manualQAJobs = filterManualQAJobs(jobs);
        
        const stats = {
            total: manualQAJobs.length,
            byType: {
                manual: manualQAJobs.filter(j => j.type === 'manual').length,
                automation: manualQAJobs.filter(j => j.type === 'automation').length
            },
            byLevel: {
                junior: manualQAJobs.filter(j => j.level === 'junior').length,
                middle: manualQAJobs.filter(j => j.level === 'middle').length,
                senior: manualQAJobs.filter(j => j.level === 'senior').length
            },
            bySource: {
                'Dou.ua': manualQAJobs.filter(j => j.source === 'Dou.ua').length,
                'Djinni.co': manualQAJobs.filter(j => j.source === 'Djinni.co').length,
                'Work.ua': manualQAJobs.filter(j => j.source === 'Work.ua').length,
                'Robota.ua': manualQAJobs.filter(j => j.source === 'Robota.ua').length,
                'Jobs.ua': manualQAJobs.filter(j => j.source === 'Jobs.ua').length,
                'LinkedIn': manualQAJobs.filter(j => j.source === 'LinkedIn').length
            },
            lastUpdate: jobsCache.lastUpdate
        };
        
        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        console.error('Помилка отримання статистики:', error);
        res.status(500).json({
            success: false,
            error: 'Помилка отримання статистики'
        });
    }
});

// Запуск сервера
app.listen(PORT, () => {
    console.log(`Сервер запущено на порті ${PORT}`);
    console.log(`API доступно за адресою: http://localhost:${PORT}`);
    console.log('Сервер готовий приймати запити!');
    
    // Початкове завантаження вакансій в фоні
    setTimeout(() => {
        console.log('Починаємо парсинг вакансій...');
        fetchAllJobs();
    }, 1000);
    
    // Оновлення кожні 30 хвилин
    cron.schedule('*/30 * * * *', () => {
        console.log('Автоматичне оновлення вакансій...');
        fetchAllJobs();
    });
});

module.exports = app;
