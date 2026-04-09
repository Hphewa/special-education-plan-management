# Special Education Plan Management System

A role-based full-stack web application developed to manage special education workflows, including student enrollment, IEP plans, activities, meetings, progress tracking, and payments.

## Project Overview
The Special Education Plan Management System was developed for a special education institution to help administrators, teachers, and parents use one shared platform to manage student-related educational processes.

### Main Functional Modules
- User Management
- Student Profile and Enrollment Management
- IEP Plan Management
- Activity and Assignment Management
- Meeting Management
- Payment Management

### User Roles
- `ADMIN` - manages users, student records, and payment approvals
- `TEACHER` - creates IEP plans, activities, assignments, and meetings
- `PARENT` - views child records, assignments, meetings, and payments

## Team
Group: `SE45 - AF (SE3040)`

- `IT23541948` - H.P. Hewagamage - Intervention and Activity Management
- `IT23608986` - B.N. Nethmini - IEP Plan Management
- `IT23567610` - K.S.D Kumarasinghe - Meeting and Action Items Management
- `IT23568150` - M.M.P.J Ariyabandu - Student Profile and Enrollment Management

## Live URLs
- Frontend: `https://special-education-plan-management.vercel.app/`
- Backend: `https://special-education-backend.onrender.com/`

## Repository URL
`https://github.com/<your-username>/special-education-plan-management`

## Technology Stack

### Frontend
- React
- Vite
- React Router
- Axios
- Tailwind CSS
- Vitest
- Testing Library

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- Express Validator
- Multer
- Cloudinary
- Stripe
- Nodemailer
- Google APIs
- PDFKit
- Jest
- Supertest
- Artillery

## Repository Structure
```text
special-education-plan-management/
├── client/   # React frontend
├── server/   # Express backend
└── README.md
```

## Setup Instructions

### Prerequisites
Before running the project, make sure the following are installed:
- Node.js 18 or above
- npm
- Git
- MongoDB Atlas connection string or local MongoDB setup

### 1. Clone the Repository
```bash
git clone <your-repository-url>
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
Create the following files:
- `server/.env`
- `client/.env`

### Backend Environment Variables (`server/.env`)
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173
APP_URL=http://localhost:5173

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587

AUTH_SMTP_USER=your_auth_email
AUTH_SMTP_PASS=your_auth_email_password_or_app_password
AUTH_MAIL_FROM=your_auth_email
AUTH_MAIL_REDIRECT_TO=

MEETING_SMTP_USER=your_meeting_email
MEETING_SMTP_PASS=your_meeting_email_password_or_app_password
MEETING_MAIL_FROM=your_meeting_email
MEETING_MAIL_REDIRECT_TO=

GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=your_google_oauth_callback_url
GOOGLE_REFRESH_TOKEN=your_google_refresh_token
GOOGLE_CALENDAR_ENABLED=false
GOOGLE_CALENDAR_ID=primary
GOOGLE_TIMEZONE=Asia/Colombo
GOOGLE_INVITE_OVERRIDE_EMAIL=

STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret

REMINDER_TEST_MODE=false
```

### Frontend Environment Variables (`client/.env`)
```env
VITE_API_BASE_URL=http://localhost:5000
VITE_API_URL=http://localhost:5000
VITE_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
```

### 5. Start the Backend
From the `server/` folder, run:

```bash
npm run dev
```

The backend will run on:

`http://localhost:5000`

### 6. Start the Frontend
From the `client/` folder, run:

```bash
npm run dev
```

The frontend will run on:

`http://localhost:5173`

### 7. Verify Local Startup
After starting both applications:
- Open `http://localhost:5173` in the browser to view the frontend
- Open `http://localhost:5000` in the browser to confirm the backend shows `API running`

## Available Scripts

### Frontend (`client/package.json`)
- `npm run dev` - start development server
- `npm run build` - build production version
- `npm run test` - run frontend tests in watch mode
- `npm run test:run` - run frontend tests once
- `npm run test:coverage` - run frontend tests with coverage

