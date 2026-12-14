# HRM System — Frontend Web App (`hr-frontend`)

Modern, bilingual (**English / Khmer**) web application for the **Human Resource Management System (HRM System)**, built with **Next.js 16 (App Router + Turbopack)**, **React 19**, **TypeScript**, and **Tailwind CSS 4**.

> **Companion Backend API Repository:** [VibolSen/hr-backend](https://github.com/VibolSen/hr-backend)

---

## Key Features

- **Bilingual English (`en`) / Khmer (`km`):** Instant language switching with `Noto Sans Khmer` + `Geist` typography, persisted across `localStorage`, cookies, and the backend user profile (`users.locale`).
- **Enterprise Navigation Shell:**
  - Collapsible icon-rail **Main Sidebar** (5 bilingual module groups, persisted in `localStorage`).
  - Reusable collapsible icon-rail **In-Page Sub-Sidebar** (`SubSidebarLayout`) across 14 multi-section modules.
  - Glassmorphic **Top Header** with live Notifications popover, EN/ខ្មែរ switcher, Light/Dark theme toggle, and User Profile dropdown displaying the user's MinIO avatar.
- **Account & Settings (`/settings`):** Full self-service Profile CRUD, MinIO avatar photo upload & removal, emergency contacts CRUD, Language/Theme/Regional preferences, Password change, TOTP MFA setup/disable, and Active Login Sessions revocation.
- **Full HRM Modules (28 Routes):**
  - ESS Dashboard, Manager Portal (MSS), HR Help Desk & Knowledge Base
  - Organization & Org Chart, Employees Directory & Custom Fields/CSV Import, Onboarding & Offboarding, Documents & E-Sign
  - Leave & Calendar, Attendance & Geo-Fencing/Shifts/Overtime/Timesheets, Payroll, Benefits & Expenses
  - Recruitment & ATS Kanban Pipeline, Performance & OKRs/9-Box, Learning & Development, Employee Engagement & Anonymous Surveys
  - HR Analytics & Recharts, Compliance & GDPR, Integrations & MCP, Audit Logs, RBAC Roles & Permissions, and floating Bilingual AI Assistant.

---

## Tech Stack

- **Framework:** Next.js 16.5.1 (App Router, Turbopack, `cacheComponents: true`)
- **UI & Visualization:** React 19.3, TypeScript, Tailwind CSS 4.3, `motion`, `recharts`, `react-icons`
- **PWA & Branding:** Custom `HR.svg` brand icon, `app/icon.svg` favicon, `public/manifest.json`

---

## Quick Start

### 1. Start the Backend API First

Follow the setup instructions in [VibolSen/hr-backend](https://github.com/VibolSen/hr-backend) so the Laravel API is running at `http://127.0.0.1:8000`.

### 2. Configure Environment

Create `.env.local` in `hr-frontend/`:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
```

### 3. Install & Run

```bash
npm install

# Development server
npm run dev -- -p 3005

# OR Production build & start
npm run build
npx next start -p 3005
```

Open **http://localhost:3005** in your browser.

---

## Seeded Demo Accounts

All demo accounts use password **`password123`** (seeded by [VibolSen/hr-backend](https://github.com/VibolSen/hr-backend)):

| Role | Email | Default Locale |
|---|---|---|
| Super Admin | `admin@hrm.local` | `en` |
| HR Admin | `hr@hrm.local` | `km` |
| Manager | `manager@hrm.local` | `en` |
| Employee | `employee@hrm.local` | `km` |

---

## Quality Checks

```bash
npm run lint          # ESLint (0 errors, 0 warnings)
npx tsc --noEmit      # Strict TypeScript check
npm run build         # Next.js 16 production build (28/28 routes)
```

---

## Related Repository

- **Backend REST API (Laravel 13):** [https://github.com/VibolSen/hr-backend](https://github.com/VibolSen/hr-backend)
