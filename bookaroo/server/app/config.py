from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_prefix="BOOKAROO_", extra="ignore")

    database_url: str = "postgresql+asyncpg://bookaroo:bookaroo@localhost:5432/bookaroo_dev"

    # Practice mode trusts an "X-Student-Id" header to say which pretend student
    # is using the app. It is OFF unless turned on, so a real deployment can never
    # accidentally let anyone claim to be anyone. Real sign-in replaces this later.
    practice_mode: bool = False

    # Thinkingify's Google sign-in, so parents have one account for both. This id
    # is public (it's in the web page), not a secret.
    google_client_id: str = "631847061926-a9g9rplpf07k17rfeu4n24b0d5dajduc.apps.googleusercontent.com"
    # Who can approve children and add schools, separated by commas.
    admin_emails: str = ""
    # Only send the sign-in cookie over https. Turn off for http://localhost only.
    secure_cookies: bool = True

    cors_origins: str = "http://localhost:4200"

    # Folder holding the built app. When set (as in the Docker image), the server
    # hands out the app's pages too, so the app and /api share one address.
    static_dir: str = ""

    # Tests turn pooling off so each test can use its own event loop.
    db_pool: bool = True

    @property
    def admin_email_set(self) -> set[str]:
        return {e.strip().lower() for e in self.admin_emails.split(",") if e.strip()}

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
