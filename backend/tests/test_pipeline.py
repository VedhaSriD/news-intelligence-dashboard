"""
tests/test_pipeline.py
Unit and API tests for NewsIntel backend pipeline.
"""
from datetime import datetime, timezone, timedelta
import math
import pytest

from app.services.fetch_news import normalize_url, url_hash, normalize_title
from app.services.deduplicate import (
    remove_exact_duplicates,
    build_clusters,
    select_winners,
    compute_freshness,
    composite_score,
    enrich_scores,
)
from app.services.classify import classify_article
from app.services.summarize import extractive_summary


def test_url_normalization_strips_tracking_and_trailing_slash():
    u1 = "https://www.bbc.com/news/world-12345/?utm_source=twitter&fbclid=abc#section"
    u2 = "https://bbc.com/news/world-12345"
    assert normalize_url(u1) == normalize_url(u2)
    assert url_hash(normalize_url(u1)) == url_hash(normalize_url(u2))


def test_headline_normalization_unicode_and_whitespace():
    t1 = "  OpenAI   Launches GPT-5 — New Era!  "
    t2 = "openai launches gpt 5 new era"
    assert normalize_title(t1) == t2


def test_layer1_exact_duplicate_removal():
    known = {"hash_existing"}
    articles = [
        {"url_hash": "hash_existing", "title": "Old"},
        {"url_hash": "hash_new_1", "title": "New 1"},
        {"url_hash": "hash_new_1", "title": "New 1 Dup"},
    ]
    unique, seen = remove_exact_duplicates(articles, known)
    assert len(unique) == 1
    assert unique[0]["title"] == "New 1"
    assert "hash_new_1" in seen


def test_layer2_3_fuzzy_clustering_and_time_window():
    now = datetime.now(timezone.utc)
    a1 = {
        "title": "Global Markets Rally After Central Bank Cuts Interest Rates",
        "title_normalized": normalize_title("Global Markets Rally After Central Bank Cuts Interest Rates"),
        "published_at": now - timedelta(hours=1),
        "source_name": "Reuters",
    }
    a2 = {
        "title": "Global Markets Rally After Central Bank Cuts Rates",
        "title_normalized": normalize_title("Global Markets Rally After Central Bank Cuts Rates"),
        "published_at": now - timedelta(hours=2),
        "source_name": "BBC News",
    }
    a3_old = {
        "title": "Global Markets Rally After Central Bank Cuts Interest Rates",
        "title_normalized": normalize_title("Global Markets Rally After Central Bank Cuts Interest Rates"),
        "published_at": now - timedelta(hours=25),  # outside 18h window
        "source_name": "Bloomberg",
    }
    clusters = build_clusters([a1, a2, a3_old])
    assert len(clusters) == 2


def test_false_positive_prevention_conflicting_numbers():
    now = datetime.now(timezone.utc)
    a1 = {
        "title": "Company Reports Q1 2025 Revenue Growth",
        "title_normalized": normalize_title("Company Reports Q1 2025 Revenue Growth"),
        "published_at": now,
    }
    a2 = {
        "title": "Company Reports Q2 2026 Revenue Growth",
        "title_normalized": normalize_title("Company Reports Q2 2026 Revenue Growth"),
        "published_at": now,
    }
    clusters = build_clusters([a1, a2])
    assert len(clusters) == 2


def test_freshness_decay_half_life_24h():
    now = datetime.now(timezone.utc)
    f0 = compute_freshness(now)
    f24 = compute_freshness(now - timedelta(hours=24))
    assert math.isclose(f0, 1.0, rel_tol=1e-2)
    assert math.isclose(f24, 0.5, rel_tol=1e-2)


def test_layer4_winner_selection():
    now = datetime.now(timezone.utc)
    low = {
        "title": "Tech Giant Announces New Chip",
        "title_normalized": "tech giant announces new chip",
        "published_at": now - timedelta(hours=5),
        "source_name": "Unknown Blog",
        "content_snippet": "Short",
    }
    high = {
        "title": "Tech Giant Announces New Chip",
        "title_normalized": "tech giant announces new chip",
        "published_at": now - timedelta(hours=1),
        "source_name": "Reuters",
        "content_snippet": "A" * 450,
        "image_url": "https://example.com/img.jpg",
        "author": "Jane Doe",
    }
    enriched = enrich_scores([low, high])
    result = select_winners([[enriched[0], enriched[1]]])
    reps = [a for a in result if a["is_cluster_representative"]]
    assert len(reps) == 1
    assert reps[0]["source_name"] == "Reuters"
    assert reps[0]["cluster_source_count"] == 2


def test_classification_and_summarization():
    cat = classify_article("OpenAI releases new LLM model", "Artificial intelligence breakthrough")
    assert cat == "ai"
    summary = extractive_summary("First sentence is here. Second sentence has details. Third sentence.")
    assert "First sentence" in summary
    assert "Second sentence" in summary
