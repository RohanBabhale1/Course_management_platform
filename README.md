# MyCourses

Course management with Google sign-in, student enrollment, verified teachers, and administrator oversight.

## Run locally

Requires **Node.js 20.19+**, MongoDB Atlas (or a MongoDB replica set), and Google OAuth credentials. Transactions require a replica set; a standalone MongoDB instance is not supported.

```powershell
npm ci
# Copy .env.example to .env only if you do not already have .env.
npm run dev
```

Open http://localhost:3000. `npm start` runs without automatic reload. The server waits for MongoDB before listening; `/health` reports database readiness.

Configure these variables in `.env`:

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | Connection string with the intended database name, e.g. `/mycourses` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth web client credentials |
| `SESSION_SECRET` | Random secret of at least 32 characters |
| `BASE_URL` | Exact application origin, e.g. `http://localhost:3000`, without trailing slash |
| `ADMIN_EMAIL` | Owner email; defaults to `babhale.rohan6@gmail.com` |
| `PORT` | Optional; defaults to 3000 |
| `NODE_ENV` | `development` locally, `production` behind HTTPS |

Register `http://localhost:3000/auth/google/callback` as a Google OAuth authorized redirect URI. For production, use the HTTPS application origin instead. Production assumes one trusted reverse proxy and uses secure session cookies. Allow your server's IP in Atlas Network Access. Never commit `.env`.

## Complete workflow

1. Express serves the static frontend and the JSON API from the same origin. There is no frontend build or separate frontend server.
2. Google OAuth verifies the user's email. Passport stores the user ID in a MongoDB-backed session and loads the current user on every request.
3. The configured owner signs in with Google and receives the `admin` role, opening `/admin.html`. No password-based or demo administrator login exists. If already signed in before configuration, sign out and sign back in.
4. New users choose Student or Apply to Teach. Student selection grants student access immediately and does not offer teacher registration later. Student dashboards have no teacher application link, and ordinary students cannot open or submit applications directly. Selecting Teacher opens an application, not teacher access.
5. An applicant provides an institution, qualifications/experience, and an HTTPS credential or professional profile link. Submission makes them a student with a pending teacher application, so they can keep learning.
6. The administrator filters pending applications, checks the submitted evidence, and approves or rejects with a mandatory review note. Verification is **manual**; the application does not independently validate credentials, send verification emails, or promise a review time.
7. Approved teachers create, edit, and delete their own courses and view/remove enrolled students. Returning pending/rejected applicants are directed to their application status after login. Rejected applicants see the feedback and can reapply.
8. Students browse courses, enroll once per course, and unenroll. Their dashboard shows enrolled courses.
9. The administrator can manage every course and its enrollments, revoke teacher permissions, delete users, and inspect recent administrative activity.

Existing self-assigned teachers without an approved application become students at server startup and must apply. Their courses are preserved and remain visible; the administrator can manage them. Revocation also preserves courses, removes teaching permissions, and allows reapplication. Changes to permissions apply to subsequent requests, including existing sessions.

## Administration

Sign in as **babhale.rohan6@gmail.com** to access `/admin.html` (unless `ADMIN_EMAIL` is changed).

- Review pending applications with supporting details and evidence links.
- Approve, reject, or revoke teaching access with a recorded reason.
- Open **Manage all courses** to create, edit, delete, or inspect any course and remove enrollments.
- Delete users with confirmation. Their courses and related enrollments are removed atomically. Existing sessions become invalid and future sign-in is blocked.
- View the latest 100 administrative audit entries. User lists are paginated in groups of 50.

Deletion retains an identity tombstone (email, Google ID, deletion timestamp) to prevent automatic account recreation; profile details and application contents are cleared. It is not complete personal-data erasure. Administrator accounts cannot be deleted or demoted through this interface. Additional administrator assignment is intentionally not exposed as a public endpoint.

## Demo data

```powershell
npm run seed:demo
```

Adds six clearly fictional `@example.com` users: two approved teachers, three students, and one pending teacher applicant; four `[Demo]` courses; and five enrollments. All demo users have `isDemo: true` and cannot authenticate. Use your real Google account to explore the course catalog or admin dashboard.

The seed uses stable identities and upserts, so reruns do not duplicate records or overwrite application decisions. It never clears the database or resurrects deleted users. Rerunning may recreate deleted demo courses/enrollments for active demo users. It writes to the database selected by `MONGODB_URI`.

## API

| Method | Endpoint | Access |
| --- | --- | --- |
| GET | `/auth/google`, `/auth/google/callback` | Google OAuth |
| GET | `/auth/user` | Current user |
| POST | `/auth/logout` | End session |
| POST | `/auth/role` | New user; student only |
| POST | `/api/teacher-application` | Signed-in eligible applicant |
| GET | `/api/admin/users?page=1&status=pending` | Admin; status filter optional |
| PATCH | `/api/admin/users/:id/teacher` | Admin; `{ decision: "approve"/"reject"/"revoke", note }` |
| DELETE | `/api/admin/users/:id` | Admin |
| GET | `/api/admin/audit` | Admin |
| GET | `/api/courses` | Signed in |
| GET | `/api/courses/my` | Approved teacher's courses; all courses for admin |
| POST | `/api/courses` | Approved teacher or admin |
| PUT, DELETE | `/api/courses/:id` | Owning approved teacher or admin |
| GET | `/api/courses/:id/students` | Owning approved teacher or admin |
| DELETE | `/api/courses/:id/students/:studentId` | Owning approved teacher or admin |
| GET | `/api/enroll/my` | Student |
| POST, DELETE | `/api/enroll/:courseId` | Student |
| GET | `/health` | Readiness |

Mutating requests require an `Origin` header matching `BASE_URL`; browser fetch sends this automatically. OAuth uses session-backed state validation. Cookies are HTTP-only and SameSite=Lax. Input sizes, resource IDs, course fields, and teacher application fields are validated. Administrative changes and cascading deletion use transactions and audit records. Course counts use aggregation instead of one query per course.

## Tests

```powershell
npm test
```

Node's test runner and Supertest exercise real Express sessions, OAuth verification logic, role escalation prevention, application approval/rejection/revocation, ownership, admin protection, deletion cleanup, origin checks, and demo seed repeatability. Tests use a separate temporary MongoDB replica set, never the configured Atlas database. The first run downloads a MongoDB binary and can take several minutes. Tests do not perform an interactive Google login.

## Source map

- `backend/server.js`: startup validation, session middleware, HTTP routes, shutdown.
- `backend/config/passport.js`: verified Google identity and owner administrator bootstrap.
- `backend/models/`: users/applications, courses, enrollments, audit trail.
- `backend/middleware/`: authentication, authorization, origin and input guards.
- `backend/routes/`: auth, teacher applications, administration, courses, enrollment.
- `backend/controllers/`: authentication, course and enrollment operations.
- `frontend/`: login, role selection, application form, student/teacher dashboards, catalog, administration.
- `scripts/seed-demo.js`: repeatable fictional demo data.
- `test/workflow.test.js`: isolated integration coverage.
