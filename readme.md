# After School Hub — Backend

The Express.js + MongoDB REST API that powers the After School Hub frontend. It serves the lesson catalogue, stores customer orders, and exposes instructor and enrolment data.

The Vue.js frontend lives in a separate repository and calls this API over HTTP.

---

## Table of Contents

- [After School Hub — Backend](#after-school-hub--backend)
  - [Table of Contents](#table-of-contents)
  - [Technology Stack](#technology-stack)
  - [Project Structure](#project-structure)
  - [Getting Started](#getting-started)
    - [Prerequisites](#prerequisites)
    - [Environment Variables](#environment-variables)
    - [Running the Server](#running-the-server)
  - [API Routes](#api-routes)
    - [Postman API Routes test](#postman-api-routes-test)
  - [Database](#database)
  - [Middleware](#middleware)
  - [Deployment](#deployment)
  - [Attribution \& Credits](#attribution--credits)

---

## Technology Stack

- **Runtime:** Node.js
- **Web Framework:** [Express.js 5](https://expressjs.com/)
- **Database Driver:** [MongoDB Node.js driver](https://www.mongodb.com/docs/drivers/node/)
- **Database:** MongoDB Atlas
- **Dev Tool:** [nodemon](https://nodemon.io/) (auto-restart on file changes)

---

## Project Structure

```text
CST3144-CW1-After-School-Hub-Back-End/
├── server.js              # Express app: middleware, REST routes, MongoDB connection
├── lessons.js             # Lesson data (21 lessons) synced to MongoDB on startup
├── instructors.js         # Instructor data (13 instructors) synced to MongoDB on startup
├── public/
│   └── images/            # Lesson images served statically at /images
├── package.json           # Project dependencies and scripts
├── package-lock.json      # Project dependency lock file
└── readme.md              # Project documentation
```

---

## Getting Started

### Prerequisites

- Node.js installed
- A MongoDB Atlas connection string

### Environment Variables

The server reads configuration from environment variables (no hardcoded fallbacks):

| Variable      | Description                                                                                         |
| ------------- | --------------------------------------------------------------------------------------------------- |
| `PORT`        | Port the server listens on (Render assigns this automatically in production)                        |
| `MONGODB_URI` | MongoDB Atlas connection string, e.g. `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/` |

Example (PowerShell):

```powershell
$env:PORT="3000"
$env:MONGODB_URI="mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/"
```

### Running the Server

```bash
npm install
npm start        # runs nodemon server.js
# or
npm run dev      # also runs nodemon server.js
```

On startup the server prints:

```
Connected successfully to MongoDB
Synced 21 lessons
Synced 13 instructors
Server running on http://localhost:3000
```

---

## API Routes

| Method | Endpoint | Description | Example Body |
| -------- | ---------- | ------------- | -------------- |
| GET | `/lessons` | Returns all lessons as JSON | — |
| PUT | `/lessons/:id` | Updates any attribute of a lesson by its numeric ID | `{ "space": 4 }` |
| POST | `/orders` | Saves a new order (validates name = letters only, phone = digits only) | `{ "name": "John Doe", "phone": "07123456789", "lessonIds": [1001], "spaces": 1 }` |
| GET | `/enrolment/:lessonid` | Returns the number of slots already purchased for a lesson | — |
| GET | `/search?q=...` | Searches lessons across title, subject, location, price, space, instructor and topics | — |
| GET | `/instructors` | Returns all instructors (first name, last name, lesson IDs) | — |
| GET | `/instructors/:instructorId/lessons` | Returns one instructor and the lessons they teach | — |

Lesson images are served at `GET /images/<filename>`; a missing file returns `404 Image not found`.

### Postman API Routes test

| Method | Endpoint | Raw JSON Input |
| ------- | ------ | ------ |
| GET | `https://m01039337-after-school-onrender-com.onrender.com/lessons` | N/A |
| PUT | `https://m01039337-after-school-onrender-com.onrender.com/lessons/1001` | { "space": 4 } |
| POST | `https://m01039337-after-school-onrender-com.onrender.com/orders` | { "name": "John Doe", "phone": "07123456789", "lessonIds": [1001], "spaces": 1 } |
| GET | `https://m01039337-after-school-onrender-com.onrender.com/enrolment/1001` | N/A |
| GET | `https://m01039337-after-school-onrender-com.onrender.com/search?q=math` | N/A |
| GET | `https://m01039337-after-school-onrender-com.onrender.com/instructors` | N/A |
| GET | `https://m01039337-after-school-onrender-com.onrender.com/instructors/1/lessons` | N/A |
| GET | `https://m01039337-after-school-onrender-com.onrender.com/images/math.png` | N/A |

---

## Database

MongoDB Atlas database `webstore` with three collections:

| Collection | Fields |
|------------|--------|
| `lessons` | `id`, `title`, `description`, `subject`, `instructor`, `instructorId`, `topics`, `level`, `location`, `price`, `image`, `space`, `rating` |
| `orders` | `name`, `phone`, `lessonIds`, `spaces`, `createdAt` |
| `instructors` | `id`, `firstName`, `lastName`, `lessonIds` |

Lessons and instructors are upserted from `lessons.js` / `instructors.js` on every startup, so the database stays in sync with the source data without creating duplicates.

---

## Middleware

- **Logger** — logs every request as `timestamp - METHOD URL` to the server console.
- **CORS** — allows cross-origin requests from the frontend (GitHub Pages).
- **JSON body parser** — `express.json()` populates `req.body` for POST/PUT.
- **Static files** — serves lesson images from `public/images`.
- **Error handler** — global 4-parameter middleware returning a JSON error response.

---

## Deployment

Deployed on [Render](https://render.com/):

1. Push this repository to GitHub.
2. Create a Render Web Service pointing at the repository.
3. Set `MONGODB_URI` in the Render dashboard (Render provides `PORT` automatically).
4. Build command: `npm install`; start command: `npm start`.

---

## Attribution & Credits

- Coursework specification: Middlesex University Dubai — CST3144 Full Stack Development.
- Course subject icons: [Icons8](https://icons8.com/).
- UI icons and glyphs: [Font Awesome](https://fontawesome.com/).
