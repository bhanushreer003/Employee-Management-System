from flask import Flask, request, jsonify, send_from_directory, session
import sqlite3
import os

from werkzeug.security import generate_password_hash, check_password_hash

app = Flask(__name__)

app.secret_key = os.environ.get(
    "SECRET_KEY",
    "ems-local-development-secret-key"
)

# app = Flask(__name__)

# DATABASE = "employees.db"

DATABASE = "employees.db"


# ============================================================
# DATABASE CONNECTION
# ============================================================


def get_db_connection():
    conn = sqlite3.connect(
        DATABASE,
        timeout=20
    )
    conn.row_factory = sqlite3.Row
    return conn


# ============================================================
# INITIALIZE DATABASE
# ============================================================

def init_database():

    conn = get_db_connection()

    # --------------------------------------------------------
    # Employees Table
    # --------------------------------------------------------

    conn.execute("""
        CREATE TABLE IF NOT EXISTS employees (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            department TEXT NOT NULL,
            position TEXT NOT NULL,
            email TEXT,
            phone TEXT,
            joiningDate TEXT,
            status TEXT NOT NULL,
            photo TEXT
        )
    """)
    
    
    # --------------------------------------------------------
    # Users / Login Table
    # --------------------------------------------------------

    conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL,
            employee_id TEXT
        )
    """)

    # --------------------------------------------------------
    # Add photo column to old database if required
    # --------------------------------------------------------

    columns = conn.execute(
        "PRAGMA table_info(employees)"
    ).fetchall()

    column_names = [
        column["name"]
        for column in columns
    ]

    if "photo" not in column_names:

        conn.execute(
            "ALTER TABLE employees ADD COLUMN photo TEXT"
        )

        print("Database updated: photo column added.")

    # --------------------------------------------------------
    # Attendance Table
    # --------------------------------------------------------

    conn.execute("""
        CREATE TABLE IF NOT EXISTS attendance (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            employee_id TEXT NOT NULL,
            date TEXT NOT NULL,
            status TEXT NOT NULL,
            check_in TEXT,
            check_out TEXT,
            remarks TEXT,
            UNIQUE(employee_id, date)
        )
    """)
    
    
    # --------------------------------------------------------
    # Create default HR account if no users exist
    # --------------------------------------------------------

    user_count = conn.execute(
        "SELECT COUNT(*) FROM users"
    ).fetchone()[0]

    if user_count == 0:

        conn.execute("""
            INSERT INTO users
            (
                username,
                password_hash,
                role,
                employee_id
            )
            VALUES (?, ?, ?, ?)
        """, (
            "admin",
            generate_password_hash("admin123"),
            "admin",
            None
        ))

        print("Default admin account created.")
        print("Username: admin")
        print("Password: admin123")
        

    # --------------------------------------------------------
    # Leave Table
    # --------------------------------------------------------

    conn.execute("""
        CREATE TABLE IF NOT EXISTS leaves (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            employee_id TEXT NOT NULL,
            leave_type TEXT NOT NULL,
            from_date TEXT NOT NULL,
            to_date TEXT NOT NULL,
            reason TEXT,
            status TEXT NOT NULL DEFAULT 'Pending'
        )
    """)

    # --------------------------------------------------------
    # Departments Table
    # --------------------------------------------------------

    conn.execute("""
        CREATE TABLE IF NOT EXISTS departments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            description TEXT
        )
    """)

    # --------------------------------------------------------
    # IMPORTANT:
    # Synchronize departments already used by employees
    #
    # Example:
    # If EMP001 already has department "IT",
    # make sure "IT" also exists in departments table.
    # --------------------------------------------------------

    employee_departments = conn.execute("""
        SELECT DISTINCT department
        FROM employees
        WHERE department IS NOT NULL
        AND TRIM(department) <> ''
    """).fetchall()

    for row in employee_departments:

        department_name = row["department"].strip()

        conn.execute("""
            INSERT OR IGNORE INTO departments
            (
                name,
                description
            )
            VALUES (?, ?)
        """, (
            department_name,
            ""
        ))

    conn.commit()
    conn.close()


# ============================================================
# HOME / FRONTEND
# ============================================================

@app.route("/")
def home():
    return send_from_directory(".", "index.html")


@app.route("/<path:filename>")
def serve_frontend(filename):
    return send_from_directory(".", filename)


# ============================================================
# EMPLOYEE MANAGEMENT
# ============================================================

# ------------------------------------------------------------
# GET ALL EMPLOYEES
# ------------------------------------------------------------

@app.route("/api/employees", methods=["GET"])
def get_employees():

    if "user_id" not in session:
        return jsonify({
            "error": "Login required."
        }), 401

    conn = get_db_connection()

    # Employee can see only their own record
    if session.get("role") == "employee":

        employee_id = session.get("employee_id")

        employees = conn.execute(
            """
            SELECT *
            FROM employees
            WHERE id = ?
            ORDER BY rowid
            """,
            (employee_id,)
        ).fetchall()

    else:

        # Admin and HR can see all employees
        employees = conn.execute(
            "SELECT * FROM employees ORDER BY rowid"
        ).fetchall()

    conn.close()

    return jsonify([
        dict(employee)
        for employee in employees
    ])

# ------------------------------------------------------------
# GENERATE EMPLOYEE ID
# ------------------------------------------------------------

def generate_employee_id():

    conn = get_db_connection()

    employees = conn.execute(
        "SELECT id FROM employees"
    ).fetchall()

    conn.close()

    highest_number = 0

    for employee in employees:

        employee_id = str(employee["id"])

        if employee_id.startswith("EMP"):

            try:

                number = int(
                    employee_id[3:]
                )

                if number > highest_number:
                    highest_number = number

            except ValueError:
                pass

    return (
        "EMP" +
        str(highest_number + 1).zfill(3)
    )


# ------------------------------------------------------------
# ADD EMPLOYEE
# ------------------------------------------------------------

@app.route("/api/employees", methods=["POST"])
def add_employee():
    
    # access = role_required("admin", "hr")
    access = role_required("admin", "hr", "management")

    if access:
        return access
    

    data = request.get_json()

    if not data:

        return jsonify({
            "error": "No employee data received."
        }), 400

    name = data.get(
        "name",
        ""
    ).strip()

    department = data.get(
        "department",
        ""
    ).strip()

    position = data.get(
        "position",
        ""
    ).strip()

    email = data.get(
        "email",
        ""
    ).strip()

    phone = data.get(
        "phone",
        ""
    ).strip()

    joining_date = data.get(
        "joiningDate",
        ""
    )

    status = data.get(
        "status",
        "Active"
    )

    photo = data.get(
        "photo",
        ""
    )

    if not name or not department or not position:

        return jsonify({
            "error":
                "Name, Department and Position are required."
        }), 400

    employee_id = generate_employee_id()

    conn = get_db_connection()


    # --------------------------------------------------------
    # Automatically create department if it does not exist
    # --------------------------------------------------------

    conn.execute("""
        INSERT OR IGNORE INTO departments
        (
            name,
            description
        )
        VALUES (?, ?)
    """, (
        department,
        ""
    ))

    # --------------------------------------------------------
    # Insert employee
    # --------------------------------------------------------

    conn.execute("""
        INSERT INTO employees
        (
            id,
            name,
            department,
            position,
            email,
            phone,
            joiningDate,
            status,
            photo
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        employee_id,
        name,
        department,
        position,
        email,
        phone,
        joining_date,
        status,
        photo
    ))

    conn.commit()
    conn.close()

    return jsonify({
        "message":
            "Employee added successfully!",
        "id":
            employee_id
    }), 201


