from datetime import datetime, timezone
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_serializer


class BookingEventOut(BaseModel):
    name: str
    starts_at: datetime

    model_config = ConfigDict(from_attributes=True)

    @field_serializer("starts_at")
    def serialize_starts_at(self, value: datetime) -> str:
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        return value.isoformat().replace("+00:00", "Z")


class BookingCreate(BaseModel):
    tickets: int = Field(ge=1)


class AddSeats(BaseModel):
    seats: int


class BookingOut(BaseModel):
    id: int
    user_id: int
    event_id: int
    tickets: int
    total_price: Decimal
    booked_at: datetime
    status: str
    event: BookingEventOut

    model_config = ConfigDict(from_attributes=True)

    @field_serializer("total_price")
    def serialize_total_price(self, value: Decimal) -> float:
        return float(value)

    @field_serializer("booked_at")
    def serialize_booked_at(self, value: datetime) -> str:
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        return value.isoformat().replace("+00:00", "Z")
