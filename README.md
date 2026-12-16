# Student Management REST API

## Setup
1. Install Node.js LTS and MongoDB Atlas (or local MongoDB).
2. In this folder run `npm install`.
3. Copy `.env.example` to `.env` and fill in your MongoDB URI and two long, different JWT secrets.
4. Run `npm run dev`.
5. Test `http://localhost:3001/health` in a browser. Expected: `{"status":"ok"}`.

## Authentication
- `POST /api/auth/register` JSON: `{ "name":"Student", "email":"student@example.com", "password":"password123" }`
- `POST /api/auth/login` JSON: `{ "email":"student@example.com", "password":"password123" }`
- `POST /api/auth/refresh` JSON: `{ "refreshToken":"..." }`
Copy the returned access token. All `/api/students` routes require header `Authorization: Bearer YOUR_ACCESS_TOKEN`.

## Student endpoints
- `GET /api/students?page=1&limit=10&search=me&sort=marks`
- `GET /api/students/:id`
- `POST /api/students` JSON: `{ "name":"Meera", "rollNumber":"ISE001", "email":"meera@example.com", "marks":[{"subject":"DBMS","score":88}] }`
- `PUT /api/students/:id` full replacement
- `PATCH /api/students/:id` partial update
- `DELETE /api/students/:id` returns 204

## Security
Helmet headers, JSON body size limit, rate limiting, input validation, bcrypt password hashing, and JWT authentication are included. Keep `.env` private; never upload it to GitHub.
