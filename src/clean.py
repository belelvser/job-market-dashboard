import html
import os
import re

import pandas as pd

RAW_PATH = "data/raw/jobs_raw.csv"
OUT_PATH = "data/processed/jobs_clean.csv"

DS_TITLE_KEYWORDS = [
    "data scientist",
    "data analyst",
    "machine learning",
    "ml engineer",
    "data engineer",
    "analytics engineer",
    "ai engineer",
    "business intelligence",
    "bi analyst",
    "computer vision",
    "nlp engineer",
]

IT_TITLE_KEYWORDS = [
    "software engineer",
    "software developer",
    "backend developer",
    "frontend developer",
    "full stack developer",
    "full-stack developer",
    "devops engineer",
    "site reliability engineer",
    "sre",
    "qa engineer",
    "test engineer",
    "python developer",
    "java developer",
    "cloud engineer",
    "platform engineer",
]

BAD_TITLE_KEYWORDS = [
    "manager",
    "sales",
    "marketing",
    "communications",
    "technician",
    "support technician",
    "student affairs",
    "product support",
    "sanitation",
    "real estate",
    "optical design",
    "general manager",
    "relations",
]


def clean_html_text(text: object) -> str:
    text = "" if pd.isna(text) else str(text)
    text = html.unescape(text)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def detect_category(title: str, snippet: str, query: str) -> str:
    text = f"{title} {snippet} {query}".lower()

    if any(keyword in text for keyword in DS_TITLE_KEYWORDS):
        return "DS"
    if any(keyword in text for keyword in IT_TITLE_KEYWORDS):
        return "IT"
    return "Other"


def is_relevant_job(title: str, snippet: str, query: str) -> bool:
    text = f"{title} {snippet} {query}".lower()

    has_good_keyword = any(keyword in text for keyword in DS_TITLE_KEYWORDS + IT_TITLE_KEYWORDS)
    has_bad_keyword = any(keyword in title.lower() for keyword in BAD_TITLE_KEYWORDS)

    return has_good_keyword and not has_bad_keyword


def detect_remote(title: str, location: str, snippet: str) -> int:
    text = f"{title} {location} {snippet}".lower()
    remote_words = ["remote", "hybrid", "work from home", "home office"]
    return int(any(word in text for word in remote_words))


def detect_seniority(title: str) -> str:
    text = title.lower()
    if "junior" in text or re.search(r"\bjr\b", text):
        return "Junior"
    if "senior" in text or re.search(r"\bsr\b", text):
        return "Senior"
    if "lead" in text:
        return "Lead"
    if "middle" in text or re.search(r"\bmid\b", text):
        return "Middle"
    return "Unknown"


def main() -> None:
    df = pd.read_csv(RAW_PATH)

    keep_cols = [
        "id",
        "title",
        "company",
        "location",
        "salary",
        "source",
        "type",
        "link",
        "snippet",
        "updated",
        "query",
        "country_requested",
    ]
    df = df[[column for column in keep_cols if column in df.columns]].copy()

    # Normalize text fields.
    for column in [
        "title",
        "company",
        "location",
        "salary",
        "source",
        "type",
        "link",
        "snippet",
        "query",
        "country_requested",
    ]:
        if column in df.columns:
            df[column] = df[column].apply(clean_html_text)

    # Remove rows with empty titles.
    df = df[df["title"].notna()]
    df = df[df["title"].str.strip() != ""]

    # Deduplicate by ID and link.
    if "id" in df.columns:
        df = df.drop_duplicates(subset=["id"], keep="first")
    if "link" in df.columns:
        df = df.drop_duplicates(subset=["link"], keep="first")

    # Category + relevance filtering.
    df["category"] = df.apply(
        lambda row: detect_category(
            str(row.get("title", "")),
            str(row.get("snippet", "")),
            str(row.get("query", "")),
        ),
        axis=1,
    )

    df["is_relevant"] = df.apply(
        lambda row: is_relevant_job(
            str(row.get("title", "")),
            str(row.get("snippet", "")),
            str(row.get("query", "")),
        ),
        axis=1,
    )

    df = df[df["is_relevant"]]
    df = df[df["category"].isin(["DS", "IT"])]

    # Feature engineering.
    df["is_remote"] = df.apply(
        lambda row: detect_remote(
            str(row.get("title", "")),
            str(row.get("location", "")),
            str(row.get("snippet", "")),
        ),
        axis=1,
    )
    df["seniority"] = df["title"].apply(detect_seniority)
    df["salary_available"] = df["salary"].fillna("").str.strip().ne("").astype(int)

    # Normalize empty categorical values.
    for column in ["company", "source", "type"]:
        if column in df.columns:
            df[column] = df[column].replace("", "Unknown")

    if "updated" in df.columns:
        df = df.sort_values(by="updated", ascending=False)

    os.makedirs("data/processed", exist_ok=True)
    df.to_csv(OUT_PATH, index=False)

    print(f"Saved cleaned jobs: {len(df)}")
    print(df[["title", "company", "country_requested", "category"]].head(10))


if __name__ == "__main__":
    main()
