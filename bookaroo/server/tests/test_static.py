"""The deployed server hands out the app's pages but never shadows /api."""

import importlib

import pytest
from httpx import ASGITransport, AsyncClient


@pytest.fixture
def static_app(tmp_path, monkeypatch):
    (tmp_path / "index.html").write_text("<html>bookaroo</html>")
    (tmp_path / "main-abc.js").write_text("console.log(1)")
    (tmp_path.parent / "secret.txt").write_text("nope")
    monkeypatch.setenv("BOOKAROO_STATIC_DIR", str(tmp_path))
    import app.config, app.main
    importlib.reload(app.config)
    importlib.reload(app.main)
    yield app.main.app
    monkeypatch.delenv("BOOKAROO_STATIC_DIR")
    importlib.reload(app.config)
    importlib.reload(app.main)


async def get(application, path):
    async with AsyncClient(transport=ASGITransport(app=application), base_url="http://t") as c:
        return await c.get(path)


async def test_pages_and_files(static_app):
    assert (await get(static_app, "/")).text == "<html>bookaroo</html>"
    assert (await get(static_app, "/exchanges")).text == "<html>bookaroo</html>"
    js = await get(static_app, "/main-abc.js")
    assert js.text == "console.log(1)" and "immutable" in js.headers["cache-control"]


async def test_api_not_shadowed_and_no_escape(static_app):
    assert (await get(static_app, "/api/nothing-here")).status_code == 404
    assert (await get(static_app, "/health")).json()["ok"] is True
    r = await get(static_app, "/..%2Fsecret.txt")
    assert "nope" not in r.text
