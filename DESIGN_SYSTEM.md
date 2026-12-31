# SupportPro – UI/UX Design System & 12-Screen Specification

**Project ID:** `WD-SW-004` | **Company:** Data Alcott Systems | **Font:** `Inter`

---

## 1. Color Tokens
| Token | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| `--primary` | `#DC2626` | `#DC2626` | Primary CTAs, active nav, critical highlights |
| `--primary-hover` | `#B91C1C` | `#B91C1C` | Hover/active state for primary buttons |
| `--bg-primary-soft` | `#FEE2E2` | `rgba(220,38,38,0.18)` | Highlight pills, focus rings, active chat thread |
| `--bg-surface` | `#FFFFFF` | `#111827` | Cards, topbar, modals, data tables |
| `--bg-page` | `#F8FAFC` | `#0B1120` | Main application canvas background |
| `--text-main` | `#1E293B` | `#F1F5F9` | Primary headings and body copy |
| `--text-muted` | `#64748B` | `#94A3B8` | Labels, timestamps, breadcrumbs, helper text |
| `--border-color` | `#E2E8F0` | `#283548` | Card borders, table dividers, inputs |
| `--success` | `#16A34A` | `#16A34A` | Resolved badges, SLA met, online presence |
| `--warning` | `#F59E0B` | `#F59E0B` | Star ratings, SLA approaching, busy status |

---

## 2. Layout & Spacing Specs
- **Sidebar Width:** `250px` expanded (`78px` collapsed on desktop; slide-over drawer `< 920px`).
- **Top Navbar Height:** `72px` sticky header with Breadcrumbs, Global Search, Quick New Ticket CTA, Help (`?`), Theme Toggle, Notification Bell, and User Profile Menu.
- **Border Radius:** `12px` KPIs/filters/dialogs, `16px` surface cards, `8px` buttons/inputs, `999px` badges/pills.
- **Card Grid Gap:** `22px` (`1.375rem`) across dashboard, analytics, and card grids.

---

## 3. All 12 Implemented Screens
1. **Screen 01 – Login Page** (`login.html`): Split-screen layout, illustration, email/password, show/hide toggle, Remember Me, Forgot Password modal, Demo credentials.
2. **Screen 02 – Register Page** (`register.html`): Full name, email, phone number, company, role selector, password & confirmation, validation.
3. **Screen 03 – Admin Dashboard** (`index.html#view-dashboard`): Welcome banner, 9 KPI cards, Status & Priority charts, Recent Tickets, Recent Activities timeline, Agent Performance Overview.
4. **Screen 04 – Ticket Management** (`index.html#view-tickets`): Search & multi-filter bar, sortable responsive table, pagination controls, priority/status/SLA badges, View/Edit/Assign/Delete actions, Confirmation dialog.
5. **Screen 05 – Create / Edit Ticket Modal** (`#ticket-modal`): Subject, category, priority with SLA hours, status, customer, agent, SLA due date, description, and multi-file attachment UI.
6. **Screen 06 – Live Chat** (`index.html#view-chat`): Two-column layout, searchable threads, online/offline presence, company & ticket ref header, emoji tray, file attachment trigger, auto-replies.
7. **Screen 07 – Knowledge Base** (`index.html#view-knowledge`): Search & category filters, Popular badges, article cards with views & Helpful/Not Helpful buttons, reader modal, FAQ accordion.
8. **Screen 08 – Customer Management** (`index.html#view-customers`): Customer overview KPI cards, search, Add/Edit/Delete, Customer Profile modal with ticket history.
9. **Screen 09 – Agent Management** (`index.html#view-agents`): Agent cards with avatars, specializations, availability selector, assigned/resolved counts, and performance star rating.
10. **Screen 10 – Analytics** (`index.html#view-analytics`): Date range selector + 6 interactive Chart.js charts (with Canvas 2D fallback).
11. **Screen 11 – Feedback & Surveys** (`index.html#view-feedback`): 1–5 star rating submission, CSAT KPIs, 5-star distribution progress bars, rating filter, feedback history.
12. **Screen 12 – Reports & Settings** (`index.html#view-reports`, `index.html#view-settings`): Date-filtered Ticket/Agent/Customer/Resolution reports, CSV & Print-to-PDF export, Profile settings form, theme preferences, browser notification permission, simulated email log, AI Copilot engine config, and JSON backup/restore.
13. **AI Copilot Workspace & Embedded AI** (`index.html#view-ai`, `js/ai.js`): Dedicated AI workspace with prompt chips and conversational Q&A, plus **AI Auto-Triage**, **AI Summarize & Draft Reply**, and **AI Draft Reply** actions inside Tickets and Live Chat.
