from datetime import datetime, timezone
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_serializer, field_validator


def _normalize_starts_at(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


class EventCreate(BaseModel):
    code: str = Field(min_length=1, max_length=64)
    name: str = Field(min_length=1, max_length=200)
    venue: str = Field(min_length=1, max_length=200)
    category: str = Field(min_length=1, max_length=100)
    starts_at: datetime
    ticket_price: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    seats_available: int = Field(ge=0)
    image_url: str | None = None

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
