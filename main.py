from flask import Flask, render_template, request, redirect, url_for, flash
import sqlite3
from datetime import date
from pathlib import Path

app = Flask(__name__)
app.secret_key = "smart_study_planner_secret_key"

BASE_DIR = Path(__file__).resolve().parent
DATABASE = BASE_DIR / "database.db"


# --------------------------------------------------
# DATABASE CONNECTION
# --------------------------------------------------

def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def add_column_if_missing(conn, table_name, column_name, definition):
    columns = [
        row["name"]
        for row in conn.execute(
            f"PRAGMA table_info({table_name})"
        ).fetchall()
    ]

    if column_name not in columns:
        conn.execute(
            f"ALTER TABLE {table_name} ADD COLUMN {column_name} {definition}"
        )


# --------------------------------------------------
# DATABASE INITIALIZATION
# --------------------------------------------------

def init_database():
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS student_profile (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT DEFAULT '',
            course TEXT DEFAULT 'BCA-MCA Integrated',
            roll_number TEXT DEFAULT '',
            email TEXT DEFAULT '',
            mobile TEXT DEFAULT '',
            college_name TEXT DEFAULT '',
            semester TEXT DEFAULT '5th Semester',
            academic_year TEXT DEFAULT '',
            institution_type TEXT DEFAULT 'College'
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS subjects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            code TEXT DEFAULT '',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS marks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            subject_id INTEGER NOT NULL,
            marks_obtained REAL NOT NULL,
            total_marks REAL NOT NULL,
            test_name TEXT DEFAULT '',
            test_date TEXT DEFAULT '',
            FOREIGN KEY(subject_id) REFERENCES subjects(id)
            ON DELETE CASCADE
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS study_progress (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            subject_id INTEGER NOT NULL,
            study_date TEXT NOT NULL,
            minutes_studied INTEGER NOT NULL,
            FOREIGN KEY(subject_id) REFERENCES subjects(id)
            ON DELETE CASCADE
        )
    """)

    add_column_if_missing(
        conn, "student_profile", "institution_type",
        "TEXT DEFAULT 'College'"
    )
    add_column_if_missing(
        conn, "student_profile", "name", "TEXT DEFAULT ''"
    )
    add_column_if_missing(
        conn, "student_profile", "course",
        "TEXT DEFAULT 'BCA-MCA Integrated'"
    )
    add_column_if_missing(
        conn, "student_profile", "roll_number", "TEXT DEFAULT ''"
    )
    add_column_if_missing(
        conn, "student_profile", "email", "TEXT DEFAULT ''"
    )
    add_column_if_missing(
        conn, "student_profile", "mobile", "TEXT DEFAULT ''"
    )
    add_column_if_missing(
        conn, "student_profile", "college_name", "TEXT DEFAULT ''"
    )
    add_column_if_missing(
        conn, "student_profile", "semester",
        "TEXT DEFAULT '5th Semester'"
    )
    add_column_if_missing(
        conn, "student_profile", "academic_year", "TEXT DEFAULT ''"
    )

    profile_count = cursor.execute(
        "SELECT COUNT(*) FROM student_profile"
    ).fetchone()[0]

    if profile_count == 0:
        cursor.execute("""
            INSERT INTO student_profile
            (name, course, semester, institution_type)
            VALUES (?, ?, ?, ?)
        """, (
            "Student",
            "BCA-MCA Integrated",
            "5th Semester",
            "College"
        ))

    # Remove duplicate subjects while retaining their original IDs
    cursor.execute("""
        DELETE FROM subjects
        WHERE id NOT IN (
            SELECT MIN(id)
            FROM subjects
            GROUP BY LOWER(TRIM(name))
        )
    """)

    conn.commit()
    conn.close()


# --------------------------------------------------
# STUDENT PROFILE
# --------------------------------------------------

def get_student_profile():
    conn = get_db()

    profile = conn.execute(
        "SELECT * FROM student_profile ORDER BY id LIMIT 1"
    ).fetchone()

    conn.close()

    return dict(profile) if profile else {}


# --------------------------------------------------
# SUBJECT PERFORMANCE
# --------------------------------------------------

def get_performance():
    conn = get_db()

    subjects = conn.execute("""
        SELECT
            s.id,
            s.name,
            s.code,
            COUNT(m.id) AS total_tests,
            COALESCE(SUM(m.marks_obtained), 0) AS obtained_marks,
            COALESCE(SUM(m.total_marks), 0) AS maximum_marks
        FROM subjects s
        LEFT JOIN marks m ON s.id = m.subject_id
        GROUP BY s.id, s.name, s.code
        ORDER BY s.name
    """).fetchall()

    result = []

    for subject in subjects:
        item = dict(subject)

        if item["maximum_marks"] > 0:
            percentage = (
                item["obtained_marks"] / item["maximum_marks"]
            ) * 100
        else:
            percentage = 0

        item["percentage"] = round(percentage, 2)
        item["average_percentage"] = round(percentage, 2)

        result.append(item)

    conn.close()
    return result


# --------------------------------------------------
# WEAKNESS DETECTION
# --------------------------------------------------

def detect_weakness(performance):
    weak_subjects = []

    for subject in performance:
        if (
            subject["total_tests"] > 0
            and subject["percentage"] < 50
        ):
            weak_subjects.append(subject)

    return sorted(
        weak_subjects,
        key=lambda subject: subject["percentage"]
    )


# --------------------------------------------------
# OVERALL PERCENTAGE
# --------------------------------------------------

def calculate_overall_percentage(performance):
    total_obtained = sum(
        subject["obtained_marks"] for subject in performance
    )

    total_maximum = sum(
        subject["maximum_marks"] for subject in performance
    )

    if total_maximum == 0:
        return 0

    return round(
        (total_obtained / total_maximum) * 100,
        2
    )


# --------------------------------------------------
# STUDY TIMETABLE
# --------------------------------------------------

def get_timetable(
    weak_subjects=None,
    subjects=None,
    institution_type="College"
):
    weak_subjects = weak_subjects or []
    subjects = subjects or []

    subject_data = []

    for subject in subjects:
        if isinstance(subject, dict):
            name = subject.get("name", "Subject")
            percentage = subject.get(
                "percentage",
                subject.get("average_percentage", 0)
            )
        else:
            name = subject["name"]
            percentage = subject["percentage"]

        try:
            percentage = float(percentage or 0)
        except (ValueError, TypeError):
            percentage = 0

        subject_data.append({
            "name": name,
            "percentage": percentage
        })

    for subject in weak_subjects:
        if isinstance(subject, dict):
            name = subject.get("name", "Subject")
            percentage = subject.get("percentage", 0)
        else:
            name = subject["name"]
            percentage = subject["percentage"]

        if not any(item["name"] == name for item in subject_data):
            try:
                percentage = float(percentage or 0)
            except (ValueError, TypeError):
                percentage = 0

            subject_data.append({
                "name": name,
                "percentage": percentage
            })

    subject_data.sort(
        key=lambda item: item["percentage"]
    )

    if subject_data:
        first_subject = subject_data[0]["name"]

        second_subject = (
            subject_data[1]["name"]
            if len(subject_data) > 1
            else first_subject
        )

        third_subject = (
            subject_data[2]["name"]
            if len(subject_data) > 2
            else first_subject
        )

        fourth_subject = (
            subject_data[3]["name"]
            if len(subject_data) > 3
            else subject_data[-1]["name"]
        )
    else:
        first_subject = "Main Subject"
        second_subject = "Second Subject"
        third_subject = "Subject Practice"
        fourth_subject = "Quick Practice"

    timetable = []

    if str(institution_type).strip().lower() == "school":

        timetable.extend([
            {
                "time": "6:00 AM - 7:00 AM",
                "activity": "Wake Up, Freshen Up and Bathing",
                "type": "routine"
            },
            {
                "time": "7:00 AM - 7:30 AM",
                "activity": "Breakfast and Personal Time",
                "type": "routine"
            },
            {
                "time": "7:30 AM - 8:00 AM",
                "activity": "Getting Ready and Leaving for School",
                "type": "routine"
            },
            {
                "time": "8:00 AM - 2:00 PM",
                "activity": "School Classes",
                "type": "class"
            },
            {
                "time": "2:00 PM - 3:00 PM",
                "activity": "Return Home and Lunch",
                "type": "routine"
            },
            {
                "time": "3:00 PM - 5:00 PM",
                "activity": "Rest and Personal Time",
                "type": "routine"
            }
        ])

    else:

        timetable.extend([
            {
                "time": "6:00 AM - 7:30 AM",
                "activity": "Wake Up, Freshen Up and Bathing",
                "type": "routine"
            },
            {
                "time": "7:30 AM - 8:00 AM",
                "activity": "Getting Ready",
                "type": "routine"
            },
            {
                "time": "8:00 AM - 9:00 AM",
                "activity": "Breakfast and Personal Time",
                "type": "routine"
            },
            {
                "time": "9:00 AM - 10:00 AM",
                "activity": "Travel to College",
                "type": "routine"
            },
            {
                "time": "10:00 AM - 2:00 PM",
                "activity": "College Classes",
                "type": "class"
            },
            {
                "time": "2:00 PM - 3:00 PM",
                "activity": "Return Home",
                "type": "routine"
            },
            {
                "time": "3:00 PM - 3:45 PM",
                "activity": "Lunch",
                "type": "routine"
            },
            {
                "time": "3:45 PM - 5:00 PM",
                "activity": "Rest and Personal Time",
                "type": "routine"
            }
        ])

    # Evening study timetable
    timetable.extend([
        {
            "time": "5:00 PM - 6:15 PM",
            "activity": first_subject + " - Weakest Subject",
            "type": "study"
        },
        {
            "time": "6:15 PM - 6:30 PM",
            "activity": "Short Break",
            "type": "break"
        },
        {
            "time": "6:30 PM - 7:30 PM",
            "activity": second_subject + " - Second Priority",
            "type": "study"
        },
        {
            "time": "7:30 PM - 7:45 PM",
            "activity": "Short Break",
            "type": "break"
        },
        {
            "time": "7:45 PM - 8:30 PM",
            "activity": third_subject + " - Subject Practice",
            "type": "study"
        },
        {
            "time": "8:30 PM - 9:30 PM",
            "activity": "Dinner and Family Time",
            "type": "routine"
        },
        {
            "time": "9:30 PM - 10:15 PM",
            "activity": "DBMS Study",
            "type": "study"
        },
        {
            "time": "10:15 PM - 10:30 PM",
            "activity": "Short Break",
            "type": "break"
        },
        {
            "time": "10:30 PM - 11:00 PM",
            "activity": "Revision",
            "type": "study"
        },
        {
            "time": "11:00 PM",
            "activity": "Sleep",
            "type": "routine"
        }
    ])

    return timetable


# --------------------------------------------------
# GENERATE STUDY PLAN
# --------------------------------------------------

def generate_study_plan(weak_subjects, performance):
    plan = []

    ordered_subjects = sorted(
        performance,
        key=lambda item: item["percentage"]
    )

    for index, subject in enumerate(ordered_subjects):

        if index == 0:
            priority = "High"
            recommended_time = "75 minutes"

        elif index == 1:
            priority = "High"
            recommended_time = "60 minutes"

        elif subject["percentage"] < 70:
            priority = "Medium"
            recommended_time = "45 minutes"

        else:
            priority = "Low"
            recommended_time = "30 minutes"

        plan.append({
            "name": subject["name"],
            "percentage": subject["percentage"],
            "priority": priority,
            "recommended_time": recommended_time
        })

    return plan


# --------------------------------------------------
# STUDY HISTORY
# --------------------------------------------------

def get_study_history():
    conn = get_db()

    rows = conn.execute("""
        SELECT
            p.id,
            p.subject_id,
            s.name AS subject_name,
            p.study_date,
            p.minutes_studied
        FROM study_progress p
        JOIN subjects s ON p.subject_id = s.id
        ORDER BY p.study_date DESC, p.id DESC
    """).fetchall()

    conn.close()

    return [dict(row) for row in rows]


# --------------------------------------------------
# DASHBOARD
# --------------------------------------------------

@app.route("/")
def dashboard():

    conn = get_db()

    profile_row = conn.execute(
        "SELECT * FROM student_profile ORDER BY id LIMIT 1"
    ).fetchone()

    profile = dict(profile_row) if profile_row else {}
    student = profile

    marks_rows = conn.execute("""
        SELECT
            m.id,
            m.subject_id,
            s.name AS subject_name,
            m.marks_obtained,
            m.total_marks,
            m.test_name,
            m.test_date
        FROM marks m
        JOIN subjects s ON m.subject_id = s.id
        ORDER BY m.test_date DESC, m.id DESC
    """).fetchall()

    conn.close()

    subjects = get_performance()
    marks = []

    for row in marks_rows:
        item = dict(row)

        if item["total_marks"] > 0:
            item["percentage"] = round(
                item["marks_obtained"] / item["total_marks"] * 100,
                2
            )
        else:
            item["percentage"] = 0

        marks.append(item)

    weak_subjects = detect_weakness(subjects)

    overall_percentage = calculate_overall_percentage(subjects)

    study_history = get_study_history()

    total_minutes = sum(
        item["minutes_studied"]
        for item in study_history
    )

    total_study_hours = round(total_minutes / 60, 2)

    institution_type = profile.get(
        "institution_type", "College"
    )

    timetable = get_timetable(
        weak_subjects=weak_subjects,
        subjects=subjects,
        institution_type=institution_type
    )

    study_plan = generate_study_plan(
        weak_subjects,
        subjects
    )

    today = date.today().strftime("%Y-%m-%d")

    return render_template(
        "index.html",
        student=student,
        profile=profile,
        today=today,
        subjects=subjects,
        marks=marks,
        weak_subjects=weak_subjects,
        overall_percentage=overall_percentage,
        timetable=timetable,
        total_minutes=total_minutes,
        total_study_hours=total_study_hours,
        study_history=study_history,
        performance=subjects,
        study_plan=study_plan,
        total_subjects=len(subjects),
        total_tests=len(marks)
    )


# --------------------------------------------------
# UPDATE STUDENT PROFILE
# --------------------------------------------------

@app.route("/update-profile", methods=["POST"])
@app.route("/save-profile", methods=["POST"])
@app.route("/save_profile", methods=["POST"], endpoint="save_profile")
def update_profile():

    name = request.form.get("name", "").strip()
    course = request.form.get("course", "").strip()
    roll_number = request.form.get("roll_number", "").strip()
    email = request.form.get("email", "").strip()
    mobile = request.form.get("mobile", "").strip()
    college_name = request.form.get("college_name", "").strip()
    semester = request.form.get("semester", "").strip()
    academic_year = request.form.get("academic_year", "").strip()

    institution_type = request.form.get(
        "institution_type", "College"
    ).strip()

    if institution_type.lower() not in ("school", "college"):
        institution_type = "College"

    conn = get_db()

    existing = conn.execute(
        "SELECT id FROM student_profile ORDER BY id LIMIT 1"
    ).fetchone()

    if existing:
        conn.execute("""
            UPDATE student_profile
            SET name = ?,
                course = ?,
                roll_number = ?,
                email = ?,
                mobile = ?,
                college_name = ?,
                semester = ?,
                academic_year = ?,
                institution_type = ?
            WHERE id = ?
        """, (
            name,
            course,
            roll_number,
            email,
            mobile,
            college_name,
            semester,
            academic_year,
            institution_type,
            existing["id"]
        ))

    else:
        conn.execute("""
            INSERT INTO student_profile
            (name, course, roll_number, email, mobile,
             college_name, semester, academic_year,
             institution_type)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            name,
            course,
            roll_number,
            email,
            mobile,
            college_name,
            semester,
            academic_year,
            institution_type
        ))

    conn.commit()
    conn.close()

    flash("Student profile updated successfully.", "success")
    return redirect(url_for("dashboard"))


