# Job Board

A job board for East Africa University (Galkaio). The Public Relations Officer (admin) and employers post jobs with a closing date, and job seekers browse jobs and apply with a message and a CV link.

Built with **React, Vite, TailwindCSS, Node.js (Express) and PostgreSQL (Neon)**.

![Job Board Screenshot](./screenshot.png)

## Tech Stack

React • Vite • TailwindCSS • Node.js / Express API • PostgreSQL (Neon) • Vercel

## Features

- Three roles: Admin (PR Officer), Employer, Job seeker
- Post jobs with a closing date; close or reopen a job at any time
- Closed jobs and jobs past their closing date stop accepting applications
- Apply with a message and a CV link (Google Drive, Dropbox, …)
- Employers review applicants and accept or reject them
- Admin dashboard: users list, deactivate accounts, all jobs, site totals
- Passwords hashed with bcrypt; login kept in a secure httpOnly cookie
- Lists refresh every 30 seconds
- Responsive UI

Live demo: https://job-board-snowy-six.vercel.app/login

## Database

Three tables: `profiles`, `jobs`, `applications`. The full schema is in [`db/schema.sql`](./db/schema.sql). Run it once in the Neon SQL Editor.

The first account that registers becomes the **admin**.

## Run Locally

```bash
git clone https://github.com/abdsaed012/job-board.git
cd job-board
npm install
cp .env.example .env      # then put your DATABASE_URL and JWT_SECRET in .env
npm run api               # starts the API on http://localhost:3001
npm run dev               # starts the website (in a second terminal)
```

## Deploy (Vercel)

Add two Environment Variables in Vercel (Production and Preview):

- `DATABASE_URL`: the Neon pooled connection string (starts with `postgresql://`)
- `JWT_SECRET`: any long random text

The React app and the `/api` functions deploy together.
