from datetime import datetime, timezone
from decimal import Decimal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_serializer,
    field_validator,
    model_validator,
)


def _normalize_starts_at(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def _synchronize_image_fields(
    image_url: str | None,
    image_urls: list[str] | None,
) -> tuple[str | None, list[str]]:
    urls = [url.strip() for url in image_urls or [] if url.strip()]
    legacy_url = image_url.strip() if image_url and image_url.strip() else None

    if legacy_url:
        if urls:
            urls[0] = legacy_url
        else:
            urls = [legacy_url]
    elif urls:
        legacy_url = urls[0]

    return legacy_url, urls


class EventCreate(BaseModel):
    code: str = Field(min_length=1, max_length=64)
    name: str = Field(min_length=1, max_length=200)
    venue: str = Field(min_length=1, max_length=200)
    category: str = Field(min_length=1, max_length=100)
    starts_at: datetime
    ticket_price: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    seats_available: int = Field(ge=0)
    image_url: str | None = None
    image_urls: list[str] = Field(default_factory=list, max_length=5)

    @model_validator(mode="after")
    def synchronize_image_fields(self) -> "EventCreate":
        self.image_url, self.image_urls = _synchronize_image_fields(
            self.image_url,
            self.image_urls,
        )
        return self

    @field_validator("starts_at")
    @classmethod
    def normalize_starts_at(cls, value: datetime) -> datetime:
        return _normalize_starts_at(value)


class EventUpdate(BaseModel):
    code: str | None = Field(default=None, min_length=1, max_length=64)
    name: str | None = Field(default=None, min_length=1, max_length=200)
    venue: str | None = Field(default=None, min_length=1, max_length=200)
    category: str | None = Field(default=None, min_length=1, max_length=100)
    starts_at: datetime | None = None
    ticket_price: Decimal | None = Field(
        default=None,
        gt=0,
        max_digits=10,
        decimal_places=2,
    )
    seats_available: int | None = Field(default=None, ge=0)
    image_url: str | None = None
    image_urls: list[str] | None = Field(default=None, max_length=5)

    @model_validator(mode="after")
    def synchronize_image_fields(self) -> "EventUpdate":
        provided_fields = self.model_fields_set.intersection(
            {"image_url", "image_urls"}
        )
        if not provided_fields:
            return self

        image_urls = (
            self.image_urls
            if "image_urls" in provided_fields
            else ([self.image_url] if self.image_url else [])
        )
        image_url = self.image_url if "image_url" in provided_fields else None
        image_url, image_urls = _synchronize_image_fields(image_url, image_urls)
        self.image_url = image_url
        self.image_urls = image_urls
        return self

    @field_validator("starts_at")
    @classmethod
    def normalize_starts_at(cls, value: datetime | None) -> datetime | None:
        if value is None:
            return None
        return _normalize_starts_at(value)


class EventOut(BaseModel):
    id: int
    code: str
    name: str
    venue: str
    category: str
    starts_at: datetime
    ticket_price: Decimal
    seats_available: int
    image_url: str | None = None
    image_urls: list[str] = Field(default_factory=list, max_length=5)
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

    @field_serializer("ticket_price")
    def serialize_ticket_price(self, value: Decimal) -> float:
        return float(value)

    @field_serializer("starts_at")
    def serialize_starts_at(self, value: datetime) -> str:
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        return value.isoformat().replace("+00:00", "Z")