### Backend (`server/package.json`)
- `npm run dev` - start backend with Nodemon
- `npm start` - start backend in production mode
- `npm test` - run all backend tests
- `npm run test:unit` - run backend unit tests
- `npm run test:integration` - run backend integration tests
- `npm run test:coverage` - run backend tests with coverage
- `npm run test:performance` - run Artillery performance tests

## Authentication
Most API endpoints are protected and require a JWT token.

### Authorization Header Format
```http
Authorization: Bearer <jwt_token>
```

### Authentication Process
1. The user logs in using `POST /api/auth/login`
2. The backend returns a JWT token
3. The frontend stores the token in local storage as `sep-token`
4. The frontend stores the logged-in user in local storage as `sep-user`
5. The token is sent with protected requests through the `Authorization` header

## API Endpoint Documentation

### Base URLs

#### Local
```text
http://localhost:5000/api
```

#### Production
```text
https://special-education-backend.onrender.com/api
```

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

## 1. Authentication Endpoints

### `POST /auth/login`
- Description: Authenticate a user and return a JWT token
- Authentication Required: No

#### Request Body
```json
{
  "email": "admin@example.com",
  "password": "12345678"
}
```

#### Success Response
```json
{
  "token": "jwt_token_here",
  "user": {
    "id": "661111111111111111111111",
    "username": "ADM001",
    "fullName": "Admin User",
    "email": "admin@example.com",
    "role": "ADMIN"
  }
}
```

### `GET /auth/me`
- Description: Get the currently logged-in user
- Authentication Required: Yes

#### Success Response
```json
{
  "user": {
    "_id": "661111111111111111111111",
    "username": "ADM001",
    "fullName": "Admin User",
    "email": "admin@example.com",
    "role": "ADMIN"
  }
}
```

### `PUT /auth/change-password`
- Description: Change the password of the current user
- Authentication Required: Yes

#### Request Body
```json
{
  "currentPassword": "OldPass@123",
  "newPassword": "NewPass@123"
}
```

#### Success Response
```json
{
  "message": "Password updated"
}
```

### `POST /auth/forgot-password`
- Description: Send a password reset email
- Authentication Required: No

#### Request Body
```json
{
  "email": "teacher@example.com"
}
```

### `POST /auth/reset-password`
- Description: Reset password using the email token
- Authentication Required: No

#### Request Body
```json
{
  "email": "teacher@example.com",
  "token": "reset_token",
  "newPassword": "NewPass@123"
}
```

## 2. User Management Endpoints
Access: `ADMIN` only

### `GET /users`
- Description: Get all users with filtering and pagination
- Authentication Required: Yes
- Authorized Role: `ADMIN`

#### Query Parameters
- `q` - search by name or email
- `role` - filter by `ADMIN`, `TEACHER`, or `PARENT`
- `isActive` - filter by active status
- `page`
- `limit`

#### Example Request
```http
GET /api/users?role=TEACHER&page=1&limit=10
Authorization: Bearer <jwt_token>
```

#### Success Response
```json
{
  "items": [],
  "page": 1,
  "limit": 10,
  "total": 25,
  "totalPages": 3
}
```

### `GET /users/:id`
- Description: Get one user by ID
- Authentication Required: Yes
- Authorized Role: `ADMIN`

### `POST /users`
- Description: Create a new user account
- Authentication Required: Yes
- Authorized Role: `ADMIN`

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

#### Success Response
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

### `PUT /users/:id`
- Description: Update user details
- Authentication Required: Yes
- Authorized Role: `ADMIN`

### `PUT /users/:id/reset-password`
- Description: Reset another user's password
- Authentication Required: Yes
- Authorized Role: `ADMIN`

#### Request Body
```json
{
  "newPassword": "Reset@123"
}
```

