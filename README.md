# MyCourses

A full-stack course management web application where **Teachers** create and manage courses and **Students** browse, enroll, and track their learning — all secured with Google Sign-In.

---

## 📸 Screenshots

| Login | Role Selection | Student Dashboard |
|-------|---------------|-------------------|
| Centered card with Google Sign-In | Two-card layout to pick your role | Stats banner + enrolled course list |
| ![login Page](frontend/assets/images/image.png) | ![Role Selection Page](frontend/assets/images/image-1.png) | ![Student Dashboard Page](frontend/assets/images/image-2.png) |

| Course Catalog | Teacher Dashboard | Create Course |
|----------------|-------------------|---------------|
| Module list with enroll/unenroll + search | Course management table with enrolled student viewer | Course creation by teacher |
| ![Course Catalog](frontend/assets/images/image-3.png) | ![Teacher Dashboard Page](frontend/assets/images/image-4.png) | ![Create Course Feature](frontend/assets/images/image-5.png) |

---

## ✨ Features

### 🔐 Authentication
- Google OAuth 2.0 login via Passport.js
- First-time users pick a role (Student or Teacher) — locked permanently
- Returning users are auto-routed to their correct dashboard
- Session stored securely in MongoDB via `connect-mongo`

### 🎓 Student
- Browse all available courses in the Catalog
- Enroll and unenroll with a confirm dialog
- View enrolled courses on the personal dashboard
- Stats: total enrolled, active courses, semesters
- Dark mode/Light mode Feature is available

### 👨‍🏫 Teacher
- Create, edit, and delete courses
- View all courses in a management table with student count badges
- Click any course to see the list of enrolled students with their profile photos
- Stats: total courses created, total students enrolled
- Dark mode/Light mode Feature is available

---

## 🏗️ Architecture

```
Browser  (HTML / CSS / Vanilla JS)
    │
    │  fetch() API calls
    ▼
Express.js Server (Node.js)
    │
    ├── /auth/*          Google OAuth 2.0 (Passport.js)
    ├── /api/role         First-time role assignment
    ├── /api/courses/*    Course CRUD (teacher-protected)
    └── /api/enroll/*     Enrollment (student-protected)
    │
    └── Mongoose ODM ──► MongoDB Atlas
```

---

## 📁 Folder Structure

```
Group01FinalProject/
│
├── backend/
│   ├── server.js                    # Express entry point
│   ├── config/
│   │   ├── db.js                    # MongoDB connection
│   │   └── passport.js              # Google OAuth strategy
│   ├── models/
│   │   ├── User.js                  # User schema (role: student/teacher)
│   │   ├── Course.js                # Course schema (teacherId ref)
│   │   └── Enrollment.js            # Enrollment schema (studentId + courseId)
│   ├── middleware/
│   │   └── authMiddleware.js        # isAuthenticated / isTeacher / isStudent
│   ├── controllers/
│   │   ├── authController.js        # getUser, logout, setRole
│   │   ├── courseController.js      # CRUD + studentCount aggregation
│   │   └── enrollController.js      # enroll, unenroll, getMyEnrollments
│   └── routes/
│       ├── authRoutes.js            # /auth/google, /auth/user, /auth/logout
│       ├── courseRoutes.js          # /api/courses (teacher-protected)
│       └── enrollRoutes.js          # /api/enroll (student-protected)
│
├── frontend/
│   ├── login.html                   # Google Sign-In page
│   ├── role-select.html             # First-time role selection
│   ├── student-dashboard.html       # Enrolled courses + stats
│   ├── teacher-dashboard.html       # Course management table
│   ├── catalog.html                 # Browse all courses
│   ├── css/
│   │   └── style.css                # All styles (warm minimal theme)
│   ├── assets/
│   │   └── images/                  # Includes all images required for README.md
│   └── js/
│       ├── login.js                 # Auth check + redirect by role
│       ├── role-select.js           # POST /api/role on first login
│       ├── student-dashboard.js     # Load enrolled courses + stats
│       ├── teacher-dashboard.js     # CRUD + view students panel
│       └── catalog.js               # Enroll/unenroll + search + confirm dialog
│
├── .gitignore
├── package.json
└── README.md
```

---

## 🗄️ Database Design

### Users
| Field | Type | Notes |
|-------|------|-------|
| googleId | String | Unique, from Google |
| email | String | Unique |
| name | String | Google display name |
| photo | String | Google profile photo URL |
| role | String | `student`, `teacher`, or `null` (first login) |

### Courses
| Field | Type | Notes |
|-------|------|-------|
| title | String | Required, max 120 chars |
| description | String | Required, max 500 chars |
| teacherId | ObjectId | Ref → User |
| teacherName | String | Denormalized for fast display |
| createdAt | Date | Auto |

### Enrollments
| Field | Type | Notes |
|-------|------|-------|
| studentId | ObjectId | Ref → User |
| courseId | ObjectId | Ref → Course |
| enrolledAt | Date | Auto |