# ------------------------------------------------------------
# UPDATE EMPLOYEE
# ------------------------------------------------------------

@app.route("/api/employees/<employee_id>", methods=["PUT"])
def update_employee(employee_id):
    
    
    if session.get("role") == "employee":
        access = employee_access_required(employee_id)

        if access:
            return access

    else:
        # access = role_required("admin", "hr")
        access = role_required("admin", "hr", "management")

        if access:
            return access

    data = request.get_json()

    if not data:

        return jsonify({
            "error": "No employee data received."
        }), 400

    name = data.get(
        "name",
        ""
    ).strip()

    department = data.get(
        "department",
        ""
    ).strip()

    position = data.get(
        "position",
        ""
    ).strip()

    email = data.get(
        "email",
        ""
    ).strip()

    phone = data.get(
        "phone",
        ""
    ).strip()

    joining_date = data.get(
        "joiningDate",
        ""
    )

    status = data.get(
        "status",
        "Active"
    )

    photo = data.get(
        "photo",
        None
    )

    if not name or not department or not position:

        return jsonify({
            "error":
                "Name, Department and Position are required."
        }), 400

    conn = get_db_connection()

    # --------------------------------------------------------
    # Check employee
    # --------------------------------------------------------

    employee = conn.execute(
        "SELECT * FROM employees WHERE id = ?",
        (str(employee_id),)
    ).fetchone()

    if not employee:

        conn.close()

        return jsonify({
            "error": "Employee not found."
        }), 404

    # --------------------------------------------------------
    # Automatically create new department if required
    # --------------------------------------------------------

    conn.execute("""
        INSERT OR IGNORE INTO departments
        (
            name,
            description
        )
        VALUES (?, ?)
    """, (
        department,
        ""
    ))

    # --------------------------------------------------------
    # Keep old photo when no new photo is selected
    # --------------------------------------------------------

    if photo is None:

        conn.execute("""
            UPDATE employees

            SET
                name = ?,
                department = ?,
                position = ?,
                email = ?,
                phone = ?,
                joiningDate = ?,
                status = ?

            WHERE id = ?
        """, (
            name,
            department,
            position,
            email,
            phone,
            joining_date,
            status,
            str(employee_id)
        ))

    else:

        conn.execute("""
            UPDATE employees

            SET
                name = ?,
                department = ?,
                position = ?,
                email = ?,
                phone = ?,
                joiningDate = ?,
                status = ?,
                photo = ?

            WHERE id = ?
        """, (
            name,
            department,
            position,
            email,
            phone,
            joining_date,
            status,
            photo,
            str(employee_id)
        ))

    conn.commit()
    conn.close()

    return jsonify({
        "message":
            "Employee updated successfully!"
    })


# ------------------------------------------------------------
# DELETE EMPLOYEE
# ------------------------------------------------------------

@app.route("/api/employees/<employee_id>", methods=["DELETE"])
def delete_employee(employee_id):
    
    # access = role_required("admin", "hr")
    access = role_required("admin", "hr", "management")

    if access:
        return access

    employee_id = str(employee_id)

    conn = get_db_connection()

    employee = conn.execute(
        "SELECT * FROM employees WHERE id = ?",
        (employee_id,)
    ).fetchone()

    if not employee:

        conn.close()

        return jsonify({
            "error": "Employee not found."
        }), 404

    # --------------------------------------------------------
    # Delete related attendance records
    # --------------------------------------------------------

    conn.execute(
        "DELETE FROM attendance WHERE employee_id = ?",
        (employee_id,)
    )

    # --------------------------------------------------------
    # Delete related leave records
    # --------------------------------------------------------

    conn.execute(
        "DELETE FROM leaves WHERE employee_id = ?",
        (employee_id,)
    )

    # --------------------------------------------------------
    # Delete employee
    # --------------------------------------------------------

    conn.execute(
        "DELETE FROM employees WHERE id = ?",
        (employee_id,)
    )

    conn.commit()
    conn.close()

    return jsonify({
        "message":
            "Employee deleted successfully!"
    })


