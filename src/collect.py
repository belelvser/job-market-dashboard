"""Collect IT/DS vacancies from Jooble API and save raw CSV."""

from __future__ import annotations

import argparse
import os
import time
from typing import Any

import pandas as pd
import requests
from dotenv import load_dotenv

DEFAULT_QUERIES = [
    "data scientist",
    "data analyst",
    "machine learning engineer",
    "data engineer",
    "mlops engineer",
    "python developer",
    "backend developer",
    "frontend developer",
    "full stack developer",
    "devops engineer",
    "software engineer",
    "qa engineer",
    "cloud engineer",
    "platform engineer",
    "site reliability engineer",
    "business intelligence analyst",
    "analytics engineer",
]

DEFAULT_LOCATIONS = [
    "Albania",
    "Andorra",
    "Armenia",
    "Austria",
    "Azerbaijan",
    "Belarus",
    "Belgium",
    "Bosnia and Herzegovina",
    "Bulgaria",
    "Croatia",
    "Cyprus",
    "Czech Republic",
    "Denmark",
    "Estonia",
    "Finland",
    "France",
    "Georgia",
    "Germany",
    "Greece",
    "Hungary",
    "Iceland",
    "Ireland",
    "Italy",
    "Kazakhstan",
    "Kosovo",
    "Latvia",
    "Liechtenstein",
    "Lithuania",
    "Luxembourg",
    "Malta",
    "Moldova",
    "Monaco",
    "Montenegro",
    "Netherlands",
    "North Macedonia",
    "Norway",
    "Poland",
    "Portugal",
    "Romania",
    "Russia",
    "San Marino",
    "Serbia",
    "Slovakia",
    "Slovenia",
    "Spain",
    "Sweden",
    "Switzerland",
    "Turkey",
    "Ukraine",
    "United Kingdom",
    "Vatican City",
    "Remote",
]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Collect vacancies from Jooble API.")
    parser.add_argument("--pages", type=int, default=2, help="Pages per query/location pair.")
    parser.add_argument("--per-page", type=int, default=100, help="Rows per API page (Jooble limit).")
    parser.add_argument("--delay", type=float, default=0.25, help="Delay between requests in seconds.")
    parser.add_argument("--checkpoint-every", type=int, default=2000, help="Save checkpoint every N rows.")
    parser.add_argument("--output", default="data/raw/jobs_raw.csv", help="Output CSV path.")
    parser.add_argument("--max-rows", type=int, default=0, help="Stop early after N rows (0 = no limit).")
    return parser.parse_args()


def get_api_url() -> str:
    load_dotenv()
    api_key = os.getenv("JOOBLE_API_KEY")
    if not api_key:
        raise ValueError("JOOBLE_API_KEY is missing. Set it in .env file.")
    return f"https://jooble.org/api/{api_key}"


def fetch_jobs(
    session: requests.Session,
    api_url: str,
    keyword: str,
    location: str,
    page: int,
    per_page: int,
    retries: int = 3,
) -> list[dict[str, Any]]:
    payload = {
        "keywords": keyword,
        "location": location,
        "page": str(page),
        "ResultOnPage": str(per_page),
    }
    headers = {"Content-Type": "application/json"}

    for attempt in range(1, retries + 1):
        try:
            response = session.post(api_url, json=payload, headers=headers, timeout=30)
            response.raise_for_status()
            data = response.json()
            jobs = data.get("jobs", [])
            return jobs if isinstance(jobs, list) else []
        except requests.RequestException as exc:
            if attempt == retries:
                raise RuntimeError(str(exc)) from exc
            time.sleep(min(3.0, 0.8 * attempt))

    return []


def save_csv(rows: list[dict[str, Any]], path: str) -> None:
    out_dir = os.path.dirname(path)
    if out_dir:
        os.makedirs(out_dir, exist_ok=True)
    pd.DataFrame(rows).to_csv(path, index=False)


def main() -> None:
    args = parse_args()
    api_url = get_api_url()

    all_rows: list[dict[str, Any]] = []
    total_requests = 0

    with requests.Session() as session:
        for location in DEFAULT_LOCATIONS:
            for keyword in DEFAULT_QUERIES:
                for page in range(1, args.pages + 1):
                    try:
                        jobs = fetch_jobs(
                            session=session,
                            api_url=api_url,
                            keyword=keyword,
                            location=location,
                            page=page,
                            per_page=args.per_page,
                        )
                        total_requests += 1

                        if not jobs:
                            print(f"EMPTY | {location} | {keyword} | page {page}")
                            break

                        for job in jobs:
                            job["query"] = keyword
                            job["country_requested"] = location
                            all_rows.append(job)

                        print(
                            f"OK | {location} | {keyword} | page {page} | "
                            f"+{len(jobs)} | total rows: {len(all_rows)}"
                        )

                        if args.checkpoint_every > 0 and len(all_rows) % args.checkpoint_every < len(jobs):
                            save_csv(all_rows, args.output)
                            print(f"Checkpoint saved: {args.output}")

                        if args.max_rows > 0 and len(all_rows) >= args.max_rows:
                            save_csv(all_rows, args.output)
                            print(f"Reached max rows ({args.max_rows}). Stopped early.")
                            print(f"Total requests made: {total_requests}")
                            return

                        time.sleep(max(0.0, args.delay))

                    except Exception as exc:
                        print(f"ERR | {location} | {keyword} | page {page} | {exc}")
                        time.sleep(1)

    save_csv(all_rows, args.output)
    print(f"Done. Total raw jobs saved: {len(all_rows)}")
    print(f"Total requests made: {total_requests}")


if __name__ == "__main__":
    main()
