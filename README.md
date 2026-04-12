# Special Education Plan Management System

A role-based full-stack web application developed to manage special education workflows, including student enrollment, IEP plans, activities, meetings, and payment management.

---

## Project Overview

The Special Education Plan Management System was developed for a special education institution to help administrators, teachers, and parents collaborate on a shared platform to manage student-related educational processes.

### Main Functional Modules

- Student Profile and Enrollment Management
- IEP Plan Management
- Activity and Assignment Management
- Meeting and Action Management



### User Roles

| Role | Responsibilities |
|------|-----------------|
| `ADMIN` | Manages users, student records, payment approvals, and permanent deletions |
| `TEACHER` | Creates IEP plans, activities, assignments, and meetings |
| `PARENT` | Views child records, assignments, meetings, progress, and submits payments |

---

## Team

**Group:** SE45 - AF (SE3040)

| Student ID | Name | Module |
|------------|------|--------|
| IT23541948 | H.P. Hewagamage | Activity and Assignment Management |
| IT23608986 | B.N. Nethmini | IEP Plan Management |
| IT23567610 | K.S.D. Kumarasinghe | Meeting and Action Management |
| IT23568150 | M.M.P.J. Ariyabandu | Student Profile and Enrollment Management |

---

## Live URLs

- **Frontend:** `https://special-education-plan-management.vercel.app/`
- **Backend:** `https://special-education-backend.onrender.com/`

## Repository URL

`https://github.com/Hphewa/special-education-plan-management.git`

---

## Technology Stack

### Frontend

| Technology | Version | Purpose |
|------------|---------|---------|
| React | 19.2.0 | UI framework |
| Vite | 8.0.0-beta | Build tool and dev server |
| React Router DOM | 7.13.0 | Client-side routing |
| Axios | 1.13.5 | HTTP client |
| Tailwind CSS | 3.4.19 | Utility-first styling |
| Vitest | 4.1.2 | Unit testing |
| Testing Library React | 16.3.2 | React component testing |
| jsdom | 29.0.1 | DOM simulation for tests |

### Backend

| Technology | Version | Purpose |
|------------|---------|---------|
| Node.js | 18+ | JavaScript runtime |
| Express.js | 5.2.1 | Web framework |
| MongoDB | — | NoSQL database |
| Mongoose | 9.2.1 | MongoDB ODM |
| jsonwebtoken | 9.0.3 | JWT authentication |
| bcryptjs | 3.0.3 | Password hashing |
| Helmet | 8.1.0 | HTTP security headers |
| CORS | 2.8.6 | Cross-origin resource sharing |
| Express Validator | 7.3.1 | Request validation |
| Multer | 2.0.2 | File uploads |
| Cloudinary | 2.9.0 | Cloud file storage |
| Nodemailer | 8.0.1 | Email notifications |
| Stripe | 20.3.1 | Online payments |
| Twilio | 5.12.2 | SMS integration |
| PDFKit | 0.17.2 | PDF report generation |
| node-cron | 4.2.1 | Scheduled tasks (reminders) |
| googleapis | 171.4.0 | Google Calendar integration |
| @google-cloud/translate | 9.3.0 | Translation service |
| Jest | 30.3.0 | Backend unit/integration testing |
| Supertest | 7.2.2 | HTTP integration testing |
| Artillery | 2.0.30 | Performance testing |
| Nodemon | 3.1.11 | Development auto-reload |

---

## Setup Instructions

### Prerequisites

Before running the project, make sure the following are installed:

- **Node.js** 18 or above
- **npm** (bundled with Node.js)
- **Git**
- **MongoDB Atlas** connection string or a locally running MongoDB instance

### 1. Clone the Repository

```bash
git clone https://github.com/Hphewa/special-education-plan-management.git
cd special-education-plan-management
```

### 2. Install Frontend Dependencies

```bash
cd client
npm install
```

### 3. Install Backend Dependencies

```bash
cd ../server
npm install
```

### 4. Configure Environment Variables

Create the following environment files using the examples below.

#### Backend Environment Variables (`server/.env`)

```env
PORT=5000
MONGO_URI=mongodb+srv://sep_app:A4NXoosLJAGtuXjU@cluster0.numcru3.mongodb.net/sep_management?appName=Cluster0
JWT_SECRET=change_this_to_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=https://special-education-plan-management.vercel.app/
APP_URL=https://special-education-plan-management.vercel.app/

#General Email Configuration 
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587


# Authentication Email Configuration 
AUTH_SMTP_USER=pranee.ariyabandu@gmail.com
AUTH_SMTP_PASS=ulglxlpnssbfxppq
AUTH_MAIL_FROM=SEP System <pranee.ariyabandu@gmail.com>
AUTH_MAIL_REDIRECT_TO=pranee.ariyabandu@gmail.com

# Meeting Email Configuration 
MEETING_SMTP_USER=sithmikumarasinhe147@gmail.com
MEETING_SMTP_PASS=eaqgudmtveiasswi
MEETING_MAIL_FROM=SEP System <sithmikumarasinhe147@gmail.com>
MEETING_MAIL_REDIRECT_TO=sithmikumarasinhe147@gmail.com
REMINDER_TEST_MODE=false

# Google Integration Configuration 
GOOGLE_CLIENT_ID=113388167858-vcp2igpkmio0s6ou6kh3junr0vstoojq.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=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
GOOGLE_REDIRECT_URI=http://localhost:5000/api/google/oauth2callback
GOOGLE_CALENDAR_ENABLED=true
GOOGLE_REFRESH_TOKEN=1//0gik7yapcmqp3CgYIARAAGBASNwF-L9IrhTCwMnjGBtb32jqM6z_h5HLwd-IMjd4d5c0le1m4lj5aUsDmsVkhQCkNkt0zrxNNCBM
# put YOUR custom calendar id here
GOOGLE_CALENDAR_ID=primary
GOOGLE_TIMEZONE=Asia/Colombo

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=dswxk0w8g
CLOUDINARY_API_KEY=867358385819265
CLOUDINARY_API_SECRET=18GAbkq1WBNnMDsXcB6OD6NgXHc

# Google Integration Configuration - Translation
GOOGLE_APPLICATION_CREDENTIALS=./secrets/translate-service-account.json
GOOGLE_TRANSLATE_API_KEY=AQ.Ab8RN6J8O96QHeSeQArGJy6-qIN9MtDSVoYC7wG7kjBglisTcg

# Stripe (TEST MODE)
STRIPE_SECRET_KEY=sk_test_51T4Hb7L4UJ4EpNLqs5B5LZ3YSN7LzfBGhD1RhzR80WdhiP64axTbSJALzk3b02nEN2ZuITt6HeWSbZIDICFngWMw00qCSd4LXa
STRIPE_WEBHOOK_SECRET=whsec_521f5d07963aa074632ccefc5f14423478983db1ed1600d904c7d6d90377d73b

```

