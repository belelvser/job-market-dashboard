# Job Market Dashboard (HH + IT/DS)

Проект по скрапингу вакансий и визуализации рынка труда в направлениях Data Science и IT.

## Goal
Собрать, очистить и визуализировать **5000 вакансий** (после cleaning) по DS/IT (RU или global),
подготовить **деплой дашборда** и выложить **полный код в GitHub**.

**Deadline:** May 11th

## Project Structure
```text
job-market-dashboard/
├── data/
│   ├── raw/
│   └── processed/
├── src/
├── dashboard/
├── notebooks/
├── requirements.txt
└── README.md
```

## Suggested Workflow
1. Scraping: парсинг вакансий с HH (и/или global источников).
2. Cleaning: удаление дублей, нормализация зарплат/валют, очистка текстов.
3. Feature engineering: навыки, грейд, регион, тип занятости, зарплатные диапазоны.
4. Visualization: ключевые метрики и интерактивные графики.
5. Deployment: публикация дашборда.

## Deliverables
- Репозиторий на GitHub с полным кодом.
- Обработанный датасет (минимум 5000 вакансий после очистки).
- Деплой дашборда и ссылка для проверки.

## Quick Start
```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```