### `DELETE /users/:id`
- Description: Delete a teacher or parent if not linked to a student
- Authentication Required: Yes
- Authorized Role: `ADMIN`

## 3. Student Management Endpoints

### `GET /students`
- Description: Get all students
- Authentication Required: Yes
- Authorized Role: `ADMIN`

### `POST /students`
- Description: Create a student record with optional document uploads
- Authentication Required: Yes
- Authorized Role: `ADMIN`
- Content Type: `multipart/form-data`

#### Form Fields
- `fullName`
- `dob`
- `gender`
- `studentClass`
- `assignedTeacher`
- `category`
- `categoryOther`
- `primaryChallenges`
- `strengths`
- `termFeeAmount`
- `parentInfo` as JSON string
- `profileExtensions` as JSON string
- `emergencyUploads` files

#### Example `parentInfo`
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

### `PUT /students/:id`
- Description: Update a student record
- Authentication Required: Yes
- Authorized Role: `ADMIN`

### `DELETE /students/:id`
- Description: Delete a student record
- Authentication Required: Yes
- Authorized Role: `ADMIN`

### `GET /students/my/teacher`
- Description: Get students assigned to the currently logged-in teacher
- Authentication Required: Yes
- Authorized Role: `TEACHER`

### `GET /students/my/parent`
- Description: Get child records linked to the currently logged-in parent
- Authentication Required: Yes
- Authorized Role: `PARENT`

### `GET /students/:id`
- Description: Get one student with role-based access
- Authentication Required: Yes
- Authorized Roles: `ADMIN`, `TEACHER`, `PARENT`

### `POST /students/:id/notify-parent`
- Description: Send an email message to a student's parent
- Authentication Required: Yes
- Authorized Roles: `ADMIN`, `TEACHER`

#### Request Body
```json
{
  "subject": "Urgent Notice",
  "message": "Please contact the school immediately."
}
```

## 4. IEP Plan Endpoints

### `GET /iep-plans`
- Description: Get IEP plans
- Authentication Required: Yes

#### Role Access
- `TEACHER` - own plans
- `ADMIN` - all plans
- `PARENT` - active plans of linked child only

#### Query Parameters
- `studentId`
- `status`

### `POST /iep-plans`
- Description: Create a new IEP plan
- Authentication Required: Yes
- Authorized Role: `TEACHER`

#### Request Body Example
```json
{
  "planTitle": "Term 1 IEP",
  "studentId": "661111111111111111111111",
  "academicYear": "2025/2026",
  "startDate": "2026-01-10",
  "endDate": "2026-04-10",
  "planStatus": "DRAFT",
  "strengths": ["Visual learning"],
  "challenges": ["Reading fluency"],
  "priorityAreas": [
    {
      "category": "Academic",
      "description": "Reading support"
    }
  ],
  "goals": [
    {
      "goalTitle": "Improve reading",
      "goalCategory": "Reading",
      "baselineValue": 20,
      "targetValue": 40,
      "measurementUnit": "Words per minute",
      "measurementMethod": "Weekly assessment",
      "reviewDate": "2026-03-15"
    }
  ]
}
```

### `GET /iep-plans/:id`
- Description: Get one IEP plan
- Authentication Required: Yes
- Authorized Roles: `TEACHER`, `ADMIN`, `PARENT`

### `PUT /iep-plans/:id`
- Description: Update an IEP plan
- Authentication Required: Yes
- Authorized Role: `TEACHER`

### `DELETE /iep-plans/:id`
- Description: Archive an IEP plan and linked student activities
- Authentication Required: Yes
- Authorized Role: `TEACHER`

### `DELETE /iep-plans/:id/permanent`
- Description: Permanently delete an IEP plan
- Authentication Required: Yes
- Authorized Role: `ADMIN`

### `GET /iep-plans/review-options`
- Description: Get grouped review options for selected students
- Authentication Required: Yes
- Authorized Role: `TEACHER`