# ============================================================
# ATTENDANCE MANAGEMENT
# ============================================================


# ------------------------------------------------------------
# GET ATTENDANCE
# ------------------------------------------------------------

@app.route("/api/attendance", methods=["GET"])
def get_attendance():

    if "user_id" not in session:
        return jsonify({
            "error": "Login required."
        }), 401

    conn = get_db_connection()

    # Employee can see only their own attendance
    if session.get("role") == "employee":

        employee_id = session.get("employee_id")

        attendance = conn.execute(
            """
            SELECT
                attendance.*,
                employees.name AS employee_name
            FROM attendance
            LEFT JOIN employees
                ON attendance.employee_id = employees.id
            WHERE attendance.employee_id = ?
            ORDER BY attendance.date DESC
            """,
            (employee_id,)
        ).fetchall()

    else:

        # Admin and HR can see all attendance
        attendance = conn.execute(
            """
            SELECT
                attendance.*,
                employees.name AS employee_name
            FROM attendance
            LEFT JOIN employees
                ON attendance.employee_id = employees.id
            ORDER BY attendance.date DESC
            """
        ).fetchall()

    conn.close()

    return jsonify([
        dict(record)
        for record in attendance
    ])
    
    
    
# ------------------------------------------------------------
# MARK ATTENDANCE
# ------------------------------------------------------------

