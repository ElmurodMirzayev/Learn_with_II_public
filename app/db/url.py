from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

# libpq options that asyncpg does not accept as connect() arguments.
UNSUPPORTED_PARAMS = {"sslmode", "channel_binding"}


def normalize_database_url(url: str) -> str:
    """Turn a plain Postgres URL (e.g. copied from Neon) into one asyncpg accepts.

    postgresql://u:p@host/db?sslmode=require&channel_binding=require
    -> postgresql+asyncpg://u:p@host/db?ssl=require
    """
    url = url.strip()
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            url = "postgresql+asyncpg://" + url[len(prefix):]
            break

    parts = urlsplit(url)
    params = parse_qsl(parts.query, keep_blank_values=True)
    sslmode = next((value for key, value in params if key == "sslmode"), None)
    kept = [(key, value) for key, value in params if key not in UNSUPPORTED_PARAMS]
    if sslmode and not any(key == "ssl" for key, _ in kept):
        kept.append(("ssl", sslmode))

    return urlunsplit(parts._replace(query=urlencode(kept)))
