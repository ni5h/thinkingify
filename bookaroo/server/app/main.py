"""🐘 Bookaroo's server: the helper that answers the app's questions using the database."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import books, exchanges, me, practice
from app.config import settings

app = FastAPI(title="Bookaroo")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(books.router)
app.include_router(practice.router)
app.include_router(me.router)
app.include_router(exchanges.router)


@app.get("/health")
async def health():
    return {"ok": True, "practiceMode": settings.practice_mode}