# --------------------------------------------------
# ADD SUBJECT
# --------------------------------------------------

@app.route("/add-subject", methods=["POST"])
def add_subject():

    name = request.form.get("name", "").strip()
    code = request.form.get("code", "").strip()

    if not name:
        flash("Please enter a subject name.", "error")
        return redirect(url_for("dashboard"))

    conn = get_db()

    existing = conn.execute("""
        SELECT id FROM subjects
        WHERE LOWER(TRIM(name)) = LOWER(TRIM(?))
    """, (name,)).fetchone()

    if existing:
        conn.close()
        flash("This subject already exists.", "error")
        return redirect(url_for("dashboard"))

    conn.execute("""
        INSERT INTO subjects (name, code)
        VALUES (?, ?)
    """, (name, code))

    conn.commit()
    conn.close()

    flash("Subject added successfully.", "success")
    return redirect(url_for("dashboard"))


# --------------------------------------------------
# DELETE SUBJECT
# --------------------------------------------------

@app.route(
    "/delete-subject/<int:subject_id>",
    methods=["POST", "GET"]
)
def delete_subject(subject_id):

    conn = get_db()

    conn.execute(
        "DELETE FROM marks WHERE subject_id = ?",
        (subject_id,)
    )

    conn.execute(
        "DELETE FROM study_progress WHERE subject_id = ?",
        (subject_id,)
    )

    conn.execute(
        "DELETE FROM subjects WHERE id = ?",
        (subject_id,)
    )

    conn.commit()
    conn.close()

    flash("Subject deleted successfully.", "success")
    return redirect(url_for("dashboard"))


