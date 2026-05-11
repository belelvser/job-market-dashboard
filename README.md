# Europe IT Vacancies Dashboard

Final course project repository: data collection, preprocessing, and visualization of IT vacancies in Europe.

## What is included
- Raw dataset from Jooble: `data/raw/jobs_raw.csv`
- Cleaned dataset for analytics: `data/processed/jobs_clean.csv`
- Data pipeline scripts: `src/collect.py`, `src/clean.py`
- Frontend dashboard: `dashboard/index.html`, `dashboard/app.js`, `dashboard/styles.css`
- Supporting notebook: `notebooks/europe_jobs_cleaning_analysis_salary_monthly_usd.ipynb`

## Repository Structure
```text
job-market-dashboard/
|-- data/
|   |-- raw/
|   |   `-- jobs_raw.csv
|   `-- processed/
|       `-- jobs_clean.csv
|-- src/
|   |-- collect.py
|   `-- clean.py
|-- dashboard/
|   |-- index.html
|   |-- styles.css
|   |-- app.js
|   `-- vendor/
|       |-- chart.umd.min.js
|       `-- papaparse.min.js
|-- notebooks/
|   `-- europe_jobs_cleaning_analysis_salary_monthly_usd.ipynb
|-- .env.example
|-- requirements.txt
`-- README.md
```

## Requirements
- Python 3.10+
- pip

Install dependencies:
```bash
python -m venv .venv
.venv\\Scripts\\activate
pip install -r requirements.txt
```

## Environment
Create `.env` based on `.env.example`:
```env
JOOBLE_API_KEY=your_jooble_api_key_here
```

## Data Pipeline
1. Collect raw vacancies from Jooble (optional, if raw file already exists):
```bash
python src/collect.py --pages 2 --per-page 100 --output data/raw/jobs_raw.csv
```

2. Clean and normalize dataset:
```bash
python src/clean.py
```
Output:
- `data/processed/jobs_clean.csv`

## Run Dashboard
From repository root:
```bash
python -m http.server 8000
```
Open:
- `http://localhost:8000/dashboard/index.html`

## Dashboard Content
- Jobs by country
- Top IT specialties by median salary
- Salary distribution
- Top 10 job titles
- Top skills by median salary
- Top 10 companies
- Browse vacancies table with filtering, sorting, and pagination

## Notes
- Salary values are shown in monthly USD where available.
- Obvious outlier vacancy rows are excluded in frontend preprocessing.
- Dashboard reads data directly from `data/processed/jobs_clean.csv`.

## Submission Checklist
- Cleaned dataset committed
- Full source code committed
- Dashboard committed and runnable locally