#### Query Parameter Example
```text
studentIds=id1,id2
```

## 5. Activity Endpoints

### `GET /activities`
- Description: Get activities
- Authentication Required: Yes
- Authorized Roles: `TEACHER`, `ADMIN`

#### Query Parameters
- `type`
- `search`
- `page`
- `limit`
- `includeInactive`

### `POST /activities`
- Description: Create a new activity
- Authentication Required: Yes
- Authorized Role: `TEACHER`

#### Request Body Example
```json
{
  "title": "Letter Matching",
  "description": "Match letters with images",
  "steps": "Show the image and ask the child to match the letter.",
  "type": "QUIZ",
  "resources": [],
  "requirements": [],
  "quiz": {
    "questions": [
      {
        "q": "Which image starts with A?",
        "options": [
          { "text": "Apple" },
          { "text": "Ball" },
          { "text": "Cat" },
          { "text": "Dog" }
        ],
        "correctIndexes": [0]
      }
    ]
  }
}
```

### `GET /activities/:id`
- Description: Get one activity
- Authentication Required: Yes
- Authorized Roles: `TEACHER`, `ADMIN`

### `PUT /activities/:id`
- Description: Update an activity
- Authentication Required: Yes
- Authorized Role: `TEACHER`

### `DELETE /activities/:id`
- Description: Soft delete an activity
- Authentication Required: Yes
- Authorized Role: `TEACHER`

### `DELETE /activities/:id/permanent`
- Description: Permanently delete an activity
- Authentication Required: Yes
- Authorized Role: `TEACHER`

### `POST /activities/:id/resources/upload`
- Description: Upload a file resource to an activity
- Authentication Required: Yes
- Authorized Role: `TEACHER`
- Content Type: `multipart/form-data`

### `PATCH /activities/:id/resources/:resourceId`
- Description: Update activity resource metadata
- Authentication Required: Yes
- Authorized Role: `TEACHER`

### `DELETE /activities/:id/resources/:resourceId`
- Description: Delete one activity resource
- Authentication Required: Yes
- Authorized Role: `TEACHER`

### `PUT /activities/:id/resources/:resourceId/replace-file`
- Description: Replace an uploaded file resource
- Authentication Required: Yes
- Authorized Role: `TEACHER`

### `POST /activities/:id/quiz-media/upload`
- Description: Upload quiz media
- Authentication Required: Yes
- Authorized Role: `TEACHER`

### `DELETE /activities/:id/quiz-media`
- Description: Delete quiz media
- Authentication Required: Yes
- Authorized Role: `TEACHER`

#### Query Parameters
- `questionIndex`
- `optionIndex`
- `mediaIndex`

## 6. Student Activity Endpoints

### `POST /student-activities/assign-to-iep`
- Description: Assign an activity to an IEP goal
- Authentication Required: Yes
- Authorized Role: `TEACHER`

#### Request Body
```json
{
  "iepId": "661111111111111111111111",
  "studentId": "662222222222222222222222",
  "activityId": "663333333333333333333333",
  "goalId": "664444444444444444444444",
  "dueDate": "2026-04-20T10:00:00.000Z",
  "activityMode": "HOMEWORK"
}
```

### `GET /student-activities/:id`
- Description: Get one assigned activity
- Authentication Required: Yes
- Authorized Roles: `TEACHER`, `PARENT`, `ADMIN`

### `GET /student-activities/by-iep/:iepId`
- Description: Get assignments under one IEP plan
- Authentication Required: Yes
- Authorized Roles: `TEACHER`, `PARENT`, `ADMIN`

### `GET /student-activities/teacher/:teacherId`
- Description: Get activities assigned to a teacher
- Authentication Required: Yes
- Authorized Role: `TEACHER`

### `GET /student-activities/parent/:parentId`
- Description: Get assignments for a parent's child
- Authentication Required: Yes
- Authorized Role: `PARENT`

