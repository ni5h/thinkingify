"""🐘 Bookaroo's server: the helper that answers the app's questions using the database."""

from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware

from app.api import admin, books, exchanges, me, practice, session
from app.config import settings

app = FastAPI(title="Bookaroo")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(session.router)
app.include_router(admin.router)
app.include_router(books.router)
app.include_router(practice.router)
app.include_router(me.router)
app.include_router(exchanges.router)


@app.get("/health")
async def health():
    return {"ok": True, "practiceMode": settings.practice_mode}


if settings.static_dir:
    STATIC = Path(settings.static_dir).resolve()
    INDEX = STATIC / "index.html"

    @app.get("/{path:path}", include_in_schema=False)
    async def app_page(path: str):
        """Hand out the app: a real file if there is one, else index.html so the app's own pages load."""
        if path == "api" or path.startswith("api/"):
            raise HTTPException(status_code=404)
        file = (STATIC / path).resolve()
        if path and file.is_file() and file.is_relative_to(STATIC):
            # Built files have a fingerprint in their name, so they can be kept a long time.
            cache = "public, max-age=31536000, immutable" if file.suffix in {".js", ".css", ".woff2"} else "no-cache"
            return FileResponse(file, headers={"Cache-Control": cache})
        return FileResponse(INDEX, headers={"Cache-Control": "no-cache"})
