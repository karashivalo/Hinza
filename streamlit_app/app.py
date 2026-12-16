"""
app.py — Hyperlocal Rain Map for Farmers and Communities in Rwanda

Built with:
- Streamlit (for the web screens, forms, and charts)
- Folium (for the interactive Rwanda map with rainfall pins)
- SQLite via database.py (to store gauges, readings, and photo paths)

Run this file in your terminal with:
    streamlit run app.py
"""

from datetime import datetime
import folium
import pandas as pd
import streamlit as st
from streamlit_folium import st_folium

import database

# 1. Configure the page title and layout
st.set_page_config(
    page_title="Hyperlocal Rain Map · Rwanda",
    page_icon="🌧️",
    layout="wide",
)

# 2. Make sure the SQLite database and sample Rwanda data are ready
database.init_db()

st.title("Hyperlocal Rain Map")
st.caption("Community rainfall tracking across Rwanda — simple field readings, live map, and history.")

# Load all gauges from SQLite so every screen can use them
gauges = database.get_gauges_with_latest()
gauge_options = {f"{g['district']} — {g['name']}": g["id"] for g in gauges}


def get_rain_color(mm):
    """Choose a pin color based on how much rain fell (in millimeters)."""
    if mm <= 0.5:
        return "#64748B"  # Gray: Dry / Trace
    elif mm < 5:
        return "#0284C7"  # Sky blue: Light rain
    elif mm < 20:
        return "#0D9488"  # Teal: Moderate rain
    elif mm < 45:
        return "#D97706"  # Amber: Heavy rain
    else:
        return "#B91C1C"  # Red: Intense rain


# Create the 3 screens as clean tabs
tab_map, tab_add, tab_history = st.tabs(["🗺️ Map", "➕ Add Reading", "📈 History"])


# ==============================================================================
# SCREEN 1: ADD READING
# Choose a gauge, enter rainfall in mm, upload a photo, and save date & time.
# ==============================================================================
with tab_add:
    st.subheader("Add a New Rain Gauge Reading")

    # st.form groups inputs together so the page only saves when you click Submit
    with st.form("add_reading_form", clear_on_submit=True):
        selected_label = st.selectbox(
            "1. Choose a rain gauge",
            options=list(gauge_options.keys()),
        )

        col_mm, col_date, col_time = st.columns(3)
        with col_mm:
            rainfall_mm = st.number_input(
                "2. Rainfall (mm)",
                min_value=0.0,
                max_value=500.0,
                value=10.0,
                step=0.5,
            )
        with col_date:
            reading_date = st.date_input("3. Date", value=datetime.now().date())
        with col_time:
            reading_time = st.time_input("4. Time", value=datetime.now().time())

        uploaded_photo = st.file_uploader(
            "5. Upload a photo of the rain gauge (optional)",
            type=["jpg", "jpeg", "png"],
        )

        notes = st.text_input(
            "6. Short field note (optional)",
            placeholder="Example: Morning check after overnight rain",
        )

        submitted = st.form_submit_button("Save Reading")

        if submitted:
            gauge_id = gauge_options[selected_label]
            recorded_at = f"{reading_date.strftime('%Y-%m-%d')} {reading_time.strftime('%H:%M')}"

            database.add_reading(
                gauge_id=gauge_id,
                rainfall_mm=rainfall_mm,
                recorded_at=recorded_at,
                uploaded_file=uploaded_photo,
                notes=notes,
            )

            st.success(f"Saved {rainfall_mm:.1f} mm for {selected_label} at {recorded_at}!")
            # Reload the app so the Map and History tabs immediately show the new data
            st.rerun()


# ==============================================================================
# SCREEN 2: INTERACTIVE MAP
# Show each gauge as a pin on Rwanda, sized and colored by rainfall amount.
# ==============================================================================
with tab_map:
    st.subheader("Rwanda Community Rain Map")
    st.write("Each circle is a community rain gauge. Larger, warmer circles mean heavier recent rainfall.")

    # Center the Folium map on Rwanda (latitude -1.94, longitude 29.87)
    rwanda_map = folium.Map(location=[-1.94, 29.87], zoom_start=8, tiles="OpenStreetMap")

    # Add one circle marker for every gauge in the database
    for g in gauges:
        mm = g["latest_mm"] if g["latest_mm"] is not None else 0.0
        pin_color = get_rain_color(mm)

        # Make the circle radius grow with rainfall (between 8 and 24 pixels)
        pin_radius = max(8, min(24, 8 + mm * 0.35))

        popup_html = (
            f"<b>{g['district']} · {g['name']}</b><br>"
            f"Latest rainfall: <b>{mm:.1f} mm</b><br>"
            f"Recorded: {g['latest_date'] or 'No readings yet'}<br>"
            f"Crops: {g['crop_focus']}"
        )

        folium.CircleMarker(
            location=[g["latitude"], g["longitude"]],
            radius=pin_radius,
            color=pin_color,
            fill=True,
            fill_color=pin_color,
            fill_opacity=0.75,
            popup=folium.Popup(popup_html, max_width=250),
            tooltip=f"{g['district']}: {mm:.1f} mm",
        ).add_to(rwanda_map)

    # Display the Folium map inside Streamlit
    st_folium(rwanda_map, width=None, height=480, use_container_width=True)

    # Show a simple summary table right underneath the map
    st.write("**Latest Readings by Gauge**")
    summary_df = pd.DataFrame([
        {
            "District": g["district"],
            "Gauge Name": g["name"],
            "Province": g["province"],
            "Latest Rain (mm)": g["latest_mm"] or 0.0,
            "Last Updated": g["latest_date"] or "—",
        }
        for g in gauges
    ])
    st.dataframe(summary_df, use_container_width=True, hide_index=True)


# ==============================================================================
# SCREEN 3: HISTORY CHART
# Show a chart of rainfall over time for the selected gauge.
# ==============================================================================
with tab_history:
    st.subheader("Rainfall History by Gauge")

    chosen_label = st.selectbox(
        "Select a gauge to inspect its rainfall over time",
        options=list(gauge_options.keys()),
        key="history_gauge_picker",
    )
    chosen_gauge_id = gauge_options[chosen_label]
    history_rows = database.get_gauge_history(chosen_gauge_id)

    if not history_rows:
        st.info("No readings saved for this gauge yet. Add one in the 'Add Reading' tab!")
    else:
        df = pd.DataFrame(history_rows)

        # Quick summary numbers
        total_rain = df["rainfall_mm"].sum()
        peak_rain = df["rainfall_mm"].max()

        c1, c2, c3 = st.columns(3)
        c1.metric("Total Recorded", f"{total_rain:.1f} mm")
        c2.metric("Highest Single Reading", f"{peak_rain:.1f} mm")
        c3.metric("Total Readings", len(df))

        # Plot rainfall over time using a bar chart
        chart_df = df.set_index("recorded_at")[["rainfall_mm"]]
        st.bar_chart(chart_df)

        # Show the saved entries and any uploaded rain gauge photos
        st.write("**Saved Measurements & Photos**")
        for row in reversed(history_rows):
            with st.expander(f"{row['recorded_at']} — {row['rainfall_mm']:.1f} mm"):
                if row["notes"]:
                    st.write(f"Note: {row['notes']}")
                if row["photo_path"]:
                    st.image(row["photo_path"], caption="Uploaded gauge photo", width=320)
                else:
                    st.caption("No photo uploaded for this reading.")
