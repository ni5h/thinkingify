"""The shapes the server sends back. Names use camelCase so they match the
Angular app's models (bookId, className, ...)."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class Out(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


class PublicStudentOut(Out):
    """What other students can see about a student. No school, no account status."""

    id: str
    name: str
    class_name: str
    section: str
    avatar: str
    avatar_colour: str | None = None
    avatar_extra: str | None = None


class PracticeStudentOut(PublicStudentOut):
    """For the practice sign-in picker only."""

    school: str
    status: str


class BookOut(Out):
    id: str
    title: str
    author: str
    description: str
    category: str


class ListingOut(Out):
    id: str
    book_id: str
    owner_id: str
    status: str
    received_in_exchange: str | None = Field(default=None, serialization_alias="receivedInExchange")


class OfferOut(Out):
    listing: ListingOut
    book: BookOut
    owner: PublicStudentOut


class StudentOut(PracticeStudentOut):
    """What a signed-in student can see about themselves."""


class ExchangeOut(Out):
    id: str
    requester_id: str
    owner_id: str
    requested_listing_id: str
    offered_listing_id: str
    status: str
    created_at: datetime
    completed_at: datetime | None = None
    confirmed_by: list[str] = []
    cancel_requested_by: str | None = None
    closed_note: str | None = None


class ExchangeViewOut(Out):
    exchange: ExchangeOut
    requested_book: BookOut
    offered_book: BookOut
    requester: PublicStudentOut
    owner: PublicStudentOut


class NotificationOut(Out):
    id: str
    recipient_id: str
    text: str
    created_at: datetime


class LeaderboardRowOut(Out):
    student: PublicStudentOut
    swaps: int


class WishViewOut(Out):
    book: BookOut
    offers: list[OfferOut]
    i_own_it: bool


# What the app sends in. camelCase names, like the app's models.

class AddBookIn(Out):
    book_id: str = Field(max_length=40)


class SetListedIn(Out):
    listed: bool


class RequestIn(Out):
    requested_listing_id: str = Field(max_length=40)
    offered_listing_id: str = Field(max_length=40)


class ActionIn(Out):
    action: Literal["accept", "decline", "withdraw", "confirm", "ask-cancel", "agree-cancel", "keep-going", "report"]


class AvatarIn(Out):
    avatar: str = Field(max_length=16)
    avatar_colour: str = Field(max_length=16)
    avatar_extra: str = Field(default="", max_length=16)