@app.route("/api/attendance", methods=["POST"])
def add_attendance():
    
    # access = role_required("admin", "hr")
    access = role_required("admin", "hr", "management")

    if access:
        return access

    try:

        data = request.get_json()

        print("\n===================================")
        print("ATTENDANCE POST REQUEST")
        print("Received data:", data)
        print("===================================")

        if not data:
            return jsonify({
                "error": "No attendance data received."
            }), 400

        employee_id = str(
            data.get("employeeId", "")
        ).strip()

        date = str(
            data.get("date", "")
        ).strip()

        status = str(
            data.get("status", "")
        ).strip()

        check_in = str(
            data.get("checkIn", "")
        ).strip()

        check_out = str(
            data.get("checkOut", "")
        ).strip()

        remarks = str(
            data.get("remarks", "")
        ).strip()

        print("Employee ID:", employee_id)
        print("Date:", date)
        print("Status:", status)
        print("Check In:", check_in)
        print("Check Out:", check_out)
        print("Remarks:", remarks)

        if not employee_id:
            return jsonify({
                "error": "Employee is required."
            }), 400

        if not date:
            return jsonify({
                "error": "Date is required."
            }), 400

        if not status:
            return jsonify({
                "error": "Attendance status is required."
            }), 400

        conn = get_db_connection()

        employee = conn.execute(
            """
            SELECT id, name
            FROM employees
            WHERE CAST(id AS TEXT) = ?
            """,
            (employee_id,)
        ).fetchone()

        print("Employee found:", employee)

        if not employee:

            conn.close()

            print(
                "ERROR: Employee not found:",
                employee_id
            )

            return jsonify({
                "error":
                    f"Employee '{employee_id}' not found."
            }), 404

        try:

            conn.execute(
                """
                INSERT INTO attendance
                (
                    employee_id,
                    date,
                    status,
                    check_in,
                    check_out,
                    remarks
                )
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    employee_id,
                    date,
                    status,
                    check_in,
                    check_out,
                    remarks
                )
            )

            conn.commit()

            print(
                "SUCCESS: Attendance inserted."
            )

        except sqlite3.IntegrityError as error:

            conn.close()

            print(
                "DATABASE INTEGRITY ERROR:",
                error
            )

            return jsonify({
                "error":
                    "Attendance already exists for this employee on this date."
            }), 400

        except Exception as error:

            conn.close()

            print(
                "DATABASE INSERT ERROR:",
                error
            )

            return jsonify({
                "error":
                    str(error)
            }), 500

        conn.close()

        return jsonify({
            "message":
                "Attendance marked successfully!",
            "employeeId":
                employee_id,
            "date":
                date,
            "status":
                status
        }), 201

    except Exception as error:

        print(
            "ATTENDANCE ERROR:",
            error
        )

        return jsonify({
            "error":
                str(error)
        }), 500


# ------------------------------------------------------------
# UPDATE ATTENDANCE
# ------------------------------------------------------------

@app.route("/api/attendance/<int:attendance_id>", methods=["PUT"])
def update_attendance(attendance_id):
    
    # access = role_required("admin", "hr")
    access = role_required("admin", "hr", "management")

    if access:
        return access

    data = request.get_json()

    if not data:

        return jsonify({
            "error": "No attendance data received."
        }), 400

    status = data.get(
        "status",
        ""
    )

    check_in = data.get(
        "checkIn",
        ""
    )

    check_out = data.get(
        "checkOut",
        ""
    )

    remarks = data.get(
        "remarks",
        ""
    )

    if not status:

        return jsonify({
            "error":
                "Attendance status is required."
        }), 400

    conn = get_db_connection()

    attendance = conn.execute(
        "SELECT id FROM attendance WHERE id = ?",
        (attendance_id,)
    ).fetchone()

    if not attendance:

        conn.close()

        return jsonify({
            "error": "Attendance record not found."
        }), 404

    conn.execute("""
        UPDATE attendance

        SET
            status = ?,
            check_in = ?,
            check_out = ?,
            remarks = ?

        WHERE id = ?
    """, (
        status,
        check_in,
        check_out,
        remarks,
        attendance_id
    ))

    conn.commit()
    conn.close()

    return jsonify({
        "message":
            "Attendance updated successfully!"
    })


# ------------------------------------------------------------
# DELETE ATTENDANCE
# ------------------------------------------------------------

@app.route("/api/attendance/<int:attendance_id>", methods=["DELETE"])
def delete_attendance(attendance_id):
    
    # access = role_required("admin", "hr")
    access = role_required("admin", "hr", "management")

    if access:
        return access

    conn = get_db_connection()

    record = conn.execute(
        "SELECT id FROM attendance WHERE id = ?",
        (attendance_id,)
    ).fetchone()

    if not record:

        conn.close()

        return jsonify({
            "error": "Attendance record not found."
        }), 404

    conn.execute(
        "DELETE FROM attendance WHERE id = ?",
        (attendance_id,)
    )

    conn.commit()
    conn.close()

    return jsonify({
        "message":
            "Attendance deleted successfully!"
    })


# ============================================================
# LEAVE MANAGEMENT
# ============================================================

# ------------------------------------------------------------
# GET LEAVE RECORDS
# ------------------------------------------------------------

@app.route("/api/leaves", methods=["GET"])
def get_leaves():

    if "user_id" not in session:
        return jsonify({
            "error": "Login required."
        }), 401

    conn = get_db_connection()

    # Employee can see only their own leave records
    if session.get("role") == "employee":

        employee_id = session.get("employee_id")

        leaves = conn.execute(
            """
            SELECT *
            FROM leaves
            WHERE employee_id = ?
            ORDER BY rowid DESC
            """,
            (employee_id,)
        ).fetchall()

    else:

        # Admin and HR can see all leave records
        leaves = conn.execute(
            """
            SELECT *
            FROM leaves
            ORDER BY rowid DESC
            """
        ).fetchall()

    conn.close()

    return jsonify([
        dict(leave)
        for leave in leaves
    ])


# ------------------------------------------------------------
# APPLY FOR LEAVE
# ------------------------------------------------------------

@app.route("/api/leaves", methods=["POST"])
def add_leave():

    if "user_id" not in session:
        return jsonify({
            "error": "Login required."
        }), 401

    data = request.get_json()

    if not data:
        return jsonify({
            "error": "No leave data received."
        }), 400

    employee_id = str(
        data.get(
            "employeeId",
            ""
        )
    ).strip()

    # Employee can apply only for their own employee ID
    if session.get("role") == "employee":

        access = employee_access_required(employee_id)

        if access:
            return access

    leave_type = data.get(
        "leaveType",
        ""
    )

    from_date = data.get(
        "fromDate",
        ""
    )

    to_date = data.get(
        "toDate",
        ""
    )

    reason = data.get(
        "reason",
        ""
    )

    if (
        not employee_id
        or not leave_type
        or not from_date
        or not to_date
    ):

        return jsonify({
            "error":
                "Employee, leave type, from date and to date are required."
        }), 400

    conn = get_db_connection()

    employee = conn.execute(
        "SELECT id FROM employees WHERE id = ?",
        (employee_id,)
    ).fetchone()

    if not employee:

        conn.close()

        return jsonify({
            "error": "Employee not found."
        }), 404

    conn.execute("""
        INSERT INTO leaves
        (
            employee_id,
            leave_type,
            from_date,
            to_date,
            reason,
            status
        )
        VALUES (?, ?, ?, ?, ?, 'Pending')
    """, (
        employee_id,
        leave_type,
        from_date,
        to_date,
        reason
    ))

    conn.commit()
    conn.close()

    return jsonify({
        "message":
            "Leave application submitted successfully!"
    }), 201


# ------------------------------------------------------------
# UPDATE LEAVE STATUS
# ------------------------------------------------------------

# @app.route("/api/leaves/<int:leave_id>", methods=["PUT"])
# def update_leave(leave_id):

#     access = role_required("admin", "hr")

#     if access:
#         return access

#     data = request.get_json()

#     if not data:
#         return jsonify({
#             "error": "No leave data received."
#         }), 400

#     conn = get_db_connection()

#     existing_leave = conn.execute(
#         """
#         SELECT *
#         FROM leaves
#         WHERE id = ?
#         """,
#         (leave_id,)
#     ).fetchone()

#     if not existing_leave:

#         conn.close()

#         return jsonify({
#             "error": "Leave record not found."
#         }), 404

#     leave_type = data.get(
#         "leaveType",
#         existing_leave["leave_type"]
#     )

#     from_date = data.get(
#         "fromDate",
#         existing_leave["from_date"]
#     )

#     to_date = data.get(
#         "toDate",
#         existing_leave["to_date"]
#     )

#     reason = data.get(
#         "reason",
#         existing_leave["reason"]
#     )

#     status = data.get(
#         "status",
#         existing_leave["status"]
#     )

#     conn.execute(
#         """
#         UPDATE leaves
#         SET
#             leave_type = ?,
#             from_date = ?,
#             to_date = ?,
#             reason = ?,
#             status = ?
#         WHERE id = ?
#         """,
#         (
#             leave_type,
#             from_date,
#             to_date,
#             reason,
#             status,
#             leave_id
#         )
#     )

#     conn.commit()
#     conn.close()

#     return jsonify({
#         "message": "Leave updated successfully."
#     })
   
   
# ------------------------------------------------------------
# UPDATE LEAVE STATUS
# ------------------------------------------------------------

@app.route("/api/leaves/<int:leave_id>", methods=["PUT"])
def update_leave(leave_id):

    # access = role_required("admin", "hr")
    access = role_required("admin", "hr", "management")

    if access:
        return access

    data = request.get_json()

    if not data:
        return jsonify({
            "error": "No leave data received."
        }), 400

    conn = get_db_connection()

    existing_leave = conn.execute(
        """
        SELECT *
        FROM leaves
        WHERE id = ?
        """,
        (leave_id,)
    ).fetchone()

    if not existing_leave:

        conn.close()

        return jsonify({
            "error": "Leave record not found."
        }), 404

    leave_type = data.get(
        "leaveType",
        existing_leave["leave_type"]
    )

    from_date = data.get(
        "fromDate",
        existing_leave["from_date"]
    )

    to_date = data.get(
        "toDate",
        existing_leave["to_date"]
    )

    reason = data.get(
        "reason",
        existing_leave["reason"]
    )

    status = str(
        data.get(
            "status",
            existing_leave["status"]
        )
    ).strip()

    employee_id = existing_leave["employee_id"]

    # --------------------------------------------------------
    # UPDATE LEAVE RECORD
    # --------------------------------------------------------

    conn.execute(
        """
        UPDATE leaves
        SET
            leave_type = ?,
            from_date = ?,
            to_date = ?,
            reason = ?,
            status = ?
        WHERE id = ?
        """,
        (
            leave_type,
            from_date,
            to_date,
            reason,
            status,
            leave_id
        )
    )

    # --------------------------------------------------------
    # UPDATE EMPLOYEE STATUS
    # --------------------------------------------------------

    employee_status = "Active"

    if status.lower() == "approved":

        try:

            from datetime import datetime, date

            today = date.today()

            start_date = datetime.strptime(
                str(from_date),
                "%Y-%m-%d"
            ).date()

            end_date = datetime.strptime(
                str(to_date),
                "%Y-%m-%d"
            ).date()

            # Employee is currently on approved leave
            if start_date <= today <= end_date:

                employee_status = "On Leave"

            # Future approved leave
            elif today < start_date:

                employee_status = "Active"

            # Leave already finished
            elif today > end_date:

                employee_status = "Active"

        except Exception:

            employee_status = "Active"

    else:

        # Pending / Rejected / Cancelled / Completed
        employee_status = "Active"

    conn.execute(
        """
        UPDATE employees
        SET status = ?
        WHERE id = ?
        """,
        (
            employee_status,
            employee_id
        )
    )

    conn.commit()
    conn.close()

    return jsonify({
        "message": "Leave updated successfully.",
        "leave_status": status,
        "employee_status": employee_status
    })
    
     
    
# ------------------------------------------------------------
# DELETE LEAVE
# ------------------------------------------------------------

@app.route("/api/leaves/<int:leave_id>", methods=["DELETE"])
def delete_leave(leave_id):

    # access = role_required("admin", "hr")
    access = role_required("admin", "hr", "management")

    if access:
        return access

    conn = get_db_connection()

    existing_leave = conn.execute(
        """
        SELECT id
        FROM leaves
        WHERE id = ?
        """,
        (leave_id,)
    ).fetchone()

    if not existing_leave:

        conn.close()

        return jsonify({
            "error": "Leave record not found."
        }), 404

    conn.execute(
        """
        DELETE FROM leaves
        WHERE id = ?
        """,
        (leave_id,)
    )

    conn.commit()
    conn.close()

    return jsonify({
        "message": "Leave deleted successfully."
    })


# ============================================================
# DEPARTMENT MANAGEMENT
# ============================================================

# ------------------------------------------------------------
# GET DEPARTMENTS
# ------------------------------------------------------------


@app.route("/api/departments", methods=["GET"])
def get_departments():

    # access = role_required("admin", "hr")
    access = role_required("admin", "hr", "management")

    if access:
        return access

    conn = get_db_connection()

    try:
        departments = conn.execute(
            """
            SELECT
                d.*,
                (
                    SELECT COUNT(*)
                    FROM employees e
                    WHERE TRIM(e.department) = TRIM(d.name)
                ) AS employee_count
            FROM departments d
            ORDER BY d.name
            """
        ).fetchall()

        return jsonify([
            dict(department)
            for department in departments
        ])

    finally:
        conn.close()

# ------------------------------------------------------------
# ADD DEPARTMENT
# ------------------------------------------------------------


@app.route("/api/departments", methods=["POST"])
def add_department():

    # access = role_required("admin", "hr")
    access = role_required("admin", "hr", "management")

    if access:
        return access

    data = request.get_json()

    if not data:
        return jsonify({
            "error": "No department data received."
        }), 400

    name = data.get("name", "").strip()
    description = data.get("description", "").strip()

    if not name:
        return jsonify({
            "error": "Department name is required."
        }), 400

    conn = get_db_connection()

    try:
        # Prevent duplicates regardless of capitalization
        existing_department = conn.execute(
            """
            SELECT id
            FROM departments
            WHERE LOWER(TRIM(name)) = LOWER(TRIM(?))
            """,
            (name,)
        ).fetchone()

        if existing_department:
            return jsonify({
                "error": "Department already exists, regardless of capitalization."
            }), 400

        conn.execute(
            """
            INSERT INTO departments (name, description)
            VALUES (?, ?)
            """,
            (name, description)
        )

        conn.commit()

        return jsonify({
            "message": "Department added successfully!"
        }), 201

    except sqlite3.IntegrityError:
        return jsonify({
            "error": "Department already exists."
        }), 400

    finally:
        conn.close()


# ------------------------------------------------------------
# UPDATE DEPARTMENT
# ------------------------------------------------------------


@app.route("/api/departments/<int:department_id>", methods=["PUT"])
def update_department(department_id):

    # access = role_required("admin", "hr")
    access = role_required("admin", "hr", "management")

    if access:
        return access

    data = request.get_json()

    if not data:
        return jsonify({
            "error": "No department data received."
        }), 400

    name = data.get("name", "").strip()
    description = data.get("description", "").strip()

    if not name:
        return jsonify({
            "error": "Department name is required."
        }), 400

    conn = get_db_connection()

    try:
        department = conn.execute(
            "SELECT name FROM departments WHERE id = ?",
            (department_id,)
        ).fetchone()

        if not department:
            return jsonify({
                "error": "Department not found."
            }), 404

        old_name = department["name"]

        # Prevent case-insensitive duplicates, excluding this department
        duplicate = conn.execute(
            """
            SELECT id
            FROM departments
            WHERE LOWER(TRIM(name)) = LOWER(TRIM(?))
              AND id != ?
            """,
            (name, department_id)
        ).fetchone()

        if duplicate:
            return jsonify({
                "error": "Another department already uses this name."
            }), 400

        # Update employees only when the name actually changes
        if old_name != name:
            conn.execute(
                """
                UPDATE employees
                SET department = ?
                WHERE department = ?
                """,
                (name, old_name)
            )

        conn.execute(
            """
            UPDATE departments
            SET name = ?, description = ?
            WHERE id = ?
            """,
            (name, description, department_id)
        )

        conn.commit()

        return jsonify({
            "message": "Department updated successfully!"
        }), 200

    except sqlite3.IntegrityError:
        conn.rollback()
        return jsonify({
            "error": "Department name already exists."
        }), 400

    finally:
        conn.close()


# ------------------------------------------------------------
# DELETE DEPARTMENT
# ------------------------------------------------------------

@app.route("/api/departments/<int:department_id>", methods=["DELETE"])
def delete_department(department_id):
    
    # access = role_required("admin", "hr")
    access = role_required("admin", "hr", "management") 

    if access:
        return access

    conn = get_db_connection()

    department = conn.execute(
        "SELECT name FROM departments WHERE id = ?",
        (department_id,)
    ).fetchone()

    if not department:

        conn.close()

        return jsonify({
            "error": "Department not found."
        }), 404

    # --------------------------------------------------------
    # Check whether employees are using this department
    # --------------------------------------------------------

    employee_count = conn.execute(
        """
        SELECT COUNT(*)
        FROM employees
        WHERE department = ?
        """,
        (department["name"],)
    ).fetchone()[0]

    if employee_count > 0:

        conn.close()

        return jsonify({
            "error":
                "Cannot delete department because employees are assigned to it."
        }), 400

    conn.execute(
        "DELETE FROM departments WHERE id = ?",
        (department_id,)
    )

    conn.commit()
    conn.close()

    return jsonify({
        "message":
            "Department deleted successfully!"
    })


# ============================================================
# DASHBOARD
# ============================================================

@app.route("/api/dashboard", methods=["GET"])
def dashboard():
    
    # access = role_required("admin", "hr")
    access = role_required("admin", "hr", "management")

    if access:
        return access

    conn = get_db_connection()
    

    # --------------------------------------------------------
    # Total employees
    # --------------------------------------------------------

    total_employees = conn.execute(
        "SELECT COUNT(*) FROM employees"
    ).fetchone()[0]

    # --------------------------------------------------------
    # Active employees
    # --------------------------------------------------------

    active_employees = conn.execute(
        """
        SELECT COUNT(*)
        FROM employees
        WHERE status = 'Active'
        """
    ).fetchone()[0]

    # --------------------------------------------------------
    # Employees on leave
    # --------------------------------------------------------

    employees_on_leave = conn.execute(
        """
        SELECT COUNT(*)
        FROM employees
        WHERE status = 'On Leave'
        """
    ).fetchone()[0]

    # --------------------------------------------------------
    # Total departments
    #
    # IMPORTANT:
    # Count actual departments table records.
    # --------------------------------------------------------

    total_departments = conn.execute(
        """
        SELECT COUNT(*)
        FROM departments
        """
    ).fetchone()[0]

    # --------------------------------------------------------
    # Attendance counts
    # --------------------------------------------------------

    present_count = conn.execute(
        """
        SELECT COUNT(*)
        FROM attendance
        WHERE status = 'Present'
        """
    ).fetchone()[0]

    absent_count = conn.execute(
        """
        SELECT COUNT(*)
        FROM attendance
        WHERE status = 'Absent'
        """
    ).fetchone()[0]

    half_day_count = conn.execute(
        """
        SELECT COUNT(*)
        FROM attendance
        WHERE status = 'Half Day'
        """
    ).fetchone()[0]

    wfh_count = conn.execute(
        """
        SELECT COUNT(*)
        FROM attendance
        WHERE status = 'Work From Home'
        """
    ).fetchone()[0]

    conn.close()

    return jsonify({

        "totalEmployees":
            total_employees,

        "activeEmployees":
            active_employees,

        "employeesOnLeave":
            employees_on_leave,

        "totalDepartments":
            total_departments,

        "presentCount":
            present_count,

        "absentCount":
            absent_count,

        "halfDayCount":
            half_day_count,

        "wfhCount":
            wfh_count

    })
    
    
    
# ============================================================
# AUTHENTICATION / LOGIN
# ============================================================

def login_required():
    """
    Check whether a user is logged in.
    Returns None when logged in, otherwise a 401 response.
    """

    if "user_id" not in session:
        return jsonify({
            "error": "Login required."
        }), 401

    return None


def role_required(*roles):
    """
    Check whether the logged-in user has one of the
    required roles.
    """

    if "user_id" not in session:
        return jsonify({
            "error": "Login required."
        }), 401

    if session.get("role") not in roles:
        return jsonify({
            "error": "Access denied."
        }), 403

    return None

def get_logged_in_employee_id():
    """
    Return the employee ID linked to the logged-in user.
    """

    return session.get("employee_id")


def employee_access_required(employee_id):
    """
    Allow an employee to access only their own employee record.
    """

    if "user_id" not in session:
        return jsonify({
            "error": "Login required."
        }), 401

    logged_in_employee_id = session.get("employee_id")

    if logged_in_employee_id is None:
        return jsonify({
            "error": "Employee account required."
        }), 403

    if str(logged_in_employee_id) != str(employee_id):
        return jsonify({
            "error": "Access denied."
        }), 403

    return None


# ------------------------------------------------------------
# LOGIN
# ------------------------------------------------------------

@app.route("/api/login", methods=["POST"])
def login():

    data = request.get_json()

    if not data:
        return jsonify({
            "error": "Login data is required."
        }), 400

    username = str(
        data.get("username", "")
    ).strip()

    password = str(
        data.get("password", "")
    )

    if not username or not password:
        return jsonify({
            "error": "Username and password are required."
        }), 400

    conn = get_db_connection()

    user = conn.execute("""
        SELECT
            id,
            username,
            password_hash,
            role,
            employee_id
        FROM users
        WHERE username = ?
    """, (
        username,
    )).fetchone()

    conn.close()

    if not user:
        return jsonify({
            "error": "Invalid username or password."
        }), 401

    if not check_password_hash(
        user["password_hash"],
        password
    ):
        return jsonify({
            "error": "Invalid username or password."
        }), 401

    session["user_id"] = user["id"]
    session["username"] = user["username"]
    session["role"] = user["role"]
    session["employee_id"] = user["employee_id"]

    return jsonify({
        "message": "Login successful.",
        "user": {
            "id": user["id"],
            "username": user["username"],
            "role": user["role"],
            "employee_id": user["employee_id"]
        }
    })
    

# ------------------------------------------------------------
# CURRENT LOGGED-IN USER
# ------------------------------------------------------------

@app.route("/api/me", methods=["GET"])
def current_user():

    if "user_id" not in session:
        return jsonify({
            "loggedIn": False
        }), 401

    return jsonify({
        "loggedIn": True,
        "user": {
            "id": session.get("user_id"),
            "username": session.get("username"),
            "role": session.get("role"),
            "employee_id": session.get("employee_id")
        }
    })
    
    
# ------------------------------------------------------------
# LOGOUT
# ------------------------------------------------------------

@app.route("/api/logout", methods=["POST"])
def logout():

    session.clear()

    return jsonify({
        "message": "Logged out successfully."
    })



# ------------------------------------------------------------
# GET USER ACCOUNTS
# ------------------------------------------------------------

@app.route("/api/users", methods=["GET"])
def get_users():

    # access = role_required("admin")
    access = role_required("admin", "management")

    if access:
        return access

    conn = get_db_connection()

    users = conn.execute("""
        SELECT
            users.id,
            users.username,
            users.role,
            users.employee_id,
            employees.name AS employee_name
        FROM users
        LEFT JOIN employees
            ON users.employee_id = employees.id
        ORDER BY users.id
    """).fetchall()

    conn.close()

    return jsonify([
        dict(user)
        for user in users
    ])
    

# ------------------------------------------------------------
# CREATE USER ACCOUNT
# ------------------------------------------------------------

@app.route("/api/users", methods=["POST"])
def create_user():

    # access = role_required("admin")
    access = role_required("admin", "management")

    if access:
        return access

    data = request.get_json()

    if not data:
        return jsonify({
            "error": "User data is required."
        }), 400

    username = str(
        data.get("username", "")
    ).strip()

    password = str(
        data.get("password", "")
    )

    role = str(
        data.get("role", "")
    ).strip().lower()

    employee_id = data.get("employee_id")

    if not username or not password or not role:
        return jsonify({
            "error": "Username, password and role are required."
        }), 400

    # if role not in ["hr", "employee"]:
    #     return jsonify({
    #         "error": "Role must be hr or employee."
    #     }), 400
    
    
    if role not in ["hr", "management", "employee"]:
        return jsonify({
        "error": "Role must be hr, management or employee."
    }), 400


    if role == "employee":

        if not employee_id:
            return jsonify({
                "error":
                    "Employee ID is required for an employee account."
            }), 400

        employee_id = str(
            employee_id
        ).strip()

    # else:

    #     employee_id = None
    
    elif role == "hr":

        employee_id = str(employee_id or "").strip() or None

    else:

        employee_id = None

    conn = get_db_connection()

    existing_user = conn.execute(
        """
        SELECT id
        FROM users
        WHERE username = ?
        """,
        (username,)
    ).fetchone()

    if existing_user:

        conn.close()

        return jsonify({
            "error": "Username already exists."
        }), 409

    if role == "employee":

        employee = conn.execute(
            """
            SELECT id
            FROM employees
            WHERE id = ?
            """,
            (employee_id,)
        ).fetchone()

        if not employee:

            conn.close()

            return jsonify({
                "error": "Employee not found."
            }), 404

        existing_employee_account = conn.execute(
            """
            SELECT id
            FROM users
            WHERE employee_id = ?
            """,
            (employee_id,)
        ).fetchone()

        if existing_employee_account:

            conn.close()

            return jsonify({
                "error":
                    "This employee already has a login account."
            }), 409

    conn.execute(
        """
        INSERT INTO users
        (
            username,
            password_hash,
            role,
            employee_id
        )
        VALUES (?, ?, ?, ?)
        """,
        (
            username,
            generate_password_hash(password),
            role,
            employee_id
        )
    )

    conn.commit()
    conn.close()

    return jsonify({
        "message": "User account created successfully."
    }), 201


# ------------------------------------------------------------
# EDIT USER ACCOUNT
# ------------------------------------------------------------

@app.route("/api/users/<int:user_id>", methods=["PUT"])
def update_user(user_id):

    # access = role_required("admin")
    access = role_required("admin", "management")

    if access:
        return access

    data = request.get_json()

    if not data:
        return jsonify({
            "error": "User data is required."
        }), 400

    username = str(
        data.get("username", "")
    ).strip()

    role = str(
        data.get("role", "")
    ).strip().lower()

    employee_id = data.get("employee_id")

    if not username or role not in ["hr", "employee"]:
        return jsonify({
            "error": "Valid username and role are required."
        }), 400

    if role == "employee":

        employee_id = str(employee_id or "").strip()

        if not employee_id:
            return jsonify({
                "error": "Employee ID is required for employee accounts."
            }), 400

    # else:
    #     employee_id = None
    
    elif role == "hr":
        employee_id = str(employee_id or "").strip() or None

    else:
        employee_id = None

    conn = get_db_connection()

    try:

        user = conn.execute(
            "SELECT id, role FROM users WHERE id = ?",
            (user_id,)
        ).fetchone()

        if not user:
            return jsonify({
                "error": "User account not found."
            }), 404

        # Do not allow editing the main Admin account
        if user["role"] == "admin":
            return jsonify({
                "error": "The main Admin account cannot be edited here."
            }), 400

        duplicate_username = conn.execute(
            """
            SELECT id FROM users
            WHERE username = ? AND id != ?
            """,
            (username, user_id)
        ).fetchone()

        if duplicate_username:
            return jsonify({
                "error": "Username already exists."
            }), 409

        if role == "employee":

            employee = conn.execute(
                "SELECT id FROM employees WHERE id = ?",
                (employee_id,)
            ).fetchone()

            if not employee:
                return jsonify({
                    "error": "Employee not found."
                }), 404

            duplicate_employee = conn.execute(
                """
                SELECT id FROM users
                WHERE employee_id = ? AND id != ?
                """,
                (employee_id, user_id)
            ).fetchone()

            if duplicate_employee:
                return jsonify({
                    "error": "This employee already has a login account."
                }), 409

        conn.execute(
            """
            UPDATE users
            SET username = ?, role = ?, employee_id = ?
            WHERE id = ?
            """,
            (username, role, employee_id, user_id)
        )

        conn.commit()

        return jsonify({
            "message": "User account updated successfully."
        }), 200

    finally:
        conn.close()


# ------------------------------------------------------------
# Change passwrod 
# ------------------------------------------------------------

@app.route("/api/users/<int:user_id>/password", methods=["PUT"])
def change_user_password(user_id):

    # access = role_required("admin")
    access = role_required("admin", "management")

    if access:
        return access

    data = request.get_json()

    if not data:
        return jsonify({
            "error": "Password data is required."
        }), 400

    new_password = str(
        data.get("new_password", "")
    )

    if not new_password.strip():
        return jsonify({
            "error": "New password is required."
        }), 400

    if len(new_password) < 8:
        return jsonify({
            "error": "Password must be at least 8 characters long."
        }), 400

    conn = get_db_connection()

    try:
        user = conn.execute(
            "SELECT id FROM users WHERE id = ?",
            (user_id,)
        ).fetchone()

        if not user:
            return jsonify({
                "error": "User account not found."
            }), 404

        conn.execute(
            """
            UPDATE users
            SET password_hash = ?
            WHERE id = ?
            """,
            (
                generate_password_hash(new_password),
                user_id
            )
        )

        conn.commit()

        return jsonify({
            "message": "Password updated successfully."
        }), 200

    finally:
        conn.close()


# ------------------------------------------------------------
# DELETE USER ACCOUNT
# ------------------------------------------------------------

@app.route("/api/users/<int:user_id>", methods=["DELETE"])
def delete_user(user_id):

    # access = role_required("admin")
    access = role_required("admin", "management")

    if access:
        return access

    conn = get_db_connection()

    try:
        user = conn.execute(
            "SELECT id, role FROM users WHERE id = ?",
            (user_id,)
        ).fetchone()

        if not user:
            return jsonify({
                "error": "User account not found."
            }), 404

        # Protect the Admin account
        if user["role"] == "admin":
            return jsonify({
                "error": "The Admin account cannot be deleted."
            }), 400

        conn.execute(
            "DELETE FROM users WHERE id = ?",
            (user_id,)
        )

        conn.commit()

        return jsonify({
            "message": "User account deleted successfully."
        }), 200

    finally:
        conn.close()



# ============================================================
# RUN APPLICATION
# ============================================================

if __name__ == "__main__":

    init_database()

    print("======================================")
    print("Employee Management System")
    print("Flask server started successfully")
    print("======================================")
    print("Open: http://127.0.0.1:5000")
    print("======================================")

    app.run(
        debug=True,
        host="127.0.0.1",
        port=5000
    )
    
    
    