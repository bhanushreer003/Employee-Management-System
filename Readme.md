# Employee Management System (EMS)

A web-based Employee Management System built using Python, Flask, SQLite, HTML, CSS, and JavaScript. The application helps manage employee information, attendance, leave applications, departments, and reports through a role-based interface.

## Features

### 1. Authentication and Role-Based Access
- Login and logout
- Admin, HR, and Employee roles
- Role-based access permissions
- Session-based authentication

### 2. Employee Management
- Add, view, edit, and delete employee records
- Employee profile management
- Employee-specific data access

### 3. Attendance Management
- Record and manage employee attendance
- Attendance statuses: Present, Absent, Half Day, and Work From Home
- Attendance tracking and reporting

### 4. Leave Management
- Submit employee leave applications
- Track Pending, Approved, Rejected, and Cancelled leave requests
- HR/Admin leave approval and rejection
- Monthly leave calendar
- View employee leave dates, statuses, and reasons
- Karnataka government holidays for 2026 displayed on the calendar

### 5. Department Management
- Add and manage departments
- Organize employee records by department

### 6. Dashboard and Reports
- Employee and department summaries
- Attendance statistics
- Leave statistics
- Employee reports
- Attendance reports
- Leave reports

### 7. User Account Management
- Manage application user accounts
- Associate login accounts with employee records
- Change user passwords
- Role-based account access

### 8. User Interface
- Dark mode
- Monthly calendar navigation
- Search and filtering features

## Technologies Used

- Python
- Flask
- SQLite
- HTML
- CSS
- JavaScript
- Git and GitHub

## Installation and Setup

### Prerequisites

- Python installed on your computer
- pip package manager
- Git (optional)

### Step 1: Clone the Repository

Replace the repository URL with your actual GitHub repository URL.

git clone YOUR_GITHUB_REPOSITORY_URL

Move into the project folder.

cd YOUR_PROJECT_FOLDER

### Step 2: Create a Virtual Environment

python -m venv .venv

### Step 3: Activate the Virtual Environment

For Windows:

.venv\Scripts\activate

### Step 4: Install Dependencies

python -m pip install -r requirements.txt

### Step 5: Run the Application

python app.py

### Step 6: Open the Application

Open your browser and visit:

http://127.0.0.1:5000

Ensure the database tables and a demo login account are initialized before using the application.

## Security

- Do not publish real employee information or company records.
- Never upload passwords, secret keys, or private environment files.
- Keep databases containing private information out of the public repository.
- Use fictional employee data and dedicated demo accounts for testing.
- The Flask development server is intended for local development and testing, not production deployment.

## Future Improvements

- Automated testing
- Database backup and restore
- Enhanced reporting
- Production deployment

## Author

Developed as a project to practise Python, Flask, SQLite, frontend development, authentication, and employee management workflows.