### `PATCH /student-activities/:id/assignment`
- Description: Update assignment details
- Authentication Required: Yes
- Authorized Role: `TEACHER`

### `PATCH /student-activities/:id/unassign`
- Description: Soft-unassign a student activity
- Authentication Required: Yes
- Authorized Role: `TEACHER`

### `PATCH /student-activities/:id/tick-done`
- Description: Mark home support as completed
- Authentication Required: Yes
- Authorized Roles: `TEACHER`, `PARENT`

### `POST /student-activities/:id/quiz-attempt`
- Description: Submit quiz answers
- Authentication Required: Yes
- Authorized Roles: `TEACHER`, `PARENT`

### `POST /student-activities/:id/submit`
- Description: Submit work files for an assignment
- Authentication Required: Yes
- Authorized Roles: `TEACHER`, `PARENT`
- Content Type: `multipart/form-data`

### `PATCH /student-activities/:id/submissions/note`
- Description: Update submission note
- Authentication Required: Yes
- Authorized Roles: `TEACHER`, `PARENT`

### `DELETE /student-activities/:id/submissions`
- Description: Delete one submission
- Authentication Required: Yes
- Authorized Roles: `TEACHER`, `PARENT`

### `DELETE /student-activities/:id/submissions/all`
- Description: Delete all submissions
- Authentication Required: Yes
- Authorized Roles: `TEACHER`, `PARENT`

### `PATCH /student-activities/:id/feedback`
- Description: Add teacher feedback
- Authentication Required: Yes
- Authorized Role: `TEACHER`

### `PATCH /student-activities/:id/mark-complete`
- Description: Mark assignment as completed
- Authentication Required: Yes
- Authorized Role: `TEACHER`

### `GET /student-activities/admin/all`
- Description: View all student activities for audit purposes
- Authentication Required: Yes
- Authorized Role: `ADMIN`

### `GET /student-activities/admin/student/:studentId`
- Description: View all student activities of one student
- Authentication Required: Yes
- Authorized Role: `ADMIN`

### `DELETE /student-activities/:id/permanent`
- Description: Permanently delete a student activity
- Authentication Required: Yes
- Authorized Role: `TEACHER`

## 7. Meeting Endpoints

### `GET /meetings`
- Description: Get meetings for the current user
- Authentication Required: Yes
- Authorized Roles: `ADMIN`, `TEACHER`, `PARENT`

#### Query Parameters
- `q`
- `meetingType`
- `listStatus`

### `GET /meetings/my/parent`
- Description: Get parent meeting overview with child details
- Authentication Required: Yes
- Authorized Role: `PARENT`

### `POST /meetings`
- Description: Create a meeting
- Authentication Required: Yes
- Authorized Roles: `ADMIN`, `TEACHER`

#### Request Body Example
```json
{
  "title": "Term Review Meeting",
  "meetingType": "REVIEW",
  "students": ["661111111111111111111111"],
  "startAt": "2026-04-20T09:00:00.000Z",
  "endAt": "2026-04-20T09:30:00.000Z",
  "platform": "GOOGLE_MEET",
  "meetingLink": "https://meet.google.com/abc-defg-hij",
  "reminderOption": "BEFORE_24H",
  "agendaNotes": "Discuss student progress",
  "objectives": "Review goal completion",
  "reviewLinks": [
    {
      "studentId": "661111111111111111111111",
      "iepPlanIds": ["662222222222222222222222"]
    }
  ]
}
```

### `GET /meetings/:id`
- Description: Get one meeting
- Authentication Required: Yes
- Authorized Roles: `ADMIN`, `TEACHER`, `PARENT`

### `PUT /meetings/:id`
- Description: Update a meeting before it starts
- Authentication Required: Yes
- Authorized Roles: `ADMIN`, `TEACHER`

### `DELETE /meetings/:id`
- Description: Delete a meeting
- Authentication Required: Yes
- Authorized Roles: `ADMIN`, `TEACHER`

