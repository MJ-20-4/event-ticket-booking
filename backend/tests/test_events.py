from datetime import datetime, timedelta, timezone
from uuid import uuid4


def _event_payload(**overrides):
    payload = {
        "code": f"EVT-{uuid4().hex[:12]}",
        "name": "Summer concert",
        "venue": "Riverside Arena",
        "category": "concert",
        "starts_at": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
        "ticket_price": 45.50,
        "seats_available": 250,
    }
    payload.update(overrides)
    return payload


def test_admin_can_create_event(client, admin_auth_headers):
    payload = _event_payload(image_url="https://example.com/summer-concert.jpg")

    response = client.post(
        "/api/events",
        json=payload,
        headers=admin_auth_headers,
    )

    assert response.status_code == 201
    event = response.json()
    assert event["code"] == payload["code"]
    assert event["name"] == payload["name"]
    assert event["venue"] == payload["venue"]
    assert event["category"] == payload["category"]
    assert event["image_url"] == payload["image_url"]
    assert event["image_urls"] == [payload["image_url"]]
    returned_starts_at = datetime.fromisoformat(
        event["starts_at"].replace("Z", "+00:00")
    )
    assert returned_starts_at == datetime.fromisoformat(payload["starts_at"])
    assert event["ticket_price"] == payload["ticket_price"]
    assert event["seats_available"] == payload["seats_available"]
    assert "id" in event


def test_admin_can_update_event_image_url(client, admin_auth_headers):
    headers = admin_auth_headers
    create_response = client.post(
        "/api/events",
        json=_event_payload(image_url="https://example.com/old-image.jpg"),
        headers=headers,
    )
    assert create_response.status_code == 201

    updated_image_url = "https://example.com/new-image.jpg"
    response = client.put(
        f"/api/events/{create_response.json()['id']}",
        json={"image_url": updated_image_url},
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["image_url"] == updated_image_url
    assert response.json()["image_urls"] == [updated_image_url]


def test_admin_can_create_event_with_multiple_images(client, admin_auth_headers):
    image_urls = [
        "https://example.com/concert-1.jpg",
        "https://example.com/concert-2.jpg",
        "https://example.com/concert-3.jpg",
    ]

    response = client.post(
        "/api/events",
        json=_event_payload(image_urls=image_urls),
        headers=admin_auth_headers,
    )

    assert response.status_code == 201
    assert response.json()["image_urls"] == image_urls
    assert response.json()["image_url"] == image_urls[0]


def test_admin_can_update_event_with_multiple_images(client, admin_auth_headers):
    create_response = client.post(
        "/api/events",
        json=_event_payload(),
        headers=admin_auth_headers,
    )
    assert create_response.status_code == 201

    image_urls = [
        "https://example.com/concert-1.jpg",
        "https://example.com/concert-2.jpg",
    ]
    response = client.put(
        f"/api/events/{create_response.json()['id']}",
        json={"image_urls": image_urls},
        headers=admin_auth_headers,
    )

    assert response.status_code == 200
    assert response.json()["image_urls"] == image_urls
    assert response.json()["image_url"] == image_urls[0]


def test_creating_event_with_more_than_five_images_returns_validation_error(
    client, admin_auth_headers
):
    response = client.post(
        "/api/events",
        json=_event_payload(
            image_urls=[f"https://example.com/concert-{index}.jpg" for index in range(6)]
        ),
        headers=admin_auth_headers,
    )

    assert response.status_code == 422


def test_non_admin_cannot_create_event(client, auth_headers):
    response = client.post(
        "/api/events",
        json=_event_payload(),
        headers=auth_headers,
    )

    assert response.status_code == 403


def test_creating_event_with_duplicate_code_returns_conflict(
    client, admin_auth_headers
):
    headers = admin_auth_headers
    first_payload = _event_payload()
    first_response = client.post("/api/events", json=first_payload, headers=headers)
    assert first_response.status_code == 201

    duplicate_response = client.post(
        "/api/events",
        json=_event_payload(code=first_payload["code"]),
        headers=headers,
    )

    assert duplicate_response.status_code == 409


def test_updating_event_to_another_events_code_returns_conflict(
    client, admin_auth_headers
):
    headers = admin_auth_headers
    first_payload = _event_payload()
    second_payload = _event_payload()
    first_response = client.post("/api/events", json=first_payload, headers=headers)
    second_response = client.post("/api/events", json=second_payload, headers=headers)
    assert first_response.status_code == 201
    assert second_response.status_code == 201

    first_event = first_response.json()
    update_response = client.put(
        f"/api/events/{first_event['id']}",
        json=_event_payload(
            code=second_payload["code"],
            name=first_payload["name"],
            venue=first_payload["venue"],
            category=first_payload["category"],
        ),
        headers=headers,
    )

    assert update_response.status_code == 409


def test_list_events_returns_only_upcoming_events(client, admin_auth_headers):
    headers = admin_auth_headers
    past_payload = _event_payload(
        code=f"PAST-{uuid4().hex[:12]}",
        starts_at=(datetime.now(timezone.utc) - timedelta(days=30)).isoformat(),
    )
    upcoming_payload = _event_payload()
    past_response = client.post("/api/events", json=past_payload, headers=headers)
    upcoming_response = client.post(
        "/api/events",
        json=upcoming_payload,
        headers=headers,
    )
    assert past_response.status_code == 201
    assert upcoming_response.status_code == 201

    response = client.get("/api/events")

    assert response.status_code == 200
    event_codes = {event["code"] for event in response.json()}
    assert upcoming_payload["code"] in event_codes
    assert past_payload["code"] not in event_codes


def test_admin_can_delete_event(client, admin_auth_headers):
    headers = admin_auth_headers
    create_response = client.post(
        "/api/events",
        json=_event_payload(),
        headers=headers,
    )
    assert create_response.status_code == 201

    response = client.delete(
        f"/api/events/{create_response.json()['id']}",
        headers=headers,
    )

    assert response.status_code == 204


def test_non_admin_cannot_delete_event(client, auth_headers, admin_auth_headers):
    admin_headers = admin_auth_headers
    create_response = client.post(
        "/api/events",
        json=_event_payload(),
        headers=admin_headers,
    )
    assert create_response.status_code == 201

    response = client.delete(
        f"/api/events/{create_response.json()['id']}",
        headers=auth_headers,
    )

    assert response.status_code == 403
