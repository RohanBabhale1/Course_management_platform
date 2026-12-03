# MyCourses

MyCourses is a full-stack course management platform that connects students with approved teachers. It brings course discovery, enrollment, teaching, and administration into one application with Google sign-in and role-based access.

## Key Features

- **Google sign-in:** Account authentication with persistent sessions.
- **Course catalog:** Browse available courses and view their descriptions and instructors.
- **Student dashboard:** View enrolled courses and manage enrollments.
- **Teacher dashboard:** Create, edit, and delete courses, view enrolled students, and manage course enrollment.
- **Teacher verification:** Review qualifications and supporting evidence before granting teaching permissions.
- **Administration:** Manage users, oversee courses, review teacher applications, and track administrative activity.
- **Theme options:** Light and dark modes on student and teacher dashboards.

## User Roles

| Role | Capabilities |
| --- | --- |
| Student | Browse the catalog, enroll in courses, unenroll, and view enrolled courses. |
| Approved teacher | Manage their own courses and the students enrolled in them. |
| Administrator | Oversee users and all courses, approve or reject teacher applications, revoke teaching access, and review activity logs. |

## Project Workflow

1. Users sign in with Google.
2. New users choose to join as a student or apply to teach.
3. Students receive access to the catalog and enrollment features. Teacher applications are not offered through the ordinary student interface.
4. Teacher applicants submit their institution, qualifications, and a credential or professional profile link. They can use student features while awaiting review.
5. An administrator manually reviews the evidence and records an approval or rejection with feedback.
6. Approved teachers gain course management access. Rejected applicants can review feedback and reapply.
7. Administrators oversee accounts, courses, enrollments, and teacher permissions.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | Google OAuth 2.0, Passport.js |
| Sessions | express-session, connect-mongo |
| Testing | Node.js test runner, Supertest, MongoDB Memory Server |

## Architecture

A single Express application serves the frontend and backend API. MongoDB stores users, teacher applications, courses, enrollments, sessions, and administrative activity records.

Access checks are enforced on the server. Teachers manage their own courses, while administrators oversee the platform. Input validation, session protection, and transactional deletion help maintain data consistency and protect account access.

## Demo and Testing Support

The project includes fictional demo users, sample courses, enrollments, and a pending teacher application to demonstrate its workflows. Demo accounts cannot sign in.

Integration tests cover authentication, role restrictions, teacher approval, course ownership, enrollment management, account deletion, and demo-data consistency.
