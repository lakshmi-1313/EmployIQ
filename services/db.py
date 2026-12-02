"""
NSEP 2.0 - Database Management Service
Provides persistent SQLite storage for users, candidate profiles,
job catalog, applications workflow, interview logs, and audit history.
"""

import sqlite3
import hashlib
import os
import json
from pathlib import Path
from typing import Optional, Dict, Any, List, Tuple

DB_PATH = Path(__file__).resolve().parent.parent / "nsep.db"


def _get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """Initialize database tables with appropriate constraints and indexes."""
    with _get_connection() as conn:
        cursor = conn.cursor()

        # Users table
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            salt TEXT NOT NULL,
            role TEXT DEFAULT 'candidate',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """)

        # Profiles table
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS profiles (
            user_id INTEGER PRIMARY KEY,
            data_json TEXT NOT NULL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        );
        """)

        # Jobs table
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS jobs (
            job_id TEXT PRIMARY KEY,
            role TEXT NOT NULL,
            company TEXT NOT NULL,
            domain TEXT NOT NULL,
            location TEXT NOT NULL,
            work_mode TEXT NOT NULL,
            salary_min_lpa REAL NOT NULL,
            salary_max_lpa REAL NOT NULL,
            required_skills TEXT NOT NULL,
            preferred_skills TEXT NOT NULL,
            description TEXT NOT NULL
        );
        """)

        # Applications table
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS applications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            job_id TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'Saved',
            notes TEXT DEFAULT '',
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(user_id, job_id),
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
            FOREIGN KEY (job_id) REFERENCES jobs (job_id) ON DELETE CASCADE
        );
        """)

        # Mock interviews table
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS interviews (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            role TEXT NOT NULL,
            question TEXT NOT NULL,
            answer TEXT NOT NULL,
            score REAL,
            feedback TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        );
        """)

        # Activity history table
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            module TEXT NOT NULL,
            input_json TEXT,
            output_text TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        );
        """)

        # Seed default admin user if absent
        cursor.execute("SELECT id FROM users WHERE email = 'admin@nsep.gov.in'")
        if not cursor.fetchone():
            salt = os.urandom(16).hex()
            pw_hash = hashlib.pbkdf2_hmac("sha256", "Admin@1234".encode(), salt.encode(), 100000).hex()
            cursor.execute("""
                INSERT INTO users (name, email, password_hash, salt, role)
                VALUES ('System Administrator', 'admin@nsep.gov.in', ?, ?, 'admin')
            """, (pw_hash, salt))

        conn.commit()


# -------------------------------------------------------------------------
# User Authentication & Management
# -------------------------------------------------------------------------
def register(name: str, email: str, password: str, role: str = "candidate") -> Tuple[bool, str]:
    """Register a new user account with PBKDF2 hashing."""
    email_clean = email.strip().lower()
    salt = os.urandom(16).hex()
    pw_hash = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 100000).hex()

    try:
        with _get_connection() as conn:
            conn.execute(
                "INSERT INTO users (name, email, password_hash, salt, role) VALUES (?, ?, ?, ?, ?)",
                (name.strip(), email_clean, pw_hash, salt, role)
            )
            conn.commit()
            return True, "Account created successfully. You may now sign in."
    except sqlite3.IntegrityError:
        return False, "An account with this email address already exists."
    except Exception as exc:
        return False, f"Registration error: {str(exc)}"


def login(email: str, password: str) -> Optional[Dict[str, Any]]:
    """Authenticate credentials and return user object or None."""
    email_clean = email.strip().lower()
    with _get_connection() as conn:
        row = conn.execute("SELECT * FROM users WHERE email = ?", (email_clean,)).fetchone()
        if not row:
            return None

        salt = row["salt"]
        pw_hash = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 100000).hex()
        if pw_hash == row["password_hash"]:
            return {
                "id": row["id"],
                "name": row["name"],
                "email": row["email"],
                "role": row["role"],
                "created_at": row["created_at"],
            }
    return None


# -------------------------------------------------------------------------
# Profiles
# -------------------------------------------------------------------------
def get_profile(user_id: int) -> Dict[str, Any]:
    with _get_connection() as conn:
        row = conn.execute("SELECT data_json FROM profiles WHERE user_id = ?", (user_id,)).fetchone()
        if row and row["data_json"]:
            try:
                return json.loads(row["data_json"])
            except Exception:
                return {}
    return {}


