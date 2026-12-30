# SupportPro – Tech Support & Helpdesk Management System

**Project ID:** `WD-SW-004`  
**Organization:** Data Alcott Systems (Internship Submission)  
**Tech Stack:** HTML5, CSS3, JavaScript (ES6+), Browser `LocalStorage`, Chart.js (with Canvas 2D fallback), Font Awesome, Google Fonts (`Inter`)

---

## 1. Overview
**SupportPro** is a responsive, frontend-only SaaS technical support and helpdesk platform designed for Administrators, Support Agents, and Customers. It provides end-to-end ticket CRUD management, SLA deadline tracking, critical ticket escalation, simulated real-time live chat, a searchable knowledge base with FAQs, customer & agent management, interactive analytics, 1–5 star CSAT feedback surveys, and CSV/print-ready PDF reporting.

---

## 2. Folder Structure
```text
SupportPro/
├── index.html          # Main SPA dashboard & all operational modules
├── login.html          # Role-based sign-in page with demo credentials
├── register.html       # Account registration page
├── css/
│   ├── style.css       # Core design tokens, light/dark themes, layout & components
│   ├── responsive.css  # Desktop, laptop, tablet, and mobile breakpoints
│   └── auth.css        # Login and registration page styling
├── js/
│   ├── app.js          # Core state, LocalStorage persistence, theme, XSS-safe DOM helpers
│   ├── auth.js         # Client-side auth demo, validation, remember-me, logout
│   ├── dashboard.js    # KPIs, charts, recent tickets, activities, agent overview
│   ├── tickets.js      # Ticket CRUD, filters, search, sorting, SLA & escalation
│   ├── chat.js         # Live chat threads, presence, unread badges, auto-replies
│   ├── knowledge.js    # KB articles CRUD, search, views/likes, FAQs
│   ├── customers.js    # Customer directory CRUD & ticket history viewer
│   ├── agents.js       # Agent roster, specializations, availability & resolution rates
│   ├── analytics.js    # Interactive Chart.js analytics & metrics calculation
│   ├── feedback.js     # 1–5 star CSAT surveys & feedback history
│   ├── reports.js      # Date-filtered reports, CSV export & print-to-PDF
│   └── ai.js           # AI Copilot: auto-triage, ticket summaries, chat drafts & Q&A
├── assets/
│   ├── icons/logo.svg
│   └── images/support-hero.svg
├── README.md
└── PROJECT_REPORT.md
```

---

## 3. Setup & Local Run Instructions
No build tools, package managers, or backend servers are required.

1. **Clone or download** this repository to your local machine.
2. Open the folder in **Visual Studio Code**.
3. Run via either:
   - **VS Code Live Server:** Right-click `login.html` or `index.html` → *Open with Live Server*.
   - **Python HTTP Server:**
     ```bash
     python -m http.server 8080
     ```
     Then open `http://localhost:8080/login.html`.
   - **Direct File Open:** Double-click `login.html` in your file explorer (all scripts use standard `<script defer>` so `file://` works cleanly).

---

## 4. Demo Login Credentials
| Role | Email | Password | Portal Capabilities |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@supportpro.io` | `Admin@123` | Full access to all 10 modules (Dashboard, Tickets, Chat, KB, Customers, Agents, Analytics, Feedback, Reports, Settings/Backup) |
| **Agent** | `agent@supportpro.io` | `Agent@123` | Dashboard, Ticket Operations, Live Chat, Knowledge Base, Customers, Analytics, Feedback, Reports, Settings |
| **Customer** | `customer@supportpro.io` | `Customer@123` | Customer Ticket View & Creation, Live Chat, Knowledge Base & FAQs, Feedback Surveys, Settings |

---

## 5. Security Disclaimer
> **Important:** SupportPro's login and registration modules run entirely in the browser using `LocalStorage` for internship demonstration purposes. Client-side authentication is **not** production-grade security—real deployments must use server-side authentication, hashed passwords, HTTP-only cookies, and database persistence.  
> All dynamic UI rendering escapes or inserts user content via `textContent` and `document.createElement` (never raw `innerHTML` with untrusted input) to protect against basic XSS.

---

## 6. Deployment Instructions

### GitHub Repository Preparation
```bash
git init
git add .
git commit -m "Initial commit: SupportPro Tech Support System (WD-SW-004)"
git branch -M main
git remote add origin https://github.com/<your-username>/SupportPro.git
git push -u origin main
```

### Deploy on GitHub Pages
1. Push the repository to GitHub.
2. Go to **Repository Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**.
4. Choose branch `main` and folder `/ (root)`, then click **Save**.
5. Access your live site at `https://<your-username>.github.io/SupportPro/login.html`.

### Deploy on Netlify
1. Log in to [Netlify](https://app.netlify.com/).
2. Click **Add new site → Deploy manually** (drag and drop the project folder) or **Import an existing project** from GitHub.
3. Leave build command empty and set publish directory to `.` (root).
4. Click **Deploy site**.