#### Frontend Environment Variables (`client/.env`)

```env
VITE_API_URL=http://localhost:5000
VITE_API_BASE_URL=https://special-education-backend.onrender.com
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_51T4Hb7L4UJ4EpNLqCS3hyugiF7Raelzy3yyvFeU5qsP2Df7NzujvvQ4QLUJTl1Z9QOxHN9SBSE3pg9RR7cDxpy2x00PZcGUBjv
```

### 5. Start the Backend

From the `server/` folder:

```bash
npm start
```

The backend will run on: `http://localhost:5000`

> For production: use `npm start` instead.

### 6. Start the Frontend

From the `client/` folder:

```bash
npm run dev
```

The frontend will run on: `http://localhost:5173`

### 7. Verify Local Startup

After starting both applications:

- Open `http://localhost:5173` in the browser to view the frontend
- Open `http://localhost:5000` in the browser to confirm the backend shows `API running`

---

## Available Scripts

### Frontend (`client/`)

| Script | Command | Description |
|--------|---------|-------------|
| Development server | `npm run dev` | Start Vite development server on port 5173 |
| Production build | `npm run build` | Build optimized production bundle |
| Preview build | `npm run preview` | Preview the production build locally |
| Lint | `npm run lint` | Run ESLint checks |
| Test (watch) | `npm run test` | Run Vitest in watch mode |
| Test (once) | `npm run test:run` | Run all tests once |
| Test with UI | `npm run test:ui` | Open Vitest browser UI |
| Test coverage | `npm run test:coverage` | Generate test coverage report |

### Backend (`server/`)

| Script | Command | Description |
|--------|---------|-------------|
| Development | `npm run dev` | Start with Nodemon (auto-reload) |
| Production | `npm start` | Start without auto-reload |
| All tests | `npm test` | Run all unit and integration tests |
| Unit tests | `npm run test:unit` | Run only unit tests |
| Integration tests | `npm run test:integration` | Run only integration tests |
| Coverage | `npm run test:coverage` | Generate test coverage report |
| Performance | `npm run test:performance` | Run all Artillery performance tests |

#### Module-Specific Unit Tests

```bash
npm run test:unit:activity
npm run test:unit:iep
npm run test:unit:meeting
npm run test:unit:middleware
npm run test:unit:progress
npm run test:unit:studentActivity
npm run test:unit:utils
```

#### Module-Specific Integration Tests

```bash
npm run test:int:auth
npm run test:int:user
npm run test:int:student
npm run test:int:payment
npm run test:int:meeting
npm run test:int:iep
npm run test:int:progress
npm run test:int:activity
npm run test:int:api
```

#### Module-Specific Performance Tests

```bash
npm run test:perf:activity
npm run test:perf:studentActivity
npm run test:perf:meeting
npm run test:perf:iep
npm run test:perf:student
npm run test:perf:user
```

---

## Authentication

Most API endpoints are protected and require a valid JWT token.

### Authorization Header Format

```http
Authorization: Bearer <jwt_token>
```

### Authentication Flow

1. The user logs in via `POST /api/auth/login` with email and password
2. The backend validates credentials against the bcrypt-hashed password in MongoDB
3. A signed JWT token is returned (expires in 7 days)
4. The frontend stores the token in `localStorage` as `sep-token`
5. The frontend stores the user object in `localStorage` as `sep-user`
6. Every protected request includes the `Authorization: Bearer <token>` header
7. If the token is invalid or expired, the frontend clears storage and redirects to login

### Password Policy

- Minimum 8 characters
- Must contain at least one uppercase letter
- Must contain at least one number
- Must contain at least one special character

---

## API Endpoint Documentation

### Base URLs

| Environment | URL |
|-------------|-----|
| Local | `http://localhost:5000/api` |
| Production | `https://special-education-backend.onrender.com/api` |

### Common Response Formats

#### Simple Success Response

```json
{
  "message": "Operation completed"
}
```

#### Data Response

```json
{
  "message": "Resource fetched",
  "data": {}
}
```

#### Paginated Response

```json
{
  "items": [],
  "page": 1,
  "limit": 10,
  "total": 0,
  "totalPages": 0
}
```

#### Error Response

```json
{
  "message": "Validation or access error"
}
```

---

## 1. Authentication Endpoints

### `POST /auth/login`

Authenticate a user and receive a JWT token.

- **Authentication Required:** No

#### Request Body

