# MyCourses

MyCourses is a full-stack course management platform with Google sign-in, course discovery, student enrollment, teacher verification, and administration.

## Project Overview

- **Students** browse courses, enroll or unenroll, and view their enrolled courses.
- **Teachers** submit qualifications and supporting evidence for manual administrator review. Approved teachers manage their own courses and enrollments.
- **Administrators** manage users and all courses, review teacher applications, revoke teaching permissions, and inspect activity logs.

Ordinary student accounts cannot access teacher registration. Teacher applicants can use student features while awaiting a decision.

The frontend uses HTML, CSS, and JavaScript. One Node.js/Express server serves the frontend and API. MongoDB stores application data and sessions, Mongoose handles database access, and Passport.js integrates Google OAuth.

## Requirements

- Node.js **20.19+** and npm.
- Git.
- MongoDB Atlas or a MongoDB replica set. Standalone MongoDB does not support the transactions used by this project.
- A database user and network access for the machine running the server.
- A Google Cloud project with an OAuth web application client.
- A Google account designated as administrator through environment configuration.
- For deployment: a Git repository and a host supporting Node.js web services.

## Setup Guide

### 1. Clone and install

```bash
git clone <your-repository-url>
cd Course_management_platform
npm ci
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and replace the example values. On PowerShell:

```powershell
Copy-Item .env.example .env
```

If `.env` already exists, edit it instead of overwriting it.

| Variable | Required configuration |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string including a database name, such as `/mycourses` |
| `GOOGLE_CLIENT_ID` | Google OAuth web client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth web client secret |
| `SESSION_SECRET` | Random secret of at least 32 characters |
| `ADMIN_EMAIL` | Your designated administrator's Google account email |
| `BASE_URL` | `http://localhost:3000` locally, without a trailing slash |
| `NODE_ENV` | `development` locally |
| `PORT` | `3000` locally, or another available port |

Set `ADMIN_EMAIL` explicitly for your installation. Keep `.env` private.

Generate a session secret with:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

### 3. Configure database access and Google sign-in

1. Create a MongoDB Atlas database user and allow your current IP address in Network Access.
2. Set `MONGODB_URI` using the cluster connection string. Replace credential placeholders and URL-encode special characters in the password.
3. Configure the Google OAuth consent screen and create a client of type **Web application**.
4. Add `http://localhost:3000/auth/google/callback` as an authorized redirect URI.
5. Add the client credentials to `.env`. When the consent screen is in testing mode, add the intended test accounts as test users.

The callback origin must match `BASE_URL`. Update both when changing the local port.

### 4. Run the application

```bash
npm run dev
```

Open **http://localhost:3000**. Use `npm start` to run without automatic reload.

The server connects to MongoDB before listening. `/health` returns `200` when the database is ready. The configured administrator receives admin access after Google sign-in.

### Optional demo data and tests

```bash
npm run seed:demo
npm test
```

Demo seeding adds fictional users, courses, enrollments, and a pending teacher application to the configured database. Demo accounts cannot sign in. Seeding is optional and is not part of deployment.

Tests use an isolated temporary MongoDB replica set. The first run downloads a MongoDB binary and may take several minutes.

## Deployment Instructions

Deploy the app as one **Node.js Web Service** on Render, with MongoDB Atlas for storage. Express serves the frontend, so it needs no separate build. See [Render's Express deployment guide](https://render.com/docs/deploy-node-express-app).

### 1. Connect the repository

Push the project to GitHub. In Render, choose **New > Web Service** and connect the repository and intended branch.

| Setting | Value |
| --- | --- |
| Language | Node |
| Root directory | Repository root |
| Build command | `npm ci --omit=dev` |
| Start command | `npm start` |
| Health check path | `/health` |

Select a supported Node.js version meeting the project's minimum requirement. Let Render provide the listening port through `PORT`.

### 2. Configure production variables

Set the following in the service's environment settings:

- `MONGODB_URI`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `SESSION_SECRET`: generate a new production secret.
- `ADMIN_EMAIL`: your intended administrator account.
- `NODE_ENV=production`
- `BASE_URL=https://<your-service>.onrender.com`: use the actual service URL without a trailing slash.

Configure these before the first successful startup. Do not upload `.env` or run demo seeding in the build or start command.

### 3. Connect MongoDB and Google OAuth

Allow the service's outbound IP ranges in MongoDB Atlas Network Access. Find them under the service's **Connect > Outbound** menu; see [Render's outbound IP documentation](https://render.com/docs/outbound-ip-addresses).

Add this production callback to the Google OAuth client:

```text
https://<your-service>.onrender.com/auth/google/callback
```

For a custom domain, use its HTTPS origin in both `BASE_URL` and the callback. Configure the Google consent screen's audience or test users for the people who will use the app.

### 4. Verify the deployment

- Confirm `/health` returns `200` with `ready: true`.
- Verify Google sign-in and dashboard routing.
- Check administrator access, student enrollment, and teacher application review.

Production requires HTTPS for secure session cookies. The app is configured for one trusted reverse proxy and stores sessions in MongoDB, so no persistent application disk is needed.