# --------------------------------------------------
# ADD MARKS
# --------------------------------------------------

@app.route("/add-marks", methods=["POST"])
@app.route("/add-mark", methods=["POST"], endpoint="add_mark")
def add_marks():

    subject_id = request.form.get("subject_id")
    marks_obtained = request.form.get("marks_obtained")
    total_marks = request.form.get("total_marks")
    test_name = request.form.get("test_name", "").strip()
    test_date = request.form.get("test_date", "").strip()

    try:
        subject_id = int(subject_id)
        obtained = float(marks_obtained)
        maximum = float(total_marks)

    except (ValueError, TypeError):
        flash("Please enter valid marks details.", "error")
        return redirect(url_for("dashboard"))

    if maximum <= 0 or obtained < 0 or obtained > maximum:
        flash("Marks must be between 0 and total marks.", "error")
        return redirect(url_for("dashboard"))

    if not test_date:
        test_date = date.today().strftime("%Y-%m-%d")

    conn = get_db()

    subject = conn.execute(
        "SELECT id FROM subjects WHERE id = ?",
        (subject_id,)
    ).fetchone()

    if not subject:
        conn.close()
        flash("Please select a valid subject.", "error")
        return redirect(url_for("dashboard"))

    duplicate = conn.execute("""
        SELECT id FROM marks
        WHERE subject_id = ?
          AND LOWER(TRIM(test_name)) = LOWER(TRIM(?))
          AND test_date = ?
    """, (
        subject_id,
        test_name,
        test_date
    )).fetchone()

    if duplicate:
        conn.close()
        flash("This test entry already exists for this subject.", "error")
        return redirect(url_for("dashboard"))

    conn.execute("""
        INSERT INTO marks
        (subject_id, marks_obtained, total_marks, test_name, test_date)
        VALUES (?, ?, ?, ?, ?)
    """, (
        subject_id,
        obtained,
        maximum,
        test_name,
        test_date
    ))

    conn.commit()
    conn.close()

    flash("Marks added successfully.", "success")
    return redirect(url_for("dashboard"))