```json
{
  "email": "admin@example.com",
  "password": "12345678"
}
```

#### Success Response `200 OK`

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "661111111111111111111111",
    "username": "ADM001",
    "fullName": "Admin User",
    "email": "admin@example.com",
    "role": "ADMIN"
  }
}
```

---

### `GET /auth/me`

Get the currently logged-in user's profile.

- **Authentication Required:** Yes

#### Success Response `200 OK`

```json
{
  "user": {
    "_id": "661111111111111111111111",
    "username": "ADM001",
    "fullName": "Admin User",
    "email": "admin@example.com",
    "role": "ADMIN",
    "isActive": true
  }
}
```

---

### `PUT /auth/change-password`

Change the password of the currently logged-in user.

- **Authentication Required:** Yes

#### Request Body

```json
{
  "currentPassword": "OldPass@123",
  "newPassword": "NewPass@123"
}
```

#### Success Response `200 OK`

```json
{
  "message": "Password updated"
}
```

---

### `POST /auth/forgot-password`

Send a password reset link to the user's email.

- **Authentication Required:** No

#### Request Body

```json
{
  "email": "teacher@example.com"
}
```

#### Success Response `200 OK`

```json
{
  "message": "Password reset email sent"
}
```

---

### `POST /auth/reset-password`

Reset a user's password using the token received via email.

- **Authentication Required:** No

#### Request Body

```json
{
  "email": "teacher@example.com",
  "token": "reset_token_from_email",
  "newPassword": "NewPass@123"
}
```

#### Success Response `200 OK`

```json
{
  "message": "Password reset successful"
}
```

---

## 2. User Management Endpoints

**Access:** `ADMIN` only for all endpoints.

### `GET /users`

Get all users with filtering and pagination.

- **Authentication Required:** Yes
- **Authorized Role:** `ADMIN`

#### Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `q` | string | Search by name or email |
| `role` | string | Filter by `ADMIN`, `TEACHER`, or `PARENT` |
| `isActive` | boolean | Filter by active status |
| `page` | number | Page number (default: 1) |
| `limit` | number | Results per page (default: 10) |

#### Example Request

```http
GET /api/users?role=TEACHER&page=1&limit=10
Authorization: Bearer <jwt_token>
```

#### Success Response `200 OK`

```json
{
  "items": [
    {
      "_id": "661111111111111111111111",
      "username": "TEA001",
      "fullName": "Teacher One",
      "email": "teacher1@example.com",
      "role": "TEACHER",
      "isActive": true
    }
  ],
  "page": 1,
  "limit": 10,
  "total": 25,
  "totalPages": 3
}
```

---

### `GET /users/:id`

Get a single user by ID.

- **Authentication Required:** Yes
- **Authorized Role:** `ADMIN`

#### Success Response `200 OK`

```json
{
  "user": {
    "_id": "661111111111111111111111",
    "username": "TEA001",
    "fullName": "Teacher One",
    "email": "teacher1@example.com",
    "role": "TEACHER",
    "phone": "0771234567",
    "isActive": true
  }
}
```

---

### `POST /users`

Create a new user account.

- **Authentication Required:** Yes
- **Authorized Role:** `ADMIN`

#### Request Body

```json
{
  "fullName": "Teacher One",
  "email": "teacher1@example.com",
  "password": "Teacher@123",
  "role": "TEACHER",
  "phone": "0771234567"
}
```

#### Success Response `201 Created`

```json
{
  "id": "661111111111111111111111",
  "username": "TEA001",
  "fullName": "Teacher One",
  "email": "teacher1@example.com",
  "role": "TEACHER",
  "phone": "0771234567",
  "isActive": true
}
```

---

### `PUT /users/:id`

Update a user's details.

- **Authentication Required:** Yes
- **Authorized Role:** `ADMIN`

#### Request Body

```json
{
  "fullName": "Updated Name",
  "phone": "0779876543",
  "isActive": false
}
```

#### Success Response `200 OK`

```json
{
  "message": "User updated"
}
```

---

### `PUT /users/:id/reset-password`

Reset another user's password (admin action).

- **Authentication Required:** Yes
- **Authorized Role:** `ADMIN`

#### Request Body

```json
{
  "newPassword": "Reset@123"
}
```

#### Success Response `200 OK`

```json
{
  "message": "Password reset successfully"
}
```

---

### `DELETE /users/:id`

Delete a teacher or parent account. Only allowed if not linked to any student.

- **Authentication Required:** Yes
- **Authorized Role:** `ADMIN`

#### Success Response `200 OK`

```json
{
  "message": "User deleted"
}
```

---

## 3. Student Management Endpoints

### `GET /students`

Get all student records.

- **Authentication Required:** Yes
- **Authorized Role:** `ADMIN`

#### Success Response `200 OK`

```json
{
  "students": [
    {
      "_id": "662222222222222222222222",
      "studentCode": "STD-2026-AB12",
      "fullName": "Student Name",
      "category": "AUTISM_SPECTRUM_DISORDER_ASD",
      "enrolmentStatus": "ACTIVE",
      "paymentStatus": "APPROVED"
    }
  ]
}
```

---

### `POST /students`

Create a new student record with optional emergency document uploads.

- **Authentication Required:** Yes
- **Authorized Role:** `ADMIN`
- **Content-Type:** `multipart/form-data`

#### Form Fields

| Field | Type | Description |
|-------|------|-------------|
| `fullName` | string | Student's full name |
| `dob` | date | Date of birth |
| `gender` | string | `Male` or `Female` |
| `studentClass` | string | Class or grade |
| `assignedTeacher` | string | Teacher user ID |
| `category` | string | Disability category |
| `categoryOther` | string | Description if category is `OTHER` |
| `primaryChallenges` | string | Primary learning challenges |
| `strengths` | string | Student's strengths |
| `termFeeAmount` | number | Term fee amount |
| `parentInfo` | JSON string | Parent information object |
| `profileExtensions` | JSON string | Category-specific extension fields |
| `emergencyUploads` | files | PDF or image documents |

**Category values:** `SPECIFIC_LEARNING_DISABILITIES`, `AUTISM_SPECTRUM_DISORDER_ASD`, `ADHD`, `SPEECH_LANGUAGE_DISORDERS`, `OTHER`

#### Example `parentInfo` JSON

```json
{
  "parentUser": "661111111111111111111111",
  "name": "Parent Name",
  "phone": "0771234567",
  "email": "parent@example.com",
  "nic": "123456789V",
  "job": "Teacher",
  "address": "Colombo"
}
```

#### Example `profileExtensions` JSON (for ASD)

```json
{
  "communicationMode": "Verbal",
  "sensoryTriggers": "Loud noises"
}
```

#### Success Response `201 Created`

```json
{
  "message": "Student created",
  "student": {
    "_id": "662222222222222222222222",
    "studentCode": "STD-2026-AB12",
    "fullName": "Student Name",
    "enrolmentStatus": "PENDING"
  }
}
```

---

### `GET /students/:id`

Get a single student record. Access is role-filtered.

- **Authentication Required:** Yes
- **Authorized Roles:** `ADMIN`, `TEACHER` (assigned students only), `PARENT` (own child only)

#### Success Response `200 OK`

```json
{
  "student": {
    "_id": "662222222222222222222222",
    "studentCode": "STD-2026-AB12",
    "fullName": "Student Name",
    "dob": "2015-06-15",
    "gender": "Male",
    "category": "ADHD",
    "enrolmentStatus": "ACTIVE",
    "paymentStatus": "APPROVED",
    "assignedTeacher": { "_id": "...", "fullName": "Teacher One" },
    "parentInfo": { "name": "Parent Name", "phone": "0771234567" }
  }
}
```

---

### `PUT /students/:id`

Update a student record.

- **Authentication Required:** Yes
- **Authorized Role:** `ADMIN`
- **Content-Type:** `multipart/form-data`

#### Success Response `200 OK`

```json
{
  "message": "Student updated"
}
```

---

### `DELETE /students/:id`

Delete a student record.

- **Authentication Required:** Yes
- **Authorized Role:** `ADMIN`

#### Success Response `200 OK`

```json
{
  "message": "Student deleted"
}
```

---

### `GET /students/my/teacher`

Get all students assigned to the currently logged-in teacher.

- **Authentication Required:** Yes
- **Authorized Role:** `TEACHER`

#### Success Response `200 OK`

```json
{
  "students": [...]
}
```

---

### `GET /students/my/parent`

Get the child records linked to the currently logged-in parent.

- **Authentication Required:** Yes
- **Authorized Role:** `PARENT`

#### Success Response `200 OK`

```json
{
  "students": [...]
}
```

---

### `POST /students/:id/notify-parent`

Send an email notification to a student's parent.

- **Authentication Required:** Yes
- **Authorized Roles:** `ADMIN`, `TEACHER`

#### Request Body

```json
{
  "subject": "Urgent Notice",
  "message": "Please contact the school immediately."
}
```

#### Success Response `200 OK`

```json
{
  "message": "Email sent to parent"
}
```

---

## 4. IEP Plan Endpoints

### `GET /iep-plans`

Get IEP plans filtered by role.

- **Authentication Required:** Yes
- **Role Access:** `TEACHER` (own plans), `ADMIN` (all plans), `PARENT` (active child plans only)

#### Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `studentId` | string | Filter by student ID |
| `status` | string | Filter by `DRAFT`, `ACTIVE`, or `CLOSED` |

#### Example Request

```http
GET /api/iep-plans?studentId=662222222222222222222222&status=ACTIVE
Authorization: Bearer <jwt_token>
```

#### Success Response `200 OK`

```json
{
  "plans": [
    {
      "_id": "663333333333333333333333",
      "planTitle": "Term 1 IEP",
      "studentName": "Student Name",
      "academicYear": "2025/2026",
      "planStatus": "ACTIVE",
      "startDate": "2026-01-10",
      "endDate": "2026-04-10"
    }
  ]
}
```

---

### `POST /iep-plans`

Create a new IEP plan.

- **Authentication Required:** Yes
- **Authorized Role:** `TEACHER`

#### Request Body

```json
{
  "planTitle": "Term 1 IEP",
  "studentId": "662222222222222222222222",
  "academicYear": "2025/2026",
  "startDate": "2026-01-10",
  "endDate": "2026-04-10",
  "planStatus": "DRAFT",
  "strengths": ["Visual learning", "Good memory"],
  "challenges": ["Reading fluency", "Focus"],
  "priorityAreas": [
    {
      "category": "Academic",
      "description": "Improve reading level by one grade"
    }
  ],
  "goals": [
    {
      "goalTitle": "Improve reading speed",
      "goalCategory": "Reading",
      "baselineValue": 20,
      "targetValue": 40,
      "measurementUnit": "Words per minute",
      "measurementMethod": "Weekly oral reading assessment",
      "reviewDate": "2026-03-15"
    }
  ]
}
```

**Priority area category values:** `Academic`, `Behavioral`, `Social`, `Emotional`, `Motor Skills`

**Goal category values:** `Reading`, `Math`, `Behavior`, `Communication`, `Other`

#### Success Response `201 Created`

```json
{
  "message": "IEP plan created",
  "plan": {
    "_id": "663333333333333333333333",
    "planTitle": "Term 1 IEP",
    "planStatus": "DRAFT"
  }
}
```

---

### `GET /iep-plans/:id`

Get a single IEP plan with all goals and progress history.

- **Authentication Required:** Yes
- **Authorized Roles:** `TEACHER`, `ADMIN`, `PARENT`

#### Success Response `200 OK`

```json
{
  "plan": {
    "_id": "663333333333333333333333",
    "planTitle": "Term 1 IEP",
    "planStatus": "ACTIVE",
    "goals": [
      {
        "_id": "664444444444444444444444",
        "goalTitle": "Improve reading speed",
        "currentValue": 28,
        "targetValue": 40,
        "progressPercent": 40,
        "goalStatus": "In Progress"
      }
    ]
  }
}
```

---

### `PUT /iep-plans/:id`

Update an IEP plan.

- **Authentication Required:** Yes
- **Authorized Role:** `TEACHER`

#### Success Response `200 OK`

```json
{
  "message": "IEP plan updated"
}
```

---

### `DELETE /iep-plans/:id`

Soft delete (archive) an IEP plan and its linked student activities.

- **Authentication Required:** Yes
- **Authorized Role:** `TEACHER`

#### Success Response `200 OK`

```json
{
  "message": "IEP plan archived"
}
```

---

### `DELETE /iep-plans/:id/permanent`

Permanently delete an IEP plan and all associated data.

- **Authentication Required:** Yes
- **Authorized Role:** `ADMIN`

#### Success Response `200 OK`

```json
{
  "message": "IEP plan permanently deleted"
}
```

---

### `GET /iep-plans/review-options`

Get IEP plans grouped by student for meeting review selection.

- **Authentication Required:** Yes
- **Authorized Role:** `TEACHER`

#### Query Parameter

```
GET /api/iep-plans/review-options?studentIds=id1,id2
```

#### Success Response `200 OK`

```json
[
  {
    "studentId": "662222222222222222222222",
    "studentName": "Student Name",
    "plans": [
      {
        "_id": "663333333333333333333333",
        "planTitle": "Term 1 IEP",
        "planStatus": "ACTIVE"
      }
    ]
  }
]
```

---

## 5. Activity Endpoints

### `GET /activities`

Get a list of activities.

- **Authentication Required:** Yes
- **Authorized Roles:** `TEACHER`, `ADMIN`

#### Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `type` | string | Filter by activity type |
| `search` | string | Search by title |
| `page` | number | Page number |
| `limit` | number | Results per page |
| `includeInactive` | boolean | Include soft-deleted activities |

#### Success Response `200 OK`

```json
{
  "items": [
    {
      "_id": "665555555555555555555555",
      "title": "Letter Matching",
      "type": "QUIZ",
      "isActive": true
    }
  ],
  "page": 1,
  "limit": 10,
  "total": 5,
  "totalPages": 1
}
```

---

### `POST /activities`

Create a new activity.

- **Authentication Required:** Yes
- **Authorized Role:** `TEACHER`

#### Request Body

```json
{
  "title": "Letter Matching",
  "description": "Match letters with images",
  "steps": "Show the image and ask the child to match the correct letter.",
  "type": "QUIZ",
  "resources": [],
  "requirements": [],
  "quiz": {
    "questions": [
      {
        "q": "Which word starts with the letter A?",
        "options": [
          { "text": "Apple" },
          { "text": "Ball" },
          { "text": "Cat" },
          { "text": "Dog" }
        ],
        "correctIndexes": [0]
      },
      {
        "q": "Which word starts with the letter B?",
        "options": [
          { "text": "Apple" },
          { "text": "Ball" },
          { "text": "Cat" },
          { "text": "Dog" }
        ],
        "correctIndexes": [1]
      },
      {
        "q": "Which word starts with the letter C?",
        "options": [
          { "text": "Apple" },
          { "text": "Ball" },
          { "text": "Cat" },
          { "text": "Dog" }
        ],
        "correctIndexes": [2]
      }
    ]
  }
}

