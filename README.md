# SupportPro – Tech Support & Helpdesk Management System

**Project ID:** `WD-SW-004`  
**Organization:** Data Alcott Systems (Internship Submission)  
**Tech Stack:** HTML5, CSS3, JavaScript (ES6+), Browser `LocalStorage`, Chart.js (with Canvas 2D fallback), Font Awesome, Google Fonts (`Inter`)

---

## 1. Overview
**SupportPro** is a responsive, frontend-only SaaS technical support and helpdesk platform designed for Administrators, Support Agents, and Customers. It provides end-to-end ticket CRUD management, SLA deadline tracking, critical ticket escalation, simulated real-time live chat, a searchable knowledge base with FAQs, customer & agent management, interactive analytics, 1–5 star CSAT feedback surveys, CSV/print-ready PDF reporting, and a built-in **AI Copilot** (`js/ai.js`).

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
├── DESIGN_SYSTEM.md    # 12-screen UI/UX design tokens & component specifications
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
| **Admin** | `admin@supportpro.io` | `Admin@123` | Full access to all 11 modules (Dashboard, Tickets, Chat, KB, AI Copilot, Customers, Agents, Analytics, Feedback, Reports, Settings/Backup) |
| **Agent** | `agent@supportpro.io` | `Agent@123` | Dashboard, Ticket Operations, Live Chat, Knowledge Base, AI Copilot, Customers, Analytics, Feedback, Reports, Settings |
| **Customer** | `customer@supportpro.io` | `Customer@123` | Customer Ticket View & Creation, Live Chat, Knowledge Base & FAQs, AI Copilot, Feedback Surveys, Settings |

---

## 5. Security Disclaimer
> **Important:** SupportPro's login and registration modules run entirely in the browser using `LocalStorage` for internship demonstration purposes. Client-side authentication is **not** production-grade security—real deployments must use server-side authentication, hashed passwords, HTTP-only cookies, and database persistence.  
> All dynamic UI rendering escapes or inserts user content via `textContent` and `document.createElement` (never raw `innerHTML` with untrusted input) to protect against basic XSS.

---

## 6. Deployment Instructions

### GitHub Repository Setup (`Dhanin12345/Tech-support-system`)
```bash
git init
git add .
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/Dhanin12345/Tech-support-system.git
git push -u origin main
```

To push future updates after editing files:
```bash
git add .
git commit -m "Update SupportPro features"
git push
```

### Deploy on GitHub Pages
1. Open your repository on GitHub: `https://github.com/Dhanin12345/Tech-support-system`
2. Go to **Settings → Pages** in the top repository menu.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
5. Wait 1–2 minutes for deployment, then open your live site at:
   - Login page: `https://dhanin12345.github.io/Tech-support-system/login.html`
   - Dashboard entry: `https://dhanin12345.github.io/Tech-support-system/index.html`

### Deploy on Netlify
1. Log in to [Netlify](https://app.netlify.com/).
2. Click **Add new site → Import an existing project** and select **GitHub → `Dhanin12345/Tech-support-system`** (or use **Deploy manually** by dragging and dropping the project folder).
3. Leave **Build command** empty and set **Publish directory** to `.` (root).
4. Click **Deploy site** and open `/login.html` on your generated `*.netlify.app` URL.
