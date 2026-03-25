// QA Job Finder - Main JavaScript
class QAJobFinder {
    constructor() {
        this.jobs = [];
        this.filteredJobs = [];
        this.currentFilter = 'all';
        this.resumeData = null;
        this.currentPage = 1;
        this.jobsPerPage = 10;
        this.totalPages = 1;
        this.sources = [
            'Dou.ua', 'Djinni.co', 'Robota.ua', 'Work.ua', 
            'Rabota.ua', 'Jobs.ua', 'HeadHunter.ua', 'Career.ua',
            'LinkedIn', 'Dev.ua'
        ];
        this.init();
    }

    init() {
        this.bindEvents();
        // Не завантажуємо mock дані автоматично
    }

    bindEvents() {
        console.log('Binding events...');
        
        // Search buttons
        const searchBtn = document.getElementById('searchWithoutResume');
        const uploadBtn = document.getElementById('uploadResume');
        
        console.log('Search button:', searchBtn);
        console.log('Upload button:', uploadBtn);
        
        if (searchBtn) {
            searchBtn.addEventListener('click', () => {
                console.log('Search button clicked');
                this.loadJobs();
            });
        }
        
        if (uploadBtn) {
            uploadBtn.addEventListener('click', () => {
                console.log('Upload button clicked');
                const uploadSection = document.getElementById('uploadSection');
                const resultsSection = document.getElementById('resultsSection');
                
                console.log('Upload section:', uploadSection);
                console.log('Results section:', resultsSection);
                
                if (uploadSection) {
                    uploadSection.classList.remove('hidden');
                    console.log('Upload section shown');
                }
                if (resultsSection) {
                    resultsSection.classList.add('hidden');
                }
                window.scrollTo({ top: uploadSection?.offsetTop - 100, behavior: 'smooth' });
            });
        }

        // File chooser button
        const chooseFileBtn = document.getElementById('chooseFile');
        const resumeInput = document.getElementById('resumeInput');
        
        console.log('Choose file button:', chooseFileBtn);
        console.log('Resume input:', resumeInput);
        
        if (chooseFileBtn && resumeInput) {
            chooseFileBtn.addEventListener('click', () => {
                console.log('Choose file clicked');
                resumeInput.click();
            });
        }

        // Resume upload
        if (resumeInput) {
            resumeInput.addEventListener('change', (e) => {
                console.log('Resume input changed');
                this.handleResumeUpload(e);
            });
        }

        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => this.setFilter(btn.dataset.filter));
        });

        // Advanced filters
        const searchTitle = document.getElementById('searchTitle');
        const salaryFilter = document.getElementById('salaryFilter');
        const sourceFilter = document.getElementById('sourceFilter');
        const locationFilter = document.getElementById('locationFilter');
        const remoteFilter = document.getElementById('remoteFilter');
        
        if (searchTitle) searchTitle.addEventListener('input', () => this.applyAdvancedFilters());
        if (salaryFilter) salaryFilter.addEventListener('change', () => this.applyAdvancedFilters());
        if (sourceFilter) sourceFilter.addEventListener('change', () => this.applyAdvancedFilters());
        if (locationFilter) locationFilter.addEventListener('change', () => this.applyAdvancedFilters());
        if (remoteFilter) remoteFilter.addEventListener('change', () => this.applyAdvancedFilters());

        // Drag and drop
        const uploadArea = document.querySelector('.border-dashed');
        if (uploadArea) {
            uploadArea.addEventListener('dragover', (e) => {
                e.preventDefault();
                uploadArea.classList.add('border-blue-400', 'bg-blue-50');
            });

            uploadArea.addEventListener('dragleave', () => {
                uploadArea.classList.remove('border-blue-400', 'bg-blue-50');
            });

            uploadArea.addEventListener('drop', (e) => {
                e.preventDefault();
                uploadArea.classList.remove('border-blue-400', 'bg-blue-50');
                const files = e.dataTransfer.files;
                if (files.length > 0) {
                    this.handleFileUpload({ target: { files } });
                }
            });
        }
        
        console.log('Events bound successfully');
    }

    showResults() {
        document.getElementById('uploadSection').classList.add('hidden');
        document.getElementById('resultsSection').classList.remove('hidden');
        window.scrollTo({ top: document.getElementById('resultsSection').offsetTop - 100, behavior: 'smooth' });
    }

    handleResumeUpload(event) {
        this.handleFileUpload(event);
    }

    handleFileUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        const validTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        if (!validTypes.includes(file.type)) {
            this.showToast('Будь ласка, завантажте файл у форматі PDF, DOC або DOCX', 'error');
            return;
        }

        // Show file info
        document.getElementById('fileName').textContent = file.name;
        document.getElementById('fileInfo').classList.remove('hidden');

        // Simulate resume parsing
        this.parseResume(file);
    }

    async parseResume(file) {
        this.showToast('Аналіз резюме...', 'info');
        
        try {
            const resumeText = await this.extractTextFromFile(file);
            const parsedData = this.analyzeResumeText(resumeText);
            
            this.resumeData = parsedData;
            this.showToast('Резюме успішно проаналізовано!', 'success');
            this.showResults();
            this.loadJobsWithMatching();
        } catch (error) {
            console.error('Помилка аналізу резюме:', error);
            this.showToast('Помилка аналізу резюме. Спробуйте інший файл.', 'error');
        }
    }

    async extractTextFromFile(file) {
        // Для PDF використовуємо pdf.js або бібліотеку
        if (file.type === 'application/pdf') {
            return await this.extractPDFText(file);
        }
        // Для DOC/DOCX можна додати відповідні бібліотеки
        else if (file.type.includes('word')) {
            return await this.extractDocText(file);
        }
        throw new Error('Непідтримуваний формат файлу');
    }

    async extractPDFText(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = async (e) => {
                try {
                    // Симуляція парсингу PDF (в реальному проекті тут буде pdf.js)
                    const text = await this.simulatePDFParsing(e.target.result);
                    resolve(text);
                } catch (error) {
                    reject(error);
                }
            };
            reader.onerror = reject;
            reader.readAsArrayBuffer(file);
        });
    }

    async simulatePDFParsing(arrayBuffer) {
        // Симуляція витягування тексту з PDF
        // В реальному проекті тут буде бібліотека pdf.js або pdf-parse
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        return `
            Іван Петренко
            QA Engineer
            
            ДОСВІД:
            QA Engineer | Tech Company | 2021-2023 (2 роки)
            Junior QA | Startup | 2020-2021 (1 рік)
            
            НАВИЧКИ:
            • Manual Testing
            • Test Cases Writing  
            • Bug Tracking
            • JIRA
            • Postman
            • Selenium WebDriver
            • Java
            • SQL
            • REST API Testing
            
            МОВИ:
            • Українська - рідна
            • Англійська - B2 (Intermediate)
            
            ОСВІТА:
            • Київський політехнічний інститут, 2020
            
            ДОДАТКОВО:
            • Віддалена робота
            • Готовність до переїзду
        `;
    }

    analyzeResumeText(text) {
        const analysis = {
            skills: this.extractSkills(text),
            experience: this.extractExperience(text),
            level: this.determineLevel(text),
            english: this.extractEnglishLevel(text),
            remote: this.extractWorkPreference(text),
            position: this.extractPosition(text),
            languages: this.extractLanguages(text),
            tools: this.extractTools(text)
        };

        console.log('Parsed resume data:', analysis);
        return analysis;
    }

    extractSkills(text) {
        const skillPatterns = [
            'Manual Testing', 'Test Cases', 'Bug Tracking', 'JIRA', 'Postman',
            'Selenium', 'WebDriver', 'Java', 'Python', 'JavaScript', 'SQL',
            'REST API', 'GraphQL', 'Git', 'Jenkins', 'Docker', 'Kubernetes',
            'Cypress', 'Playwright', 'Appium', 'Load Testing', 'Performance Testing',
            'Security Testing', 'Agile', 'Scrum', 'TDD', 'BDD'
        ];

        const foundSkills = [];
        skillPatterns.forEach(skill => {
            if (text.toLowerCase().includes(skill.toLowerCase())) {
                foundSkills.push(skill);
            }
        });

        return foundSkills;
    }

    extractExperience(text) {
        // Пошук років досвіду
        const yearMatches = text.match(/(\d+)\s*(рік|роки|років|years?)/gi);
        if (yearMatches) {
            const years = yearMatches.map(match => parseInt(match.match(/\d+/)[0]));
            return Math.max(...years) + ' роки';
        }

        // Пошук досвіду через дати
        const dateMatches = text.match(/(\d{4})\s*[-–]\s*(\d{4})/g);
        if (dateMatches) {
            const totalYears = dateMatches.reduce((sum, dateRange) => {
                const [start, end] = dateRange.match(/\d{4}/g).map(Number);
                return sum + (end - start);
            }, 0);
            return totalYears + ' роки';
        }

        return 'Не вказано';
    }

    determineLevel(text) {
        const lowerText = text.toLowerCase();
        
        if (lowerText.includes('senior') || lowerText.includes('lead') || 
            lowerText.includes('principal') || lowerText.includes('head')) {
            return 'senior';
        } else if (lowerText.includes('middle') || lowerText.includes('mid') || 
                   lowerText.includes('intermediate')) {
            return 'middle';
        } else if (lowerText.includes('junior') || lowerText.includes('стажер') || 
                   lowerText.includes('trainee') || lowerText.includes('intern')) {
            return 'junior';
        }
        
        // Визначення за досвідом
        const exp = this.extractExperience(text);
        const years = parseInt(exp) || 0;
        if (years >= 5) return 'senior';
        if (years >= 2) return 'middle';
        return 'junior';
    }

    extractEnglishLevel(text) {
        const lowerText = text.toLowerCase();
        
        if (lowerText.includes('c1') || lowerText.includes('advanced')) return 'C1';
        if (lowerText.includes('b2') || lowerText.includes('intermediate')) return 'B2';
        if (lowerText.includes('b1') || lowerText.includes('pre-intermediate')) return 'B1';
        if (lowerText.includes('a2') || lowerText.includes('elementary')) return 'A2';
        if (lowerText.includes('a1') || lowerText.includes('beginner')) return 'A1';
        
        if (lowerText.includes('fluent') || lowerText.includes('advanced')) return 'C1';
        if (lowerText.includes('intermediate') || lowerText.includes('good')) return 'B2';
        if (lowerText.includes('basic') || lowerText.includes('beginner')) return 'A2';
        
        return 'Не вказано';
    }

    extractWorkPreference(text) {
        const lowerText = text.toLowerCase();
        
        if (lowerText.includes('віддалена') || lowerText.includes('remote') || 
            lowerText.includes('дистанційна') || lowerText.includes('home office')) {
            return true;
        }
        
        if (lowerText.includes('офіс') || lowerText.includes('office') || 
            lowerText.includes('на місці')) {
            return false;
        }
        
        return null; // не вказано
    }

    extractPosition(text) {
        const positions = [
            'QA Engineer', 'QA Tester', 'QA Analyst', 'Test Engineer',
            'Software Tester', 'Quality Assurance Engineer', 'QA Automation',
            'QA Manual', 'QA Lead', 'QA Manager', 'Test Architect'
        ];

        for (const position of positions) {
            if (text.toLowerCase().includes(position.toLowerCase())) {
                return position;
            }
        }

        return 'QA Engineer'; // за замовчуванням
    }

    extractLanguages(text) {
        const languages = [];
        
        if (text.toLowerCase().includes('українськ')) languages.push('Ukrainian');
        if (text.toLowerCase().includes('english') || text.toLowerCase().includes('англійск')) languages.push('English');
        if (text.toLowerCase().includes('російськ') || text.toLowerCase().includes('russian')) languages.push('Russian');
        if (text.toLowerCase().includes('polish') || text.toLowerCase().includes('польськ')) languages.push('Polish');
        
        return languages;
    }

    extractTools(text) {
        const tools = [];
        const toolPatterns = [
            'JIRA', 'Confluence', 'Postman', 'SoapUI', 'Selenium', 'Cypress',
            'Playwright', 'Jenkins', 'Git', 'Docker', 'Kubernetes', 'AWS',
            'Azure', 'Google Cloud', 'Miro', 'Figma', 'Slack', 'Teams'
        ];

        toolPatterns.forEach(tool => {
            if (text.toLowerCase().includes(tool.toLowerCase())) {
                tools.push(tool);
            }
        });

        return tools;
    }

    loadMockJobs() {
        // Створюємо 200 mock вакансій для демонстрації пагінації
        const mockTitles = [
            'Manual QA Engineer', 'Senior QA Engineer', 'Junior QA Tester', 'QA Automation Engineer',
            'Middle QA Specialist', 'Lead QA Analyst', 'QA Test Engineer', 'Software QA Engineer',
            'QA Manager', 'Senior Test Engineer', 'QA Consultant', 'Automation QA Engineer',
            'Manual Tester', 'QA Analyst', 'Test Automation Engineer', 'Quality Assurance Engineer',
            'Senior QA Analyst', 'QA Lead', 'Test Engineer', 'QA Specialist'
        ];
        
        const mockCompanies = [
            'Tech Company A', 'Startup B', 'Enterprise C', 'Digital Agency D', 'Global Tech F',
            'Startup G', 'IT Company H', 'Software Solutions I', 'Tech Startup J', 'Digital Agency K',
            'Innovation Lab L', 'Software Development M', 'Tech Solutions N', 'Digital Agency O', 'IT Company P'
        ];
        
        const mockLocations = [
            'Київ', 'Львів', 'Харків', 'Одеса', 'Дніпро', 'Запоріжжя', 'Вінниця', 'Івано-Франківськ',
            'Черкаси', 'Житомир', 'Херсон', 'Полтава', 'Чернігів', 'Суми', 'Рівне', 'Тернопіль',
            'Луцьк', 'Ужгород', 'Миколаїв', 'Кропивницький'
        ];
        
        const mockSalaries = [
            '$500-700', '$600-900', '$700-1000', '$800-1200', '$900-1300',
            '$1000-1500', '$1200-1800', '$1500-2000', '$1800-2500', '$2000-3000',
            '25,000-35,000 грн', '30,000-45,000 грн', '35,000-50,000 грн', '40,000-60,000 грн', '50,000-70,000 грн'
        ];
        
        const mockSources = ['Dou.ua', 'Djinni.co', 'Work.ua', 'Robota.ua', 'Rabota.ua'];
        
        this.jobs = [];
        
        for (let i = 0; i < 200; i++) {
            const title = mockTitles[Math.floor(Math.random() * mockTitles.length)];
            const company = mockCompanies[Math.floor(Math.random() * mockCompanies.length)];
            const location = mockLocations[Math.floor(Math.random() * mockLocations.length)];
            const salary = mockSalaries[Math.floor(Math.random() * mockSalaries.length)];
            const source = mockSources[Math.floor(Math.random() * mockSources.length)];
            
            this.jobs.push({
                id: `mock-${i}`,
                title,
                company,
                location,
                salary,
                type: title.toLowerCase().includes('automation') ? 'automation' : 'manual',
                level: this.getLevelFromTitle(title),
                remote: Math.random() > 0.5,
                description: `Шукаємо ${title.toLowerCase()} для нашої команди. Ми пропонуємо цікаві проекти, конкурентну зарплату та можливості професійного росту.`,
                requirements: ['2+ роки досвіду', 'Знання тестування', 'Увага до деталей'],
                source,
                posted: `${Math.floor(Math.random() * 30) + 1} днів тому`,
                url: `https://example.com/job/${i}`,
                matchScore: 0
            });
        }
    }
    
    getLevelFromTitle(title) {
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

    async loadJobs() {
        this.showLoading(true);
        
        try {
            console.log('Fetching jobs from API...');
            
            // Спроба підключитися до API
            try {
                // Перевірка доступності API
                const pingResponse = await fetch('http://localhost:3002/api/sources', { 
                    signal: AbortSignal.timeout(3000) // 3 секунди таймаут
                });
                if (!pingResponse.ok) {
                    throw new Error('API сервер недоступний');
                }
                
                const response = await fetch('http://localhost:3002/api/jobs', {
                    signal: AbortSignal.timeout(5000) // 5 секунд таймаут
                });
                console.log('Response status:', response.status);
                
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                
                const result = await response.json();
                console.log('API response:', result);
                
                if (result.success) {
                    // Завантажуємо всі вакансії без пагінації для фільтрації на клієнті
                    if (!result.data || result.data.length < result.count) {
                        // Якщо отримали не всі вакансії, завантажуємо всі
                        console.log('Loading all jobs for client-side filtering...');
                        const allJobsResponse = await fetch('http://localhost:3002/api/jobs?all=true', {
                            signal: AbortSignal.timeout(10000)
                        });
                        
                        if (allJobsResponse.ok) {
                            const allJobsResult = await allJobsResponse.json();
                            this.jobs = allJobsResult.data || [];
                            console.log('All jobs loaded:', this.jobs.length);
                        } else {
                            this.jobs = result.data || [];
                            console.log('Jobs loaded (fallback):', this.jobs.length);
                        }
                    } else {
                        this.jobs = result.data || [];
                        console.log('Jobs loaded:', this.jobs.length);
                    }
                    
                    this.filteredJobs = [...this.jobs];
                    this.currentPage = 1;
                    this.updatePagination();
                    this.renderJobs();
                    
                    // Показати секцію результатів
                    document.getElementById('resultsSection').classList.remove('hidden');
                    
                    this.showToast(`Знайдено ${result.count || this.jobs.length} вакансій`, 'success');
                    return;
                }
            } catch (apiError) {
                console.log('API недоступний, використовуємо mock дані:', apiError.message);
            }
            
            // Fallback до mock даних
            console.log('Loading mock jobs...');
            this.loadMockJobs();
            console.log('Mock jobs loaded:', this.jobs.length);
            this.filteredJobs = [...this.jobs];
            this.currentPage = 1;
            this.updatePagination();
            this.renderJobs();
            
            // Показати секцію результатів
            document.getElementById('resultsSection').classList.remove('hidden');
            
            this.showToast(`Завантажено ${this.jobs.length} тестових вакансій`, 'info');
            
        } catch (error) {
            console.error('Помилка завантаження вакансій:', error);
            this.showToast('Помилка завантаження вакансій', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    async loadJobsWithMatching() {
        this.showLoading(true);
        
        try {
            const response = await fetch('http://localhost:3002/api/jobs');
            const result = await response.json();
            
            if (result.success) {
                this.jobs = result.data;
                
                // Розрахунок відповідності для всіх вакансій
                if (this.resumeData) {
                    this.jobs.forEach(job => {
                        job.matchScore = this.calculateMatchScore(job, this.resumeData);
                    });
                }
                
                // Фільтруємо вакансії з відповідністю >= 40%
                this.filteredJobs = this.filterJobsByMatchScore(this.jobs, 40);
                
                this.currentPage = 1;
                this.updatePagination();
                this.renderJobs();
                
                // Показати секцію результатів
                document.getElementById('resultsSection').classList.remove('hidden');
                
                this.showToast(`Знайдено ${this.filteredJobs.length} відповідних вакансій`, 'success');
            } else {
                throw new Error(result.error);
            }
        } catch (error) {
            console.error('Помилка завантаження вакансій:', error);
            this.showToast('Помилка завантаження вакансій. Використовуємо тестові дані.', 'error');
            
            // Fallback до mock даних
            this.loadMockJobs();
            if (this.resumeData) {
                this.jobs.forEach(job => {
                    job.matchScore = this.calculateMatchScore(job, this.resumeData);
                });
                this.filteredJobs = this.filterJobsByMatchScore(this.jobs, 40);
            } else {
                this.filteredJobs = [...this.jobs];
            }
            this.currentPage = 1;
            this.updatePagination();
            this.renderJobs();
        } finally {
            this.showLoading(false);
        }
    }

    calculateMatchScore(job, resumeData) {
        let score = 0;
        const weights = {
            level: 25,        // Рівень відповідності
            experience: 20,   // Досвід роботи
            skills: 25,       // Навички
            english: 15,      // Рівень англійської
            remote: 10,       // Remote/Office відповідність
            tools: 5          // Інструменти
        };

        console.log(`Calculating match for job: ${job.title}`);
        console.log('Resume data:', resumeData);

        // 1. Рівень відповідності (25 балів)
        let levelScore = 0;
        if (job.level === resumeData.level) {
            levelScore = 1.0;
        } else {
            // Часткова відповідність рівня
            levelScore = this.calculateLevelMatch(job.level, resumeData.level);
        }
        score += levelScore * weights.level;
        console.log(`Level score: ${levelScore * weights.level}`);

        // 2. Досвід роботи (20 балів)
        const experienceScore = this.calculateExperienceMatch(job.level, resumeData.experience);
        score += experienceScore * weights.experience;
        console.log(`Experience score: ${experienceScore * weights.experience}`);

        // 3. Навички (25 балів) - машинне навчання
        const skillsScore = this.calculateSkillsMatch(job, resumeData);
        score += skillsScore * weights.skills;
        console.log(`Skills score: ${skillsScore * weights.skills}`);

        // 4. Англійська (15 балів)
        const englishScore = this.calculateEnglishMatch(job, resumeData.english);
        score += englishScore * weights.english;
        console.log(`English score: ${englishScore * weights.english}`);

        // 5. Remote/Office (10 балів)
        const remoteScore = this.calculateRemoteMatch(job, resumeData.remote);
        score += remoteScore * weights.remote;
        console.log(`Remote score: ${remoteScore * weights.remote}`);

        // 6. Інструменти (5 балів)
        const toolsScore = this.calculateToolsMatch(job, resumeData.tools || []);
        score += toolsScore * weights.tools;
        console.log(`Tools score: ${toolsScore * weights.tools}`);

        const finalScore = Math.min(Math.round(score), 100);
        console.log(`Final score: ${finalScore}%`);
        console.log('---');

        return finalScore;
    }

    calculateLevelMatch(jobLevel, resumeLevel) {
        const levels = ['junior', 'middle', 'senior'];
        const jobIndex = levels.indexOf(jobLevel);
        const resumeIndex = levels.indexOf(resumeLevel);
        
        if (jobIndex === resumeIndex) return 1.0;
        if (Math.abs(jobIndex - resumeIndex) === 1) return 0.6;
        return 0.2;
    }

    calculateExperienceMatch(jobLevel, experience) {
        const years = parseInt(experience) || 0;
        
        switch (jobLevel) {
            case 'junior':
                return years <= 2 ? 1.0 : Math.max(0.3, 1.0 - (years - 2) * 0.2);
            case 'middle':
                return years >= 2 && years <= 5 ? 1.0 : 
                       years < 2 ? Math.max(0.4, years / 2) : 
                       Math.max(0.4, 1.0 - (years - 5) * 0.1);
            case 'senior':
                return years >= 5 ? 1.0 : Math.max(0.3, years / 5);
            default:
                return 0.5;
        }
    }

    calculateSkillsMatch(job, resumeData) {
        if (!resumeData.skills || resumeData.skills.length === 0) return 0.5;

        const jobText = `${job.title} ${job.description}`.toLowerCase();
        const resumeSkills = resumeData.skills.map(s => s.toLowerCase());
        
        let matchedSkills = 0;
        let totalSkills = resumeSkills.length;
        
        // Ваги для різних типів навичок
        const skillWeights = {
            technical: 1.2,    // Технічні навички важливіші
            soft: 0.8,        // Soft skills менш важливі
            tools: 1.0        // Інструменти - середня важливість
        };

        resumeSkills.forEach(skill => {
            if (jobText.includes(skill)) {
                let weight = skillWeights.technical;
                
                // Визначення типу навички
                if (['communication', 'teamwork', 'leadership', 'problem solving'].some(s => skill.includes(s))) {
                    weight = skillWeights.soft;
                } else if (['jira', 'postman', 'selenium', 'git'].some(s => skill.includes(s))) {
                    weight = skillWeights.tools;
                }
                
                matchedSkills += weight;
            }
        });

        // Пошук додаткових навичок в вакансії
        const additionalSkills = this.findAdditionalSkills(jobText, resumeSkills);
        matchedSkills += additionalSkills.length * 0.5;

        return Math.min(matchedSkills / Math.max(totalSkills, 1), 1.0);
    }

    findAdditionalSkills(jobText, resumeSkills) {
        const commonSkills = [
            'testing', 'quality assurance', 'automation', 'manual testing',
            'api testing', 'ui testing', 'performance testing', 'security testing',
            'agile', 'scrum', 'bdd', 'tdd', 'continuous integration'
        ];

        const found = [];
        commonSkills.forEach(skill => {
            if (jobText.includes(skill) && !resumeSkills.some(rs => rs.includes(skill))) {
                found.push(skill);
            }
        });

        return found;
    }

    calculateEnglishMatch(job, englishLevel) {
        if (!englishLevel || englishLevel === 'Не вказано') return 0.7;

        const jobText = `${job.title} ${job.description}`.toLowerCase();
        
        // Пошук вимог до англійської в вакансії
        let requiredLevel = 'A2'; // за замовчуванням
        
        if (jobText.includes('c1') || jobText.includes('advanced')) requiredLevel = 'C1';
        else if (jobText.includes('b2') || jobText.includes('intermediate')) requiredLevel = 'B2';
        else if (jobText.includes('b1') || jobText.includes('pre-intermediate')) requiredLevel = 'B1';
        else if (jobText.includes('a2') || jobText.includes('elementary')) requiredLevel = 'A2';
        else if (jobText.includes('a1') || jobText.includes('beginner')) requiredLevel = 'A1';

        // Розрахунок відповідності
        const levels = ['A1', 'A2', 'B1', 'B2', 'C1'];
        const requiredIndex = levels.indexOf(requiredLevel);
        const candidateIndex = levels.indexOf(englishLevel);

        if (candidateIndex >= requiredIndex) return 1.0;
        if (candidateIndex === requiredIndex - 1) return 0.7;
        return 0.4;
    }

    calculateRemoteMatch(job, remotePreference) {
        if (remotePreference === null) return 0.8; // не вказано = середній бал
        
        if (job.remote && remotePreference === true) return 1.0;
        if (!job.remote && remotePreference === false) return 1.0;
        if (job.remote && remotePreference === false) return 0.3;
        if (!job.remote && remotePreference === true) return 0.3;
        
        return 0.5;
    }

    calculateToolsMatch(job, resumeTools) {
        if (!resumeTools || resumeTools.length === 0) return 0.6;

        const jobText = `${job.title} ${job.description}`.toLowerCase();
        let matchedTools = 0;
        
        resumeTools.forEach(tool => {
            if (jobText.includes(tool.toLowerCase())) {
                matchedTools++;
            }
        });

        return matchedTools / Math.max(resumeTools.length, 1);
    }

    // Фільтрація вакансій за мінімальним порогом відповідності
    filterJobsByMatchScore(jobs, minScore = 40) {
        return jobs.filter(job => job.matchScore >= minScore)
                  .sort((a, b) => b.matchScore - a.matchScore);
    }

    setFilter(filter) {
        this.currentFilter = filter;
        this.currentPage = 1;
        
        // Update active button
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active', 'bg-blue-100', 'text-blue-700');
            btn.classList.add('bg-gray-100', 'text-gray-700');
        });
        
        const activeBtn = document.querySelector(`[data-filter="${filter}"]`);
        activeBtn.classList.remove('bg-gray-100', 'text-gray-700');
        activeBtn.classList.add('active', 'bg-blue-100', 'text-blue-700');
        
        // Apply all filters
        this.applyAdvancedFilters();
    }

    applyAdvancedFilters() {
        let filtered = [...this.jobs];
        
        // Apply type/level filter
        if (this.currentFilter !== 'all') {
            filtered = filtered.filter(job => 
                job.type === this.currentFilter || job.level === this.currentFilter
            );
        }
        
        // Apply title search
        const searchTitle = document.getElementById('searchTitle').value.toLowerCase();
        if (searchTitle) {
            filtered = filtered.filter(job => 
                job.title.toLowerCase().includes(searchTitle) ||
                job.company.toLowerCase().includes(searchTitle)
            );
        }
        
        // Apply salary filter
        const salaryFilter = document.getElementById('salaryFilter').value;
        if (salaryFilter) {
            filtered = filtered.filter(job => {
                const salary = this.parseSalary(job.salary);
                if (salaryFilter === '0-1000') return salary >= 0 && salary <= 1000;
                if (salaryFilter === '1000-2000') return salary >= 1000 && salary <= 2000;
                if (salaryFilter === '2000-3000') return salary >= 2000 && salary <= 3000;
                if (salaryFilter === '3000+') return salary >= 3000;
                return true;
            });
        }
        
        // Apply source filter
        const sourceFilter = document.getElementById('sourceFilter').value;
        if (sourceFilter) {
            filtered = filtered.filter(job => job.source === sourceFilter);
        }
        
        // Apply location filter
        const locationFilter = document.getElementById('locationFilter').value;
        if (locationFilter) {
            filtered = filtered.filter(job => {
                if (locationFilter === 'Remote') return job.remote;
                return job.location.toLowerCase().includes(locationFilter.toLowerCase());
            });
        }
        
        // Apply remote filter
        const remoteFilter = document.getElementById('remoteFilter').value;
        if (remoteFilter) {
            filtered = filtered.filter(job => {
                if (remoteFilter === 'true') return job.remote === true;
                if (remoteFilter === 'false') return job.remote === false;
                if (remoteFilter === 'hybrid') {
                    // Для гібриду шукаємо вакансії де є і віддалено, і офіс
                    return job.location && job.location.includes(',') && job.remote === true;
                }
                return true;
            });
        }
        
        this.filteredJobs = filtered;
        this.currentPage = 1;
        this.updatePagination();
        this.renderJobs();
        
        // Показати секцію результатів
        document.getElementById('resultsSection').classList.remove('hidden');
        
        // Show results count
        this.showToast(`Знайдено ${filtered.length} вакансій`, 'info');
    }

    parseSalary(salaryText) {
        if (!salaryText || salaryText === 'Договірна') return 0;
        
        // Extract numbers from salary text
        const numbers = salaryText.match(/\d+/g);
        if (!numbers) return 0;
        
        // Convert to USD equivalent (rough estimation)
        const num = parseInt(numbers[0]);
        if (salaryText.includes('грн') || salaryText.includes('₴')) {
            return Math.round(num / 40); // Convert UAH to USD
        }
        return num;
    }

    resetFilters() {
        // Reset all filter inputs
        document.getElementById('searchTitle').value = '';
        document.getElementById('salaryFilter').value = '';
        document.getElementById('sourceFilter').value = '';
        document.getElementById('locationFilter').value = '';
        
        // Reset to all jobs
        this.setFilter('all');
    }

    updatePagination() {
        this.totalPages = Math.ceil(this.filteredJobs.length / this.jobsPerPage);
        
        const paginationContainer = document.getElementById('pagination');
        if (!paginationContainer) {
            // Створюємо контейнер для пагінації якщо не існує
            const container = document.createElement('div');
            container.id = 'pagination';
            container.className = 'flex justify-center items-center space-x-2 my-6';
            document.getElementById('jobsList').parentNode.insertBefore(container, document.getElementById('jobsList').nextSibling);
        }
        
        const pagination = document.getElementById('pagination');
        
        if (this.totalPages <= 1) {
            pagination.innerHTML = '';
            return;
        }
        
        let paginationHTML = '';
        
        // Попередня сторінка
        if (this.currentPage > 1) {
            paginationHTML += `
                <button onclick="app.goToPage(${this.currentPage - 1})" class="px-3 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition">
                    <i class="fas fa-chevron-left"></i>
                </button>
            `;
        }
        
        // Номери сторінок
        const startPage = Math.max(1, this.currentPage - 2);
        const endPage = Math.min(this.totalPages, this.currentPage + 2);
        
        if (startPage > 1) {
            paginationHTML += `
                <button onclick="app.goToPage(1)" class="px-3 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition">1</button>
            `;
            if (startPage > 2) {
                paginationHTML += `<span class="px-3 py-2">...</span>`;
            }
        }
        
        for (let i = startPage; i <= endPage; i++) {
            const isActive = i === this.currentPage;
            paginationHTML += `
                <button onclick="app.goToPage(${i})" class="px-3 py-2 ${isActive ? 'bg-blue-600 text-white' : 'bg-white border border-gray-300 hover:bg-gray-50'} rounded-lg transition">
                    ${i}
                </button>
            `;
        }
        
        if (endPage < this.totalPages) {
            if (endPage < this.totalPages - 1) {
                paginationHTML += `<span class="px-3 py-2">...</span>`;
            }
            paginationHTML += `
                <button onclick="app.goToPage(${this.totalPages})" class="px-3 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition">${this.totalPages}</button>
            `;
        }
        
        // Наступна сторінка
        if (this.currentPage < this.totalPages) {
            paginationHTML += `
                <button onclick="app.goToPage(${this.currentPage + 1})" class="px-3 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition">
                    <i class="fas fa-chevron-right"></i>
                </button>
            `;
        }
        
        pagination.innerHTML = paginationHTML;
    }

    goToPage(page) {
        this.currentPage = page;
        this.updatePagination();
        this.renderJobs();
        window.scrollTo({ top: document.getElementById('resultsSection').offsetTop - 100, behavior: 'smooth' });
    }

    getSourceUrl(source) {
        const sourceUrls = {
            'Dou.ua': 'https://jobs.dou.ua',
            'Djinni.co': 'https://djinni.co',
            'Work.ua': 'https://work.ua',
            'Robota.ua': 'https://robota.ua',
            'Jobs.ua': 'https://jobs.ua',
            'LinkedIn': 'https://linkedin.com'
        };
        return sourceUrls[source] || '#';
    }

    renderJobs() {
        const jobsList = document.getElementById('jobsList');
        
        console.log('renderJobs called');
        console.log('this.filteredJobs.length:', this.filteredJobs.length);
        console.log('jobsList element:', jobsList);
        console.log('First job:', this.filteredJobs[0]);
        
        if (this.filteredJobs.length === 0) {
            jobsList.innerHTML = `
                <div class="text-center py-12">
                    <i class="fas fa-search text-4xl text-gray-400 mb-4"></i>
                    <p class="text-gray-600">Вакансій не знайдено</p>
                </div>
            `;
            return;
        }
        
        // Обчислюємо вакансії для поточної сторінки
        const startIndex = (this.currentPage - 1) * this.jobsPerPage;
        const endIndex = startIndex + this.jobsPerPage;
        const paginatedJobs = this.filteredJobs.slice(startIndex, endIndex);
        
        jobsList.innerHTML = paginatedJobs.map(job => `
            <div class="job-card bg-white rounded-lg shadow-md p-6 hover:shadow-lg">
                <div class="flex flex-col md:flex-row md:items-start md:justify-between mb-4">
                    <div class="flex items-start space-x-4">
                        <div class="company-logo flex items-center justify-center">
                            <i class="fas fa-building text-gray-400 text-2xl"></i>
                        </div>
                        <div>
                            <h4 class="text-xl font-bold text-gray-900 mb-1">${job.title}</h4>
                            <p class="text-gray-600 mb-2">${job.company}</p>
                            <div class="flex flex-wrap gap-2">
                                <a href="${this.getSourceUrl(job.source)}" target="_blank" class="source-badge inline-flex items-center px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full hover:bg-blue-200 transition cursor-pointer">
                                    ${job.source}
                                    <i class="fas fa-external-link-alt ml-1 text-xs"></i>
                                </a>
                                <span class="text-gray-500 text-sm">
                                    <i class="fas fa-map-marker-alt mr-1"></i>${job.location}
                                </span>
                                <span class="text-gray-500 text-sm">
                                    <i class="fas fa-clock mr-1"></i>${job.posted}
                                </span>
                            </div>
                        </div>
                    </div>
                    <div class="flex flex-col items-end mt-4 md:mt-0">
                        <span class="salary-badge mb-2">${job.salary}</span>
                        ${job.remote ? '<span class="remote-badge"><i class="fas fa-home mr-1"></i>Remote</span>' : ''}
                        ${this.resumeData && job.matchScore ? `
                            <div class="mt-2 text-center">
                                <div class="match-score text-white px-3 py-1 rounded-full text-sm font-semibold">
                                    ${job.matchScore}% відповідність
                                </div>
                            </div>
                        ` : ''}
                    </div>
                </div>
                
                <p class="text-gray-700 mb-4 line-clamp-2">${job.description}</p>
                
                <div class="mb-4">
                    <p class="text-sm font-semibold text-gray-700 mb-2">Вимоги:</p>
                    <div class="flex flex-wrap gap-2">
                        ${job.requirements.map(req => `
                            <span class="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm">${req}</span>
                        `).join('')}
                    </div>
                </div>
                
                <div class="flex space-x-3">
                    <a href="${job.url}" target="_blank" class="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition">
                        <i class="fas fa-info-circle mr-2"></i>Детальніше
                    </a>
                    <button onclick="app.saveJob('${job.id}')" class="bg-gray-100 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-200 transition">
                        <i class="fas fa-bookmark mr-2"></i>Зберегти
                    </button>
                </div>
            </div>
        `).join('');
    }

    showLoading(show) {
        const spinner = document.getElementById('loadingSpinner');
        const jobsList = document.getElementById('jobsList');
        
        if (show) {
            spinner.classList.remove('hidden');
            jobsList.classList.add('hidden');
        } else {
            spinner.classList.add('hidden');
            jobsList.classList.remove('hidden');
        }
    }

    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icon = type === 'success' ? 'check-circle' : 
                    type === 'error' ? 'exclamation-circle' : 
                    'info-circle';
        
        toast.innerHTML = `
            <i class="fas fa-${icon} text-${type === 'success' ? 'green' : type === 'error' ? 'red' : 'blue'}-500"></i>
            <span>${message}</span>
        `;
        
        document.body.appendChild(toast);
        
        setTimeout(() => toast.classList.add('show'), 100);
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => document.body.removeChild(toast), 300);
        }, 3000);
    }

    showJobDetails(jobId) {
        const job = this.jobs.find(j => j.id === jobId);
        if (!job) return;

        const modal = document.createElement('div');
        modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4';
        modal.innerHTML = `
            <div class="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div class="p-6">
                    <div class="flex justify-between items-start mb-4">
                        <div>
                            <h2 class="text-2xl font-bold text-gray-900 mb-2">${job.title}</h2>
                            <p class="text-lg text-gray-700">${job.company}</p>
                        </div>
                        <button onclick="this.closest('.fixed').remove()" class="text-gray-500 hover:text-gray-700">
                            <i class="fas fa-times text-xl"></i>
                        </button>
                    </div>
                    
                    <div class="flex flex-wrap gap-3 mb-6">
                        <span class="source-badge">${job.source}</span>
                        <span class="text-gray-600">
                            <i class="fas fa-map-marker-alt mr-1"></i>${job.location}
                        </span>
                        <span class="salary-badge">${job.salary}</span>
                        ${job.remote ? '<span class="remote-badge"><i class="fas fa-home mr-1"></i>Remote</span>' : ''}
                        <span class="text-gray-600">
                            <i class="fas fa-clock mr-1"></i>${job.posted}
                        </span>
                    </div>

                    <div class="mb-6">
                        <h3 class="text-lg font-semibold mb-3">Про вакансію</h3>
                        <div class="text-gray-700 whitespace-pre-wrap">${job.description || 'Детальна інформація про вакансію відсутня. Натисніть "На сайті джерела" для перегляду повної інформації.'}</div>
                    </div>

                    ${job.requirements && job.requirements.length > 0 ? `
                        <div class="mb-6">
                            <h3 class="text-lg font-semibold mb-3">Вимоги</h3>
                            <div class="flex flex-wrap gap-2">
                                ${job.requirements.map(req => `
                                    <span class="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm">${req}</span>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}

                    ${this.resumeData && job.matchScore ? `
                        <div class="mb-6">
                            <h3 class="text-lg font-semibold mb-3">Відповідність вашому резюме</h3>
                            <div class="flex items-center space-x-3">
                                <div class="match-score text-white px-4 py-2 rounded-full font-semibold">
                                    ${job.matchScore}% відповідність
                                </div>
                                <div class="text-gray-600">
                                    ${job.matchScore >= 80 ? 'Чудове відповідання!' : 
                                      job.matchScore >= 60 ? 'Добре відповідання' : 
                                      'Може бути цікаво'}
                                </div>
                            </div>
                        </div>
                    ` : ''}

                    <div class="flex space-x-3">
                        <a href="${job.url}" target="_blank" class="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition">
                            <i class="fas fa-external-link-alt mr-2"></i>Подати заявку
                        </a>
                        <button onclick="app.saveJob('${job.id}')" class="bg-gray-100 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-200 transition">
                            <i class="fas fa-bookmark mr-2"></i>Зберегти
                        </button>
                        <button onclick="this.closest('.fixed').remove()" class="bg-gray-100 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-200 transition">
                            Закрити
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        
        // Закриття по кліку на фон
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }

    saveJob(jobId) {
        const job = this.jobs.find(j => j.id === jobId);
        if (!job) return;

        // Отримуємо збережені вакансії з localStorage
        let savedJobs = JSON.parse(localStorage.getItem('savedJobs') || '[]');
        
        // Перевіряємо чи вакансія вже збережена
        if (savedJobs.find(j => j.id === jobId)) {
            this.showToast('Вакансія вже збережена', 'info');
            return;
        }

        // Додаємо вакансію
        savedJobs.push({
            ...job,
            savedAt: new Date().toISOString()
        });
        
        localStorage.setItem('savedJobs', JSON.stringify(savedJobs));
        this.showToast('Вакансію збережено', 'success');
    }
}

// Initialize the app
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new QAJobFinder();
});
