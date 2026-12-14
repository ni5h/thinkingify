"""📜 THE RULES OF SWAPPING (server copy).

These match bookaroo/src/app/core/domain/exchange-rules.ts. The app uses its copy
to decide which buttons to show; the server uses this copy to decide what is
actually allowed. The server always has the final say.
"""

from typing import Literal

Action = Literal["accept", "decline", "withdraw", "confirm", "ask-cancel", "agree-cancel", "keep-going", "report"]

IN_PROGRESS = ("handover_pending", "awaiting_confirmation")


def allowed_actions(exchange, confirmed_by: set[str], student_id: str) -> list[str]:
    """What can this student do with this swap right now?"""
    is_owner = exchange.owner_id == student_id
    is_requester = exchange.requester_id == student_id
    if not (is_owner or is_requester):
        return []

    if exchange.status == "pending":
        return ["accept", "decline"] if is_owner else ["withdraw"]

    if exchange.status in IN_PROGRESS:
        if exchange.cancel_requested_by == student_id:
            return ["keep-going", "report"]
        if exchange.cancel_requested_by:
            return ["agree-cancel", "keep-going", "report"]
        actions = []
        if student_id not in confirmed_by:
            actions.append("confirm")
        # Once someone has their book, cancelling isn't safe. A teacher should help instead.
        if not confirmed_by:
            actions.append("ask-cancel")
        actions.append("report")
        return actions

    return []  # finished swaps can't be changed


def request_problem(requested, offered, requester_id: str, already_asked: bool) -> str | None:
    """Can this student ask for this swap? Returns a problem, or None if it's fine."""
    if requested is None or requested.status != "available":
        return "That book is not up for a swap right now."
    if requested.owner_id == requester_id:
        return "You can't swap with yourself!"
    if offered is None or offered.owner_id != requester_id:
        return "You can only offer a book you own."
    if offered.status != "available":
        return "That book of yours is not up for a swap right now."
    if already_asked:
        return "You have already asked for this book."
    return None
