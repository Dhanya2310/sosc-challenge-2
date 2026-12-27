"""Gunicorn settings for hosting GitError Guide.

Gunicorn loads this file automatically when started from the project root.
The hosting platform supplies PORT; locally it falls back to 8000.
"""

import os


def _positive_int(name, default):
    try:
        value = int(os.environ.get(name, default))
    except (TypeError, ValueError):
        return default
    return value if value > 0 else default


bind = f"0.0.0.0:{_positive_int('PORT', 8000)}"
workers = _positive_int("WEB_CONCURRENCY", 2)
timeout = 30
accesslog = "-"
errorlog = "-"