# --------------------------------------------------
# DELETE MARKS
# --------------------------------------------------

@app.route(
    "/delete-mark/<int:mark_id>",
    methods=["POST", "GET"]
)
def delete_mark(mark_id):

    conn = get_db()

    conn.execute(
        "DELETE FROM marks WHERE id = ?",
        (mark_id,)
    )

    conn.commit()
    conn.close()

    flash("Marks record deleted successfully.", "success")
    return redirect(url_for("dashboard"))


# --------------------------------------------------
# ADD STUDY PROGRESS
# --------------------------------------------------

@app.route("/add-progress", methods=["POST"])
def add_progress():

    subject_id = request.form.get("subject_id")
    study_date = request.form.get("study_date")
    minutes_studied = request.form.get("minutes_studied")

    try:
        subject_id = int(subject_id)
        minutes_studied = int(minutes_studied)

    except (ValueError, TypeError):
        flash("Please enter valid study details.", "error")
        return redirect(url_for("dashboard"))

    if minutes_studied <= 0:
        flash("Study time must be greater than zero.", "error")
        return redirect(url_for("dashboard"))

    if not study_date:
        study_date = date.today().strftime("%Y-%m-%d")

    conn = get_db()

    subject = conn.execute(
        "SELECT id FROM subjects WHERE id = ?",
        (subject_id,)
    ).fetchone()

    if not subject:
        conn.close()
        flash("Please select a valid subject.", "error")
        return redirect(url_for("dashboard"))

    conn.execute("""
        INSERT INTO study_progress
        (subject_id, study_date, minutes_studied)
        VALUES (?, ?, ?)
    """, (
        subject_id,
        study_date,
        minutes_studied
    ))

    conn.commit()
    conn.close()

    flash("Study progress added successfully.", "success")
    return redirect(url_for("dashboard"))


