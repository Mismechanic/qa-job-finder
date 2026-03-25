# QA Job Finder

🚀 **Web application for finding Manual QA Engineer jobs in Ukraine**

## 📊 About

QA Job Finder is a powerful web application that scrapes multiple job boards to find Manual QA Engineer positions. The application filters out automation and development roles, focusing specifically on manual testing opportunities.

## ✨ Features

### 🔍 **Job Sources**
- **Dou.ua** - 320+ Manual QA jobs
- **Work.ua** - 39 Manual QA jobs  
- **Jobs.ua** - 29 Manual QA jobs
- **Djinni.co** - Job scraping support
- **Robota.ua** - JavaScript converter support
- **LinkedIn** - Mock data support

### 🎯 **Smart Filtering**
- **Manual QA Only** - Excludes automation, SDET, development roles
- **Title + Description Search** - Searches both job title and description
- **Multiple Languages** - Supports English and Ukrainian job titles
- **Role Types** - QA Engineer, Manual Tester, Software Tester, etc.

### 🛠 **Technical Features**
- **JavaScript Converter** - Handles dynamic websites with JS rendering
- **Server-side Filtering** - 388 Manual QA jobs found
- **Client-side Filtering** - Real-time filtering by source, type, level
- **Pagination** - Efficient handling of large job datasets
- **RESTful API** - Clean API endpoints with pagination support
- **Responsive UI** - Modern interface with Tailwind CSS

## 📈 Current Statistics

- **Total Manual QA Jobs**: 388
- **Dou.ua**: 320 jobs
- **Work.ua**: 39 jobs
- **Jobs.ua**: 29 jobs
- **Other sources**: 0 jobs (JavaScript rendering limitations)

## 🚀 Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/your-username/qa-job-finder.git
cd qa-job-finder
```

2. **Install dependencies**
```bash
npm install
```

3. **Start the server**
```bash
npm start
```

4. **Open the application**
```
http://localhost:3002
```

## 📁 Project Structure

```
qa-job-finder/
├── server.js          # Node.js backend with job scrapers
├── script.js          # Frontend JavaScript application
├── index.html         # Main HTML page
├── styles.css         # Tailwind CSS styles
├── package.json       # Dependencies and scripts
├── .gitignore         # Git ignore file
└── README.md          # This file
```

## 🔧 Configuration

### Job Sources Configuration
The application scrapes the following job sources:

- **Dou.ua**: `https://jobs.dou.ua/vacancies/?search=QA+engineer`
- **Work.ua**: `https://www.work.ua/jobs/qa/?page={page}`
- **Jobs.ua**: `https://www.jobs.ua/jobs/?search=QA`

### Filtering Logic
```javascript
const allowed = [
    'qa', 'quality assurance', 'manual tester', 'qa engineer',
    'software tester', 'quality assurance engineer',
    'application tester', 'game tester', 'mobile tester',
    'functional tester', 'regression tester', 'ui tester',
    'тестувальник', 'інженер з тестування', 'ручне тестування'
];

const excluded = [
    'backend', 'frontend', 'full stack', 'python',
    'devops', 'data engineer', 'automation', 'sdet',
    'developer', 'programmer', 'coder'
];
```

## 🌐 API Endpoints

### Get All Jobs
```http
GET /api/jobs
```

### Get All Jobs (No Pagination)
```http
GET /api/jobs?all=true
```

### Get Jobs Statistics
```http
GET /api/stats
```

### Get Available Sources
```http
GET /api/sources
```

## 🎨 Frontend Features

### Advanced Filtering
- **Source Filter**: Filter by job board (Dou.ua, Work.ua, etc.)
- **Type Filter**: Filter by job type (manual, automation)
- **Level Filter**: Filter by experience level (junior, middle, senior)
- **Location Filter**: Filter by city or remote work
- **Salary Filter**: Filter by salary range

### User Interface
- **Responsive Design**: Works on desktop and mobile
- **Real-time Updates**: Instant filtering and search
- **Pagination**: Navigate through large job lists
- **Job Cards**: Detailed job information display
- **Source Links**: Direct links to original job postings

## 🔍 Job Scraping Technology

### Static HTML Scraping
- Uses **Axios** and **Cheerio** for HTML parsing
- Handles pagination automatically
- Extracts job details (title, company, location, salary)

### JavaScript Converter
- Handles dynamic websites with JS rendering
- Extracts embedded JSON data
- Simulates browser requests
- Finds API endpoints in HTML

### Fallback Mechanisms
- Mock data for JavaScript-rendered sites
- Error handling for failed requests
- Rate limiting to avoid blocking

## 🚧 Known Limitations

### JavaScript-Rendered Sites
- **Robota.ua**: Uses JavaScript rendering, limited scraping
- **LinkedIn**: Requires authentication, uses mock data
- **Djinni.co**: May have anti-bot protection

### Regional Limitations
- Focuses on Ukrainian job market
- Some sites may block scraping attempts
- Rate limiting may affect real-time data

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

### Adding New Job Sources
1. Create a new parser function in `server.js`
2. Add the source to the `fetchAllJobs()` function
3. Update the sources API endpoint
4. Test the implementation

### Improving Filters
1. Update the `filterManualQAJobs()` function
2. Add new keywords to allowed/excluded lists
3. Test with real job postings

## 📝 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- **Dou.ua** - Excellent job board for Ukrainian tech market
- **Work.ua** - Comprehensive job listings
- **Jobs.ua** - Ukrainian job search platform
- **Tailwind CSS** - Utility-first CSS framework
- **Cheerio** - Server-side HTML parsing
- **Axios** - HTTP client library

## 📞 Contact

Created with ❤️ for the Ukrainian QA community.

For questions or suggestions, please open an issue on GitHub.
