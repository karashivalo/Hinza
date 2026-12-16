"""
database.py — Simple SQLite storage for Hyperlocal Rain Map (Rwanda)

This file handles all database tasks:
1. Creating the SQLite database file (rain_map.db)
2. Creating two tables: 'gauges' and 'readings'
3. Adding sample Rwanda gauges and sample rainfall readings the first time it runs
4. Saving new readings (with photos) and loading gauge history
"""

import os
import sqlite3
from datetime import datetime, timedelta

# Name of the SQLite database file saved in the same folder
DB_NAME = "rain_map.db"

# Folder where uploaded rain gauge photos will be stored
PHOTO_FOLDER = "gauge_photos"


def get_connection():
    """Open a connection to the SQLite database file."""
    conn = sqlite3.connect(DB_NAME)
    # Return rows like dictionaries so we can write row["name"] instead of row[1]
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """Create tables and insert sample Rwanda data if the database is empty."""
    # Make sure the folder for uploaded gauge photos exists
    os.makedirs(PHOTO_FOLDER, exist_ok=True)

    conn = get_connection()
    cursor = conn.cursor()

    # Table 1: Community rain gauge stations across Rwanda
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS gauges (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            district TEXT NOT NULL,
            province TEXT NOT NULL,
            latitude REAL NOT NULL,
            longitude REAL NOT NULL,
            crop_focus TEXT NOT NULL
        )
    """)

    # Table 2: Individual rainfall measurements linked to a gauge
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS readings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            gauge_id TEXT NOT NULL,
            rainfall_mm REAL NOT NULL,
            recorded_at TEXT NOT NULL,
            photo_path TEXT,
            notes TEXT,
            FOREIGN KEY (gauge_id) REFERENCES gauges(id)
        )
    """)

    # Check if gauges already exist so we do not add sample data twice
    count = cursor.execute("SELECT COUNT(*) FROM gauges").fetchone()[0]

    if count == 0:
        # Sample community rain gauges in different provinces of Rwanda
        sample_gauges = [
            ("musanze-kinigi", "Kinigi Highland Co-op", "Musanze", "Northern", -1.454, 29.591, "Irish Potatoes & Beans"),
            ("kigali-nyarugenge", "Nyarugenge Terrace", "Kigali", "Kigali City", -1.9536, 30.0606, "Urban Vegetables & Beans"),
            ("nyamagabe-kitabi", "Kitabi Tea Edge", "Nyamagabe", "Southern", -2.536, 29.418, "Highland Tea & Wheat"),
            ("huye-tumba", "Tumba Hillside Farm", "Huye", "Southern", -2.611, 29.742, "Coffee & Sorghum"),
            ("rubavu-gisenyi", "Gisenyi Lake Belt", "Rubavu", "Western", -1.698, 29.256, "Bananas & Cassava"),
            ("nyagatare-karama", "Karama Savanna Plot", "Nyagatare", "Eastern", -1.298, 30.326, "Maize & Pasture"),
        ]

        cursor.executemany("""
            INSERT INTO gauges (id, name, district, province, latitude, longitude, crop_focus)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, sample_gauges)

        # Sample rainfall amounts (in mm) over the past 6 days
        sample_rainfall = {
            "musanze-kinigi": [14.5, 22.0, 4.2, 18.8, 29.4, 34.0],
            "kigali-nyarugenge": [3.5, 12.0, 0.0, 9.4, 15.2, 6.0],
            "nyamagabe-kitabi": [21.0, 35.5, 18.0, 27.6, 41.2, 48.0],
            "huye-tumba": [8.0, 14.5, 5.5, 22.4, 4.0, 18.5],
            "rubavu-gisenyi": [11.2, 24.0, 17.6, 8.4, 19.0, 26.2],
            "nyagatare-karama": [0.0, 4.5, 0.0, 7.8, 1.5, 2.4],
        }

        today = datetime.now()
        for gauge_id, values in sample_rainfall.items():
            for i, mm in enumerate(values):
                days_ago = len(values) - 1 - i
                date_str = (today - timedelta(days=days_ago)).strftime("%Y-%m-%d 07:15")
                cursor.execute("""
                    INSERT INTO readings (gauge_id, rainfall_mm, recorded_at, photo_path, notes)
                    VALUES (?, ?, ?, ?, ?)
                """, (gauge_id, mm, date_str, None, "Sample community reading"))

    conn.commit()
    conn.close()


def get_gauges_with_latest():
    """Return every gauge along with its most recent rainfall reading."""
    conn = get_connection()
    rows = conn.execute("""
        SELECT
            g.*,
            (
                SELECT r.rainfall_mm
                FROM readings r
                WHERE r.gauge_id = g.id
                ORDER BY r.recorded_at DESC, r.id DESC
                LIMIT 1
            ) AS latest_mm,
            (
                SELECT r.recorded_at
                FROM readings r
                WHERE r.gauge_id = g.id
                ORDER BY r.recorded_at DESC, r.id DESC
                LIMIT 1
            ) AS latest_date
        FROM gauges g
        ORDER BY g.district ASC
    """).fetchall()
    conn.close()
    return [dict(row) for row in rows]


def add_reading(gauge_id, rainfall_mm, recorded_at, uploaded_file=None, notes=""):
    """Save a new rainfall reading (and optional photo) to SQLite."""
    photo_path = None

    # If the user uploaded a photo, save it into the gauge_photos/ folder
    if uploaded_file is not None:
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        safe_name = f"{gauge_id}_{timestamp}_{uploaded_file.name}"
        photo_path = os.path.join(PHOTO_FOLDER, safe_name)
        with open(photo_path, "wb") as f:
            f.write(uploaded_file.getbuffer())

    conn = get_connection()
    conn.execute("""
        INSERT INTO readings (gauge_id, rainfall_mm, recorded_at, photo_path, notes)
        VALUES (?, ?, ?, ?, ?)
    """, (gauge_id, float(rainfall_mm), recorded_at, photo_path, notes))
    conn.commit()
    conn.close()


def get_gauge_history(gauge_id):
    """Load all readings for one gauge, sorted from oldest to newest."""
    conn = get_connection()
    rows = conn.execute("""
        SELECT id, rainfall_mm, recorded_at, photo_path, notes
        FROM readings
        WHERE gauge_id = ?
        ORDER BY recorded_at ASC, id ASC
    """, (gauge_id,)).fetchall()
    conn.close()
    return [dict(row) for row in rows]