# --------------------------------------------------
# DELETE STUDY PROGRESS
# --------------------------------------------------

@app.route(
    "/delete-progress/<int:progress_id>",
    methods=["POST", "GET"]
)
def delete_progress(progress_id):

    conn = get_db()

    conn.execute(
        "DELETE FROM study_progress WHERE id = ?",
        (progress_id,)
    )

    conn.commit()
    conn.close()

    flash("Study progress deleted successfully.", "success")
    return redirect(url_for("dashboard"))


# --------------------------------------------------
# CLEAR ACADEMIC DATA
# --------------------------------------------------

@app.route("/clear-data", methods=["POST"])
def clear_data():

    conn = get_db()

    conn.execute("DELETE FROM study_progress")
    conn.execute("DELETE FROM marks")
    conn.execute("DELETE FROM subjects")

    conn.commit()
    conn.close()

    flash("Academic data cleared successfully.", "success")
    return redirect(url_for("dashboard"))


# --------------------------------------------------
# ERROR HANDLERS
# --------------------------------------------------

@app.errorhandler(404)
def page_not_found(error):
    return "Page not found. Please return to the dashboard.", 404


@app.errorhandler(500)
def internal_server_error(error):
    return "Something went wrong. Please check the application.", 500


# --------------------------------------------------
# START APPLICATION
# --------------------------------------------------

init_database()

if __name__ == "__main__":
    app.run(debug=True)