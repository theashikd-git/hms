# HMS: Hospital Management System

![Java](https://img.shields.io/badge/Java-21-orange?logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.3.4-6DB33F?logo=springboot&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)

A modular hospital management system for front-desk registration, appointment booking, OPD and diagnostics billing, and admin/reporting. Java/Spring Boot backend, React/TypeScript frontend.

---

## Modules and Features

### Registration
Register new patients, search existing patients by contact number, edit patient details (demographics, address, contact person, age).

### Appointment
- Doctor directory with search/filter
- Doctor Setup: availability schedules, per-slot duration
- Booking screen with a live slot grid, contact-number auto-search for returning patients
- Daily Summary: today's booked appointments, confirmation
- Appointment Report and Schedule Summary

### OPD (Outpatient Billing)
- Patient Info entry with service line items
- Cash Register: open, close, cash count
- A4 invoice printing (matches physical bill layout)
- Refund requests
- Daily Summary of all bills for the day

### Diagnostic & Imaging
Same billing workflow as OPD (Patient Info, Cash Register, A4 invoice, refunds, Daily Summary), scoped to diagnostic tests instead of OPD services.

### Billing & Account
- Cash handover receiving, across OPD and Diagnostics
- Date-range billing reports, filterable by staff username
- Refund approvals for both OPD and Diagnostics in one screen

### Admin
Users (create/edit/reset password), Departments, Doctors, Diagnostic Tests catalog, and the system-wide Activity Log. Every list is sorted by an ascending sequential ID.

### Information
Static reference/info screen.

## Tech Stack

**Backend**
- Java 21, Spring Boot 3.3.4
- PostgreSQL 16, Flyway (versioned migrations)
- Spring Security with JWT access and refresh tokens

**Frontend**
- React 18, TypeScript, Vite
- TanStack Query v5 for data fetching and caching
- Zustand for auth/session state
- Tailwind CSS
- react-router-dom v6

## Architecture

Modular monolith: one Java package and one PostgreSQL schema per bounded context.

| Package | Schema | Owns |
|---|---|---|
| `identity` | `identity` | Users, roles, permissions, authentication |
| `patient` | `patient` | Patient registration records |
| `scheduling` | `scheduling` | Doctors, specialties, availability, appointments |
| `workforce` | `workforce` | Departments, employees |
| `billing` | `billing` | OPD billing, cash registers, refunds |
| `diagnostics` | `diagnostics` | Diagnostic tests, diagnostics billing |
| `audit` | `audit` | Cross-module activity log |
| `platform` | none | Health check endpoint |
| `shared` | `shared` | Cross-cutting utilities |

Within each package: `entity` (JPA/DB mapping), `repository` (data access), `service` (business logic), `dto` (API request/response shapes), `web` (REST controllers).

Every entity with a human-facing identifier (patients, users, doctors, departments, tests) follows the same pattern: a UUID primary key for internal references, plus a separate ascending sequential number (via a dedicated Postgres sequence) for display.

## Roles and Permissions

| Role | Access |
|---|---|
| **ADMIN** | Everything, including the Admin module itself. |
| **FRONT_DESK** | Registration, OPD billing, Diagnostics billing. |
| **CALL_CENTER** | Appointment booking, plus inline patient lookup/creation for new callers. |
| **RECEPTIONIST** | Same coverage as Front Desk. Kept active for existing accounts; not offered when creating new users. |

`DOCTOR`, `NURSE`, and `SUPER_ADMIN` still exist in the schema but are deactivated; no current login uses them.

## API

All endpoints are served under `/api/v1`, as JSON over HTTPS. The frontend authenticates with a JWT bearer token (`Authorization: Bearer <token>`), obtained at login and silently refreshed on expiry.

Example: `GET /api/v1/identity/users` (handled by `UserController`), returns a list of `UserSummary` DTOs.

Swagger UI is available at `/swagger-ui.html` while the backend is running.

## Getting Started

### Prerequisites
- Java 21
- Node.js 18+
- PostgreSQL 16

### Database

```sql
CREATE DATABASE hms;
CREATE USER hms WITH PASSWORD 'hms';
GRANT ALL PRIVILEGES ON DATABASE hms TO hms;
```

Flyway runs all migrations automatically on backend startup. No manual schema setup needed.

### Backend

```
cd hms-backend
mvn spring-boot:run
```

Runs on `http://localhost:8081` by default (port 8080 is commonly reserved on Windows). Override with `-Dserver.port=NNNN`.

| Environment variable | Default |
|---|---|
| `HMS_DB_URL` | `jdbc:postgresql://localhost:5432/hms` |
| `HMS_DB_USER` | `hms` |
| `HMS_DB_PASSWORD` | `hms` |
| `HMS_JWT_SECRET` | dev placeholder; set a real one outside local dev |
| `HMS_JWT_ACCESS_TTL` | `PT15M` |
| `HMS_JWT_REFRESH_TTL` | `P7D` |
| `HMS_CORS_ORIGINS` | `http://localhost:5173` plus ngrok free-tier domains |

### Frontend

```
cd hms-frontend
npm install
npm run dev
```

Runs on `http://localhost:5173`, calling the backend at `/api/v1`.

## Database Migrations

Schema changes live in `hms-backend/src/main/resources/db/migration` as sequentially numbered Flyway scripts (currently at V31). Applied migrations are never edited or renamed; every schema change is a new, next-numbered file.

## Project Structure

```
hms/
├── hms-backend/
│   └── src/main/java/com/hospital/hms/
│       ├── identity/       ├── patient/      ├── scheduling/
│       ├── workforce/      ├── billing/      ├── diagnostics/
│       ├── audit/          ├── platform/     └── shared/
│       (each package: entity / repository / service / dto / web)
├── hms-frontend/
│   └── src/
│       ├── pages/{admin,appointment,billing,diagnostics,opd,registration,audit,core}/
│       ├── components/     ├── api/          ├── lib/
│       └── store/
```