### `PUT /meetings/:id/recording`
- Description: Add a completed meeting recording URL
- Authentication Required: Yes
- Authorized Roles: `ADMIN`, `TEACHER`

#### Request Body
```json
{
  "recordingUrl": "https://www.youtube.com/watch?v=example",
  "recordingTitle": "Parent Consultation Recording",
  "recordingNotes": "Session recap"
}
```

### `DELETE /meetings/:id/recording`
- Description: Remove a meeting recording
- Authentication Required: Yes
- Authorized Roles: `ADMIN`, `TEACHER`

## 8. Payment Endpoints

### `POST /payments/students/:id/slip`
- Description: Upload a payment slip
- Authentication Required: Yes
- Authorized Role: `PARENT`
- Content Type: `multipart/form-data`
- File Field: `slip`

### `PUT /payments/students/:id/approve`
- Description: Approve a payment slip
- Authentication Required: Yes
- Authorized Role: `ADMIN`

### `PUT /payments/students/:id/reject`
- Description: Reject a payment slip
- Authentication Required: Yes
- Authorized Role: `ADMIN`

### `POST /payments/stripe/checkout-session`
- Description: Create a Stripe checkout session
- Authentication Required: Yes
- Authorized Role: `PARENT`

#### Request Body
```json
{
  "studentId": "661111111111111111111111"
}
```

#### Success Response
```json
{
  "url": "https://checkout.stripe.com/..."
}
```

### `POST /payments/stripe/webhook`
- Description: Stripe webhook endpoint used for payment confirmation
- Authentication: Stripe signature verification

#### Notes
- Uses raw request body
- Updates payment status to `PAID_AUTO` after successful checkout

## 9. IEP Progress Endpoints

### `GET /iep-progress/:iepId/summary`
- Description: Get progress analytics of one IEP plan
- Authentication Required: Yes
- Authorized Roles: `TEACHER`, `PARENT`, `ADMIN`

### `GET /iep-progress/:iepId/report.pdf`
- Description: Download the IEP progress PDF report
- Authentication Required: Yes
- Authorized Roles: `TEACHER`, `PARENT`, `ADMIN`
- Response Type: PDF file

## 10. Auxiliary Endpoints

### `GET /`
- Description: Backend health check route
- Authentication Required: No

#### Response
```text
API running
```

### Other Supporting Routes
- `/api/translate`
- `/api/google`
- `/api/test-mail`

## Example API Usage

### Example 1: Login
Use this endpoint to log in and receive a JWT token.

- Method: `POST`
- URL: `http://localhost:5000/api/auth/login`

#### Request Body
```json
{
  "email": "admin@example.com",
  "password": "12345678"
}
```

#### Example Success Response
```json
{
  "token": "jwt_token_here",
  "user": {
    "id": "661111111111111111111111",
    "username": "ADM001",
    "fullName": "Admin User",
    "email": "admin@example.com",
    "role": "ADMIN"
  }
}
```

### Example 2: Access a Protected Endpoint
After login, use the returned JWT token in the request header.

- Method: `GET`
- URL: `http://localhost:5000/api/students`

#### Required Header
```http
Authorization: Bearer <jwt_token>
```

## Testing

### Frontend Tests
From the `client/` folder:

```bash
npm run test:run
```

### Backend Unit and Integration Tests
From the `server/` folder:

```bash
npm test
```

### Performance Tests
From the `server/` folder:

```bash
npm run test:performance
```

Or run module-specific performance tests:

```bash
npm run test:perf:activity
npm run test:perf:studentActivity
npm run test:perf:meeting
npm run test:perf:iep
npm run test:perf:student
npm run test:perf:user
```

## Notes
- The frontend uses local storage for session persistence
- Uploaded files are served through `/uploads`
- Meeting reminders are scheduled on the backend after the database connection is established
- Stripe webhook processing requires correct production webhook configuration