```

**Activity type values:** `READING`, `LISTENING`, `DRAWING`, `SPEAKING`, `QUIZ`, `PRACTICE`, `OTHER`

#### Success Response `201 Created`

```json
{
  "message": "Activity created",
  "activity": {
    "_id": "665555555555555555555555",
    "title": "Letter Matching",
    "type": "QUIZ"
  }
}
```

---

### `GET /activities/:id`

Get a single activity by ID.

- **Authentication Required:** Yes
- **Authorized Roles:** `TEACHER`, `ADMIN`

---

### `PUT /activities/:id`

Update an activity.

- **Authentication Required:** Yes
- **Authorized Role:** `TEACHER`

---

### `DELETE /activities/:id`

Soft delete an activity (sets `isActive = false`).

- **Authentication Required:** Yes
- **Authorized Role:** `TEACHER`

---

### `DELETE /activities/:id/permanent`

Permanently delete an activity and its Cloudinary resources.

- **Authentication Required:** Yes
- **Authorized Roles:** `TEACHER`, `ADMIN`

---

### `POST /activities/:id/resources/upload`

Upload a file resource (PDF, image, etc.) to an activity.

- **Authentication Required:** Yes
- **Authorized Role:** `TEACHER`
- **Content-Type:** `multipart/form-data`
- **File Field:** `file`

#### Success Response `200 OK`

```json
{
  "message": "Resource uploaded",
  "resource": {
    "_id": "...",
    "kind": "FILE",
    "url": "https://res.cloudinary.com/...",
    "fileType": "application/pdf"
  }
}
```

---

### `PATCH /activities/:id/resources/:resourceId`

Update a resource's metadata (title, kind).

- **Authentication Required:** Yes
- **Authorized Role:** `TEACHER`

---

### `DELETE /activities/:id/resources/:resourceId`

Delete a specific resource from an activity.

- **Authentication Required:** Yes
- **Authorized Role:** `TEACHER`

---

### `PUT /activities/:id/resources/:resourceId/replace-file`

Replace an existing uploaded resource file.

- **Authentication Required:** Yes
- **Authorized Role:** `TEACHER`
- **Content-Type:** `multipart/form-data`
- **File Field:** `file`

---

### `POST /activities/:id/quiz-media/upload`

Upload media (image) for a quiz question or option.

- **Authentication Required:** Yes
- **Authorized Role:** `TEACHER`
- **Content-Type:** `multipart/form-data`

#### Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `questionIndex` | number | Index of the target question |
| `optionIndex` | number | Index of the target option (optional) |

---

### `DELETE /activities/:id/quiz-media`

Delete quiz media for a specific question or option.

- **Authentication Required:** Yes
- **Authorized Role:** `TEACHER`

#### Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `questionIndex` | number | Index of the question |
| `optionIndex` | number | Index of the option (optional) |
| `mediaIndex` | number | Index of the media item |

---

## 6. Student Activity (Assignment) Endpoints

### `POST /student-activities/assign-to-iep`

Assign an activity to a student's IEP goal.

- **Authentication Required:** Yes
- **Authorized Role:** `TEACHER`

#### Request Body

```json
{
  "iepId": "663333333333333333333333",
  "studentId": "662222222222222222222222",
  "activityId": "665555555555555555555555",
  "goalId": "664444444444444444444444",
  "dueDate": "2026-04-20T10:00:00.000Z",
  "activityMode": "HOMEWORK"
}
```

**Activity mode values:** `SCHOOL`, `HOMEWORK`

#### Success Response `201 Created`

```json
{
  "message": "Activity assigned",
  "assignment": {
    "_id": "666666666666666666666666",
    "status": "ASSIGNED",
    "activityMode": "HOMEWORK",
    "dueDate": "2026-04-20T10:00:00.000Z"
  }
}
```

---

### `GET /student-activities/:id`

Get a single student activity assignment.

- **Authentication Required:** Yes
- **Authorized Roles:** `TEACHER`, `PARENT`, `ADMIN`

---

### `GET /student-activities/by-iep/:iepId`

Get all assignments under a specific IEP plan.

- **Authentication Required:** Yes
- **Authorized Roles:** `TEACHER`, `PARENT`, `ADMIN`

#### Success Response `200 OK`

```json
{
  "assignments": [
    {
      "_id": "666666666666666666666666",
      "status": "SUBMITTED",
      "activityMode": "HOMEWORK",
      "activityId": { "title": "Letter Matching", "type": "QUIZ" }
    }
  ]
}
```

---

### `GET /student-activities/teacher/:teacherId`

Get all assignments created by a specific teacher.

- **Authentication Required:** Yes
- **Authorized Role:** `TEACHER`

---

### `GET /student-activities/parent/:parentId`

Get all assignments for a parent's child.

- **Authentication Required:** Yes
- **Authorized Role:** `PARENT`

---

### `PATCH /student-activities/:id/assignment`

Update assignment details (due date, mode).

- **Authentication Required:** Yes
- **Authorized Role:** `TEACHER`

#### Request Body

```json
{
  "dueDate": "2026-05-01T10:00:00.000Z",
  "activityMode": "SCHOOL"
}
```

---

### `PATCH /student-activities/:id/tick-done`

Mark home support as completed (homework tick-off).

- **Authentication Required:** Yes
- **Authorized Roles:** `TEACHER`, `PARENT`

#### Success Response `200 OK`

```json
{
  "message": "Marked as done"
}
```

---

### `POST /student-activities/:id/quiz-attempt`

Submit quiz answers for an assignment.

- **Authentication Required:** Yes
- **Authorized Roles:** `TEACHER`, `PARENT`

#### Request Body

```json
{
  "answers": [0, 2, 1]
}
```

#### Success Response `200 OK`

```json
{
  "message": "Quiz submitted",
  "score": 2,
  "total": 3
}
```

---

### `POST /student-activities/:id/submit`

Submit work files for an assignment requirement.

- **Authentication Required:** Yes
- **Authorized Roles:** `TEACHER`, `PARENT`
- **Content-Type:** `multipart/form-data`

#### Form Fields

| Field | Type | Description |
|-------|------|-------------|
| `file` | file | Uploaded work file |
| `requirementLabel` | string | Which requirement this submission fulfils |
| `note` | string | Optional note about the submission |

#### Success Response `200 OK`

```json
{
  "message": "Submission uploaded",
  "submission": {
    "fileUrl": "https://res.cloudinary.com/...",
    "fileType": "image/jpeg",
    "requirementLabel": "Draw the letter",
    "submittedAt": "2026-04-10T08:00:00.000Z"
  }
}
```

---

### `PATCH /student-activities/:id/submissions/note`

Update the note on an existing submission.

- **Authentication Required:** Yes
- **Authorized Roles:** `TEACHER`, `PARENT`

#### Request Body

```json
{
  "submissionIndex": 0,
  "note": "Updated submission note"
}
```

---

### `DELETE /student-activities/:id/submissions`

Delete a single submission.

- **Authentication Required:** Yes
- **Authorized Roles:** `TEACHER`, `PARENT`

#### Query Parameters

```
?submissionIndex=0
```

---

### `DELETE /student-activities/:id/submissions/all`

Delete all submissions for an assignment.

- **Authentication Required:** Yes
- **Authorized Roles:** `TEACHER`, `PARENT`

---

### `PATCH /student-activities/:id/feedback`

Add teacher feedback to an assignment.

- **Authentication Required:** Yes
- **Authorized Role:** `TEACHER`

#### Request Body

```json
{
  "comment": "Great effort! Keep practicing the letter formation."
}
```

#### Success Response `200 OK`

```json
{
  "message": "Feedback added"
}
```

---

### `PATCH /student-activities/:id/mark-complete`

Mark an assignment as completed and apply progress to the linked IEP goal.

- **Authentication Required:** Yes
- **Authorized Role:** `TEACHER`

#### Success Response `200 OK`

```json
{
  "message": "Assignment marked as complete"
}
```

---

### `GET /student-activities/admin/all`

View all student activity assignments across all students (audit view).

- **Authentication Required:** Yes
- **Authorized Role:** `ADMIN`

---

### `GET /student-activities/admin/student/:studentId`

View all activity assignments for a specific student.

- **Authentication Required:** Yes
- **Authorized Role:** `ADMIN`

---

### `DELETE /student-activities/:id/permanent`

Permanently delete a student activity assignment.

- **Authentication Required:** Yes
- **Authorized Roles:** `TEACHER`, `ADMIN`

---

## 7. Meeting Endpoints

### `GET /meetings`

Get meetings for the current user (role-filtered).

- **Authentication Required:** Yes
- **Authorized Roles:** `ADMIN`, `TEACHER`, `PARENT`

#### Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `q` | string | Search by title or agenda notes |
| `meetingType` | string | Filter by meeting type |
| `listStatus` | string | Filter by `upcoming` or `past` |

#### Success Response `200 OK`

```json
{
  "meetings": [
    {
      "_id": "667777777777777777777777",
      "title": "Term Review Meeting",
      "meetingType": "REVIEW",
      "platform": "GOOGLE_MEET",
      "startAt": "2026-04-20T09:00:00.000Z",
      "endAt": "2026-04-20T09:30:00.000Z"
    }
  ]
}
```

---

### `POST /meetings`

Create a new meeting.

- **Authentication Required:** Yes
- **Authorized Roles:** `ADMIN`, `TEACHER`

#### Request Body

```json
{
  "title": "Term Review Meeting",
  "meetingType": "REVIEW",
  "students": ["662222222222222222222222"],
  "startAt": "2026-04-20T09:00:00.000Z",
  "endAt": "2026-04-20T09:30:00.000Z",
  "platform": "GOOGLE_MEET",
  "meetingLink": "https://meet.google.com/abc-defg-hij",
  "reminderOption": "BEFORE_24H",
  "agendaNotes": "Discuss student progress",
  "objectives": "Review goal completion",
  "reviewLinks": [
    {
      "studentId": "662222222222222222222222",
      "iepPlanIds": ["663333333333333333333333"]
    }
  ]
}
```

**Meeting type values:** `SCHOOL_PARENT_MEETING`, `REVIEW`, `ONLINE_TEACHING`, `THERAPY_SESSION`, `PARENT_CONSULTATION`

**Platform values:** `ZOOM`, `TEAMS`, `GOOGLE_MEET`

**Reminder options:** `NONE`, `BEFORE_24H`, `BEFORE_1H`

#### Success Response `201 Created`

```json
{
  "message": "Meeting created",
  "meeting": {
    "_id": "667777777777777777777777",
    "title": "Term Review Meeting",
    "googleEventLink": "https://calendar.google.com/..."
  }
}
```

---

### `GET /meetings/:id`

Get a single meeting's full details.

- **Authentication Required:** Yes
- **Authorized Roles:** `ADMIN`, `TEACHER`, `PARENT`

---

### `PUT /meetings/:id`

Update a meeting's details.

- **Authentication Required:** Yes
- **Authorized Roles:** `ADMIN`, `TEACHER`

---

### `DELETE /meetings/:id`

Delete a meeting record.

- **Authentication Required:** Yes
- **Authorized Roles:** `ADMIN`, `TEACHER`

---

### `PUT /meetings/:id/recording`

Add a recording URL to a completed meeting.

- **Authentication Required:** Yes
- **Authorized Roles:** `ADMIN`, `TEACHER`

#### Request Body

```json
{
  "recordingUrl": "https://www.youtube.com/watch?v=example",
  "recordingTitle": "Parent Consultation Recording",
  "recordingNotes": "Session covered reading goals and homework plan."
}
```

#### Success Response `200 OK`

```json
{
  "message": "Recording added"
}
```

---

### `DELETE /meetings/:id/recording`

Remove a meeting recording.

- **Authentication Required:** Yes
- **Authorized Roles:** `ADMIN`, `TEACHER`

---

### `GET /meetings/my/parent`

Get the parent's meeting overview including child details and linked IEP plans.

- **Authentication Required:** Yes
- **Authorized Role:** `PARENT`

---

## 8. Payment Endpoints

### `POST /payments/students/:id/slip`

Upload a payment slip for a student's enrollment fee.

- **Authentication Required:** Yes
- **Authorized Role:** `PARENT`
- **Content-Type:** `multipart/form-data`
- **File Field:** `slip`

#### Success Response `200 OK`

```json
{
  "message": "Payment slip uploaded",
  "paymentStatus": "PENDING_APPROVAL"
}
```

---

### `PUT /payments/students/:id/approve`

Approve a submitted payment slip. Automatically sets enrollment status to `ACTIVE`.

- **Authentication Required:** Yes
- **Authorized Role:** `ADMIN`

#### Success Response `200 OK`

```json
{
  "message": "Payment approved",
  "paymentStatus": "APPROVED",
  "enrolmentStatus": "ACTIVE"
}
```

---

### `PUT /payments/students/:id/reject`

Reject a submitted payment slip.

- **Authentication Required:** Yes
- **Authorized Role:** `ADMIN`

#### Success Response `200 OK`

```json
{
  "message": "Payment rejected",
  "paymentStatus": "REJECTED"
}
```

---

### `POST /payments/stripe/checkout-session`

Create a Stripe checkout session for online payment.

- **Authentication Required:** Yes
- **Authorized Role:** `PARENT`

#### Request Body

```json
{
  "studentId": "662222222222222222222222"
}
```

#### Success Response `200 OK`

```json
{
  "url": "https://checkout.stripe.com/pay/cs_test_..."
}
```

---

### `POST /payments/stripe/webhook`

Stripe webhook endpoint for payment confirmation events.

- **Authentication:** Stripe signature verification (`Stripe-Signature` header)
- **Content-Type:** `application/json` (raw body required)

> After a successful `checkout.session.completed` event, the student's `paymentStatus` is automatically updated to `PAID_AUTO` and enrollment status is set to `ACTIVE`.

---

## 9. IEP Progress Endpoints

### `GET /iep-progress/:iepId/summary`

Get progress analytics for a specific IEP plan including goal achievement breakdown.

- **Authentication Required:** Yes
- **Authorized Roles:** `TEACHER`, `PARENT`, `ADMIN`

#### Success Response `200 OK`

```json
{
  "iepId": "663333333333333333333333",
  "planTitle": "Term 1 IEP",
  "planStatus": "ACTIVE",
  "goalsTotal": 3,
  "goalsAchieved": 1,
  "goalsInProgress": 2,
  "goals": [
    {
      "goalTitle": "Improve reading speed",
      "goalStatus": "In Progress",
      "progressPercent": 40,
      "currentValue": 28,
      "targetValue": 40
    }
  ]
}
```

---

### `GET /iep-progress/:iepId/report.pdf`

Download a PDF progress report for an IEP plan.

- **Authentication Required:** Yes
- **Authorized Roles:** `TEACHER`, `PARENT`, `ADMIN`
- **Response Type:** `application/pdf`

#### Example Request

```http
GET /api/iep-progress/663333333333333333333333/report.pdf
Authorization: Bearer <jwt_token>
```

---

## 10. Auxiliary Endpoints

### `GET /`

Backend health check.

- **Authentication Required:** No

#### Response

```text
API running
```

---

### `POST /translate`

Translate text content using Google Cloud Translate.

- **Authentication Required:** Yes

#### Request Body

```json
{
  "text": "Hello world",
  "target": "si"
}
```

---

### `GET /google/auth-url`

Get the Google OAuth authorization URL for linking a Google account (Calendar integration setup).

- **Authentication Required:** Yes (`ADMIN`)

---

### `GET /google/oauth2callback`

Google OAuth callback handler. Stores the refresh token after successful authorization.

---

### `POST /test-mail/send`

Test endpoint to verify email delivery configuration.

- **Authentication Required:** Yes (`ADMIN`)

---

## Example API Usage

### Example 1: Login and Receive Token

**Request:**

```http
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "email": "admin@example.com",
  "password": "Admin@123"
}
```

**Response:**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "661111111111111111111111",
    "username": "ADM001",
    "fullName": "Admin User",
    "email": "admin@example.com",
    "role": "ADMIN"
  }
}
```