def save_profile(user_id: int, profile_data: Dict[str, Any]) -> bool:
    with _get_connection() as conn:
        conn.execute(
            """
            INSERT INTO profiles (user_id, data_json, updated_at)
            VALUES (?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(user_id) DO UPDATE SET
                data_json = excluded.data_json,
                updated_at = CURRENT_TIMESTAMP
            """,
            (user_id, json.dumps(profile_data))
        )
        conn.commit()
        return True


# -------------------------------------------------------------------------
# Jobs Catalog
# -------------------------------------------------------------------------
def seed_jobs(job_rows):
    """Seed or update jobs table from data iterator."""
    with _get_connection() as conn:
        for j in job_rows:
            # Tuple: job_id, role, company, domain, location, work_mode, min_lpa, max_lpa, req_skills, pref_skills, desc
            conn.execute(
                """
                INSERT OR REPLACE INTO jobs (
                    job_id, role, company, domain, location, work_mode,
                    salary_min_lpa, salary_max_lpa, required_skills, preferred_skills, description
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (j[0], j[1], j[2], j[3], j[4], j[5], float(j[6]), float(j[7]), str(j[8]), str(j[9]), str(j[10]))
            )
        conn.commit()


def all_jobs() -> List[Dict[str, Any]]:
    with _get_connection() as conn:
        rows = conn.execute("SELECT * FROM jobs ORDER BY role ASC").fetchall()
        return [dict(r) for r in rows]


# -------------------------------------------------------------------------
# Applications Tracker
# -------------------------------------------------------------------------
def applications(user_id: int) -> List[Dict[str, Any]]:
    with _get_connection() as conn:
        rows = conn.execute(
            """
            SELECT a.id, a.user_id, a.job_id, a.status, a.notes, a.updated_at,
                   j.role, j.company, j.location, j.work_mode, j.salary_min_lpa, j.salary_max_lpa
            FROM applications a
            JOIN jobs j ON a.job_id = j.job_id
            WHERE a.user_id = ?
            ORDER BY a.updated_at DESC
            """,
            (user_id,)
        ).fetchall()
        return [dict(r) for r in rows]


def upsert_application(user_id: int, job_id: str, status: str = "Saved", notes: str = ""):
    with _get_connection() as conn:
        conn.execute(
            """
            INSERT INTO applications (user_id, job_id, status, notes, updated_at)
            VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(user_id, job_id) DO UPDATE SET
                status = excluded.status,
                notes = excluded.notes,
                updated_at = CURRENT_TIMESTAMP
            """,
            (user_id, job_id, status, notes)
        )
        conn.commit()


# -------------------------------------------------------------------------
# Activity History & Interviews
# -------------------------------------------------------------------------
def save_history(user_id: int, module: str, input_data: Any, output_text: str):
    with _get_connection() as conn:
        conn.execute(
            "INSERT INTO history (user_id, module, input_json, output_text) VALUES (?, ?, ?, ?)",
            (user_id, module, json.dumps(input_data) if not isinstance(input_data, str) else input_data, output_text)
        )
        conn.commit()


def history(user_id: int) -> List[Dict[str, Any]]:
    with _get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM history WHERE user_id = ? ORDER BY id DESC LIMIT 100",
            (user_id,)
        ).fetchall()
        return [dict(r) for r in rows]


def save_interview(user_id: int, role: str, question: str, answer: str, score: Optional[float], feedback: str):
    with _get_connection() as conn:
        conn.execute(
            """
            INSERT INTO interviews (user_id, role, question, answer, score, feedback)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (user_id, role, question, answer, score, feedback)
        )
        conn.commit()


# -------------------------------------------------------------------------
# Aggregated Statistics
# -------------------------------------------------------------------------
def user_stats(user_id: int) -> Dict[str, int]:
    with _get_connection() as conn:
        app_count = conn.execute("SELECT COUNT(*) FROM applications WHERE user_id = ?", (user_id,)).fetchone()[0]
        interview_count = conn.execute("SELECT COUNT(*) FROM interviews WHERE user_id = ?", (user_id,)).fetchone()[0]
        return {
            "applications": app_count,
            "interviews": interview_count,
        }


def admin_stats() -> Dict[str, int]:
    with _get_connection() as conn:
        users = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
        profiles = conn.execute("SELECT COUNT(*) FROM profiles").fetchone()[0]
        apps = conn.execute("SELECT COUNT(*) FROM applications").fetchone()[0]
        interviews = conn.execute("SELECT COUNT(*) FROM interviews").fetchone()[0]
        return {
            "users": users,
            "profiles": profiles,
            "applications": apps,
            "interviews": interviews,
        }
