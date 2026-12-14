from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_prefix="BOOKAROO_", extra="ignore")

    database_url: str = "postgresql+asyncpg://bookaroo:bookaroo@localhost:5432/bookaroo_dev"

    # Practice mode trusts an "X-Student-Id" header to say which pretend student
    # is using the app. It is OFF unless turned on, so a real deployment can never
    # accidentally let anyone claim to be anyone. Real sign-in replaces this later.
    practice_mode: bool = False

    cors_origins: str = "http://localhost:4200"

    # Tests turn pooling off so each test can use its own event loop.
    db_pool: bool = True

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
