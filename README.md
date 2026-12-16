# CampusFlow — School Management + Learning System (Class 1-12)

MERN stack: React (Vite) + Node/Express + MongoDB.

## Run
```bash
# 1) Backend
cd backend
cp .env.example .env        # fill MONGO_URI, JWT_SECRET, ADMIN_INITIAL_PASSWORD
npm install
npm run seed:admin          # creates admin  CFADMIN01
npm run dev                 # http://localhost:5000

# 2) Frontend
cd ../frontend
npm install
npm run dev                 # http://localhost:5173
```

## Login pages
| URL | Who |
|---|---|
| `/login` | Student / Teacher (two tabs) |
| `/admin` | Admin only |

IDs: Student `CF2026S0001`, Teacher `CF2026T0001`, Admin `CFADMIN01`.
Admin registers a student/teacher -> ID + temporary password is shown once (print slip).
First login forces a password change. Forgot password -> admin resets it.

## ID card
Generated automatically once the profile is 100% complete (photo, father's name, DOB,
address, phone + class/designation). Student card = blue, Teacher card = green.
Download PNG / PDF, print, bulk print (Admin -> ID Cards).
