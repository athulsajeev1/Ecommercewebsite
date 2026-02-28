# Online Service Booking and Management System

A production-ready FastAPI backend for service booking platforms (Salons, Doctors, Home Services, etc.).

## Features
- **Role-Based Access Control**: User, Provider, Admin.
- **Service Management**: Providers can create and manage services.
- **Smart Booking**: Conflict detection to prevent overlapping bookings.
- **Admin Analytics**: Platform-wide statistics on users, bookings, and revenue.
- **Clean Architecture**: Modular structure with dependency injection.

## Project Structure
```
app/
 ├── main.py          # Entry point
 ├── database.py      # DB config (SQLAlchemy 2.0 Async)
 ├── config.py        # Settings via Pydantic
 ├── models/          # DB Models (Base, User, Service, Booking)
 ├── schemas/         # Pydantic Schemas
 ├── crud/            # CRUD operations
 ├── routes/          # API Route handlers
 ├── auth/            # JWT & Role Logic
 ├── services/        # Business Logic (Booking Conflict)
 └── utils/           # Logging & Helpers
```

## Setup Instructions

### 1. Prerequisites
- Python 3.9+
- Pip

### 2. Installation
```bash
# Install dependencies
pip install -r requirements.txt
```

### 3. Environment Config
The project comes with a `.env` file for development. You can modify `SECRET_KEY` and `DATABASE_URL` (SQLite by default).

### 4. Run the Application
```bash
uvicorn app.main:app --reload
```

### 5. API Documentation
Once running, visit:
- Swagger UI: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- Redoc: [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)

## Example API Requests

### Register a Provider
**POST** `/auth/register`
```json
{
  "full_name": "John Doe",
  "email": "provider@example.com",
  "password": "password123",
  "role": "provider"
}
```

### Login
**POST** `/auth/login` (Form-data)
- `username`: `provider@example.com`
- `password`: `password123`

### Create a Service (Provider Only)
**POST** `/services/` (Bearer Token)
```json
{
  "name": "Haircut",
  "category": "Salon",
  "price": 50.0,
  "duration": 30,
  "description": "Professional haircut service"
}
```

### Book a Service (User)
**POST** `/bookings/` (Bearer Token)
```json
{
  "service_id": 1,
  "start_time": "2026-03-01T10:00:00"
}
```
> Note: If you try to book overlapping slots, the system will return a 400 Error.