---

### Example 2: Access a Protected Endpoint

**Request:**

```http
GET http://localhost:5000/api/students
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

### Example 3: Create an IEP Plan

**Request:**

```http
POST http://localhost:5000/api/iep-plans
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "planTitle": "Term 2 IEP",
  "studentId": "662222222222222222222222",
  "academicYear": "2025/2026",
  "startDate": "2026-04-10",
  "endDate": "2026-07-10",
  "planStatus": "DRAFT",
  "strengths": ["Creative", "Engaged"],
  "challenges": ["Writing speed"],
  "goals": [
    {
      "goalTitle": "Improve writing speed",
      "goalCategory": "Academic",
      "baselineValue": 10,
      "targetValue": 25,
      "measurementUnit": "Words per minute",
      "measurementMethod": "Timed writing test",
      "reviewDate": "2026-06-01"
    }
  ]
}
```

**Response:**

```json
{
  "message": "IEP plan created",
  "plan": {
    "_id": "663333333333333333333334",
    "planTitle": "Term 2 IEP",
    "planStatus": "DRAFT"
  }
}
```

---

## Testing

### Frontend Tests

From the `client/` folder:

```bash
npm run test:run
npm run test:coverage
```

### Backend Unit and Integration Tests

From the `server/` folder:

```bash
npm test
npm run test:unit
npm run test:integration
npm run test:coverage
```

### Backend Performance Tests

From the `server/` folder:

```bash
npm run test:performance
npm run test:perf:activity
npm run test:perf:studentActivity
npm run test:perf:meeting
npm run test:perf:iep
npm run test:perf:student
npm run test:perf:user
```

---

## Notes

- The frontend uses `localStorage` for JWT session persistence (`sep-token` and `sep-user`)
- Uploaded files (emergency documents, activity resources, submissions) are stored via Cloudinary
- Meeting reminders are scheduled automatically via `node-cron` after the server connects to the database
- Google Calendar integration requires a one-time OAuth flow via `/api/google/auth-url`
- Stripe webhook processing requires a correct `STRIPE_WEBHOOK_SECRET` matching your Stripe dashboard configuration
- Setting `REMINDER_TEST_MODE=true` triggers reminders immediately during development without waiting for the scheduled time