> Unique compound index on `(studentId, courseId)` prevents duplicate enrollments.

---

## 🔄 API Reference

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/auth/google` | Redirect to Google login |
| GET | `/auth/google/callback` | OAuth callback — routes by role |
| GET | `/auth/user` | Return current session user |
| GET | `/auth/logout` | Destroy session |
| POST | `/auth/role` | Set role for first-time users |

### Courses (login required)
| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| GET | `/api/courses` | Any | All courses with student count |
| GET | `/api/courses/my` | Teacher | Teacher's own courses |
| GET | `/api/courses/:id/students` | Teacher | Students enrolled in a course |
| POST | `/api/courses` | Teacher | Create a course |
| PUT | `/api/courses/:id` | Teacher | Update a course |
| DELETE | `/api/courses/:id` | Teacher | Delete course + enrollments |

### Enrollments (student only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/enroll/my` | My enrolled courses |
| POST | `/api/enroll/:courseId` | Enroll in a course |
| DELETE | `/api/enroll/:courseId` | Unenroll from a course |

---

## ⚙️ Local Setup

### Prerequisites
- Node.js v18+
- A [MongoDB Atlas](https://cloud.mongodb.com) account
- A [Google Cloud Console](https://console.cloud.google.com) project

### 1. Clone the repo

```bash
git clone https://<username>:<acess_token>@us-south.git.cloud.ibm.com/23bcs050/Group01FinalProject.git
cd Group01FinalProject
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create your `.env` file

```env
PORT=3000
MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.mongodb.net/mycourses
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
SESSION_SECRET=a_long_random_string_at_least_32_chars
BASE_URL=http://localhost:3000
NODE_ENV=development
```

### 4. Google OAuth setup

1. Go to [https://console.cloud.google.com](https://console.cloud.google.com)
2. Create a project → **APIs & Services → Credentials**
3. Create **OAuth Client ID** → Web Application
4. Add Authorized Redirect URI: `http://localhost:3000/auth/google/callback`
5. Copy Client ID and Secret into `.env`

### 5. Run the server

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## 🔁 User Flow

```
Open app
  └── Not logged in? → login.html
        └── Click "Continue with Google"
              └── First time? → role-select.html
                    ├── Choose Student → student-dashboard.html
                    └── Choose Teacher → teacher-dashboard.html
              └── Returning user → auto-redirect by role
```

### Student flow
1. Sign in → select Student (first time only)
2. Dashboard shows enrolled courses and stats
3. Go to Catalog → browse all courses
4. Click **Enroll** → course appears on dashboard
5. Click **Unenroll** → confirm dialog → removed from list

### Teacher flow
1. Sign in → select Teacher (first time only)
2. Dashboard shows course management table
3. Click **+ New Course** → fill title and description → save
4. Click **Students** on any row → side panel shows enrolled students with photos
5. Click **Edit** or **Delete** to manage courses

---

## 🌐 IBM Cloud Deployment

```bash
# Login
ibmcloud login
ibmcloud target --cf

# Set environment variables
ibmcloud cf set-env Group01FinalProject MONGODB_URI "your_atlas_uri"
ibmcloud cf set-env Group01FinalProject GOOGLE_CLIENT_ID "your_id"
ibmcloud cf set-env Group01FinalProject GOOGLE_CLIENT_SECRET "your_secret"
ibmcloud cf set-env Group01FinalProject SESSION_SECRET "your_secret"
ibmcloud cf set-env Group01FinalProject BASE_URL "https://your-app.mybluemix.net"
ibmcloud cf set-env Group01FinalProject NODE_ENV "production"

# Deploy
ibmcloud cf push Group01FinalProject
```

Then add `https://your-app.mybluemix.net/auth/google/callback` to your Google Console authorized redirect URIs.

`manifest.yml`:
```yaml
applications:
  - name: Group01FinalProject
    memory: 256M
    instances: 1
    buildpack: nodejs_buildpack
```

---

## 👥 Team — Group 01

| Member | Role | Branch |
|--------|------|--------|
| 23BCS050 | DevOps & Repository Setup | `feature/devops-setup` |
| 23BCS071 | Backend API | `feature/backend-api` |
| 23BCS026 | Frontend UI | `feature/frontend-ui` |
| 23BCS129 | Integration & Testing | `feature/integration-testing` |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose ODM |
| Authentication | Google OAuth 2.0, Passport.js |
| Sessions | express-session, connect-mongo |
| Deployment | IBM Cloud (Cloud Foundry) |

---

## 📚 References

- [Passport.js Google Strategy](http://www.passportjs.org/packages/passport-google-oauth20/)
- [Mongoose Documentation](https://mongoosejs.com/docs/)
- [IBM Cloud CF Docs](https://cloud.ibm.com/docs/cloud-foundry-public)
- [Google OAuth 2.0](https://developers.google.com/identity/protocols/oauth2)
- [MongoDB Atlas](https://www.mongodb.com/atlas)