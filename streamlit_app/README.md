# Hyperlocal Rain Map — Python & Streamlit Version

This folder contains the simple **Python + Streamlit + Folium + SQLite** version of Hyperlocal Rain Map, written with clear comments for secondary school students.

## How Each File Works

1. **`database.py`** — Connects to a local SQLite file (`rain_map.db`), creates the `gauges` and `readings` tables, inserts 6 sample Rwandan rain gauges with recent sample data, and saves/loads rainfall measurements and uploaded photos.
2. **`app.py`** — Builds the 3 Streamlit screens:
   - **Map (`folium` + `streamlit-folium`)**: Plots each gauge on Rwanda (`[-1.94, 29.87]`) with circle pins sized and colored by rainfall in millimeters.
   - **Add Reading (`st.form`)**: Lets you pick a gauge, type rainfall in `mm`, upload a photo of the gauge, and save the date and time.
   - **History (`st.bar_chart`)**: Loads all readings for the chosen gauge from SQLite and charts rainfall over time.
3. **`requirements.txt`** — Lists the 4 Python packages needed (`streamlit`, `folium`, `streamlit-folium`, `pandas`).

## How to Run Locally

```bash
cd streamlit_app
pip install -r requirements.txt
streamlit run app.py
```
