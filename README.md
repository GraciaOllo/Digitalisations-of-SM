# Kôdo

Kôdo is a bilingual, multi-tenant support platform for every business registered on it. It helps companies organize operations, track finances, grow their customer base and discover new products and markets. Company profiles can also store optional RCCM, taxpayer ID and legal-form references for administrative follow-up; Kôdo does not issue official documents.

## Stack

- Backend: NestJS + MongoDB/Mongoose + JWT
- Frontend: React + Vite + TypeScript + Tailwind CSS
- State: Zustand
- i18n: i18next (FR / EN)
- API docs: Swagger

## Current modules

- ✅ Authentication + Multi-tenancy
- ✅ Roles & Permissions
- ✅ **Facturation (Invoicing)** — Quotes, Invoices, Credit Notes, Customers, auto-numbering, TVA calculation
- ✅ **CRM** — customer and sales follow-up
- ✅ **Operations** — internal process and operational performance tracking
- ✅ **Remote meetings** — company-internal scheduling and Kôdo-to-SME appointments with external video-call links
- ✅ **Inventory** — products and stock movements
- ✅ **HR & team management** — employees and responsibilities
- ✅ **Digital presence** — website and landing-page tools
- ✅ **Business support** — growth self-assessment, prioritized action plan, company-record references, productivity tools, quick-start guide and interactive ICT mini-courses
- ⏳ HR & Payroll
- ⏳ E-commerce

## Run

### 1. MongoDB
Run MongoDB locally or set `MONGODB_URI`.

### 2. Backend
```bash
cd backend
cp .env.example .env
npm install
npm run start:dev
```
- API: http://localhost:3000/api
- Swagger: http://localhost:3000/api/docs

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```
- Frontend: http://localhost:5173

## Billing routes

- `/billing` — list of documents
- `/billing/invoices/:id` — invoice detail
- `/billing/invoices/new` — create (placeholder)
- `/payment/not-found` — legacy placeholder for integrations; live invoice payments use an Orange Money / MTN MoMo simulation

## Notes

- Orange Money / MTN MoMo payments are currently **simulated**. The invoice page offers a provider and phone-number form, then marks the invoice as paid after confirmation; no real transfer or API credential is required.
- All data is scoped by `companyId` (multi-tenant).
- Interface is fully bilingual (FR/EN) and supports dark mode.

## Free deployment

Recommended free setup with Netlify:

1. Create a MongoDB Atlas free cluster and allow network access from `0.0.0.0/0` for the first deployment. Copy its connection string.
2. Push this repository to GitHub.
3. On Render, create a Web Service from the repository using `render.yaml`. Set `MONGODB_URI` and leave `FRONTEND_URL` temporarily empty. The API will be available at `https://<service>.onrender.com`.
4. On Netlify, import the repository. The included `netlify.toml` builds the `frontend` directory automatically. Set `VITE_API_URL` to `https://<service>.onrender.com/api` and deploy.
5. Set Render's `FRONTEND_URL` to the Netlify URL, then redeploy the API.

The public health check is `https://<service>.onrender.com/api/health`. Free Render services may sleep after inactivity, so the first request can take several seconds.

## Local development and CORS

In development, the API accepts HTTP requests from `localhost` and `127.0.0.1` on any port. In production, set `FRONTEND_URL` to the exact frontend origin (or a comma-separated list of origins), for example `https://your-app.netlify.app`. Restart the backend after changing this setting.

The SME support self-assessment and checklist are currently saved in the browser's local storage, scoped to the signed-in company on that device.

The support workspace also includes a Kôdo quick-start guide, a margin estimator, a weekly priority list and interactive ICT mini-courses. Learning progress is stored locally per company and device. WhatsApp assistance defaults to `+237 698 062 900`; set `VITE_SUPPORT_WHATSAPP_NUMBER` in the frontend environment to override it. Optionally configure `VITE_SUPPORT_EMAIL`, then rebuild and redeploy the frontend.

The **Meetings** workspace lets company managers plan internal meetings. The Kôdo platform administrator can additionally select any active registered company and schedule a support meeting with it. Any member of the selected company can add or replace the meeting’s HTTPS video-conference link from its meeting card. To create a link, start a meeting in Google Meet, Zoom or Teams, copy its invitation link, then choose **Add video link** in Kôdo and paste it. Kôdo stores the schedule and link but does not host video calls or send calendar invitations.

The **Kôdo admin space** is available to accounts with the `super_admin` role at `/admin` (also the landing dashboard for those accounts). It provides a platform-wide directory of non-deleted companies, contact and registration details, active-account and incomplete-record indicators, and shortcuts for contacting SMEs or scheduling support meetings. Platform administrators can edit company profiles, suspend/reactivate company access, and manage company-user roles and activation. Suspended companies are blocked at sign-in and on authenticated API requests; a suspension revokes refresh tokens and existing access sessions remain revoked after reactivation. Disabled or role-changed users must authenticate again. These admin endpoints are restricted to `super_admin`; they do not expose company invoices or other private operational records. Companies and users are deactivated rather than permanently deleted.
