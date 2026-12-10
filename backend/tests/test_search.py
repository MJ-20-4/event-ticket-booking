from datetime import datetime, time, timedelta, timezone

import pytest


@pytest.fixture
def seed_search_events(client, admin_auth_headers):
    base_date = datetime.now(timezone.utc).date() + timedelta(days=30)
    event_specs = [
        ("SEARCH-000", "Past Symphony Matinee", "Harbor Hall", "concert", -31, 50),
        ("SEARCH-001", "Midnight Symphony", "Harbor Hall", "concert", 10, 45),
        ("SEARCH-002", "Modern Art Expo", "Gallery Annex", "exhibition", 20, 25),
        (
            "SEARCH-003",
            "Symphony Family Matinee",
            "Harbor Hall",
            "concert",
            40,
            65,
        ),
        ("SEARCH-004", "Winter Food Festival", "Central Park", "festival", 55, 15),
    ]
    events = []

    for code, name, venue, category, day_offset, ticket_price in event_specs:
        starts_at = datetime.combine(
            base_date + timedelta(days=day_offset),
            time(hour=19),
            tzinfo=timezone.utc,
        )
        payload = {
            "code": code,
            "name": name,
            "venue": venue,
            "category": category,
            "starts_at": starts_at.isoformat(),
            "ticket_price": ticket_price,
            "seats_available": 150,
        }
        response = client.post(
            "/api/events",
            json=payload,
            headers=admin_auth_headers,
        )
        assert response.status_code == 201
        events.append(payload)

    return events, base_date


def _codes(response):
    assert response.status_code == 200
    return {event["code"] for event in response.json()}


def test_search_filters_name_partially_and_case_insensitively(
    client, seed_search_events
):
    response = client.get("/api/events/search", params={"name": "sYmPhOnY"})

    assert _codes(response) == {"SEARCH-001", "SEARCH-003"}


def test_search_filters_by_venue(client, seed_search_events):
    response = client.get("/api/events/search", params={"venue": "Harbor Hall"})

    assert _codes(response) == {"SEARCH-001", "SEARCH-003"}


def test_search_filters_by_category(client, seed_search_events):
    response = client.get("/api/events/search", params={"category": "concert"})

    assert _codes(response) == {"SEARCH-001", "SEARCH-003"}


def test_search_filters_by_minimum_price(client, seed_search_events):
    response = client.get("/api/events/search", params={"min_price": 45})

    assert _codes(response) == {"SEARCH-001", "SEARCH-003"}


def test_search_filters_by_maximum_price(client, seed_search_events):
    response = client.get("/api/events/search", params={"max_price": 25})

    assert _codes(response) == {"SEARCH-002", "SEARCH-004"}


def test_search_filters_by_date_from(client, seed_search_events):
    _, base_date = seed_search_events
    date_from = (base_date + timedelta(days=20)).isoformat()

    response = client.get(
        "/api/events/search",
        params={"date_from": date_from},
    )

    assert _codes(response) == {"SEARCH-002", "SEARCH-003", "SEARCH-004"}


def test_search_filters_by_date_to(client, seed_search_events):
    _, base_date = seed_search_events
    date_to = (base_date + timedelta(days=40)).isoformat()

    response = client.get(
        "/api/events/search",
        params={"date_to": date_to},
    )

    assert _codes(response) == {"SEARCH-001", "SEARCH-002", "SEARCH-003"}


def test_search_combines_filters_with_and(client, seed_search_events):
    _, base_date = seed_search_events
    response = client.get(
        "/api/events/search",
        params={
            "name": "SYMPH",
            "venue": "Harbor Hall",
            "category": "concert",
            "min_price": 60,
            "max_price": 70,
            "date_from": (base_date + timedelta(days=30)).isoformat(),
            "date_to": (base_date + timedelta(days=50)).isoformat(),
        },
    )

    assert _codes(response) == {"SEARCH-003"}


def test_search_returns_only_upcoming_events(client, seed_search_events):
    response = client.get("/api/events/search")

    assert _codes(response) == {
        "SEARCH-001",
        "SEARCH-002",
        "SEARCH-003",
        "SEARCH-004",
    }
