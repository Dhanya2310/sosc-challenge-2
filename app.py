"""Flask backend for GitError Guide.

This file only handles HTTP requests and responses. Matching logic lives in
matcher.py and the explanations live in data/git_errors.json. User text is
only checked against regular expressions; it is never executed.
"""

import os
from pathlib import Path

from flask import Flask, jsonify, render_template, request

import matcher

app = Flask(__name__)

# Reject unusually large request bodies (16 KB) before they reach our code.
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024

# Fields that are safe and useful to send back to the browser.
PUBLIC_FIELDS = ("id", "title", "category", "explanation", "steps", "commands")

# Friendly reply used when no rule in git_errors.json matches the input.
UNKNOWN_ERROR = {
    "matched": False,
    "title": "Unknown Git error",
    "explanation": (
        "We could not match this message to an error in our guide. "
        "It may be worded differently, or it may not be covered yet."
    ),
    "steps": [
        "Copy the full error message, including any lines above and below the word 'fatal' or 'error'.",
        "Run git status and read what Git says about your branch and files.",
        "Try the general checks below to gather more details.",
        "Search your Git host's help pages for the exact message, and include the full output when asking for help.",
    ],
    "commands": [
        {
            "command": "git status",
            "description": "Show the current branch, staged files and untracked files.",
        },
        {
            "command": "git log --oneline -5",
            "description": "Show the last five commits.",
        },
        {
            "command": "git remote -v",
            "description": "Show the remote repositories connected to this project.",
        },
    ],
}


@app.after_request
def add_security_headers(response):
    """Add simple headers that make the app safer in the browser."""
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    # Only allow scripts, styles and other assets from this same site.
    response.headers["Content-Security-Policy"] = "default-src 'self'"
    return response


@app.get("/")
def index():
    """Serve the frontend page once templates/index.html exists.

    The frontend is built in a later step. Until then, a small status message
    is returned so the backend can still be checked in a browser.
    """
    template_path = Path(app.root_path) / "templates" / "index.html"
    if template_path.is_file():
        return render_template("index.html")

    return "GitError Guide backend is running. The frontend has not been added yet.", 200


@app.post("/api/identify")
def identify():
    """Identify a Git error from the JSON body {"error": "..."}."""
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Send a JSON object with an 'error' text field."}), 400

    # clean_input trims the text and checks that it is non-empty and short enough.
    try:
        error_text = matcher.clean_input(payload.get("error"))
    except ValueError as problem:
        return jsonify({"error": str(problem)}), 400

    # Only compare text against local rules. Nothing from the user is executed.
    entry = matcher.find_error(error_text)
    if entry is None:
        return jsonify(UNKNOWN_ERROR), 200

    # Copy only the public fields so the raw patterns stay on the server.
    result = {"matched": True}
    result.update({field: entry[field] for field in PUBLIC_FIELDS})
    return jsonify(result), 200


@app.errorhandler(413)
def request_too_large(_error):
    """Return JSON when the request body is larger than MAX_CONTENT_LENGTH."""
    return jsonify({"error": "Request body is too large."}), 413


def get_server_config():
    """Return (host, port) for running the app directly.

    Local development keeps the safer 127.0.0.1 default. Hosting platforms
    set PORT, which also switches the host to 0.0.0.0 so traffic can reach
    the app. HOST can override the address explicitly.
    """
    raw_port = os.environ.get("PORT", "5000")
    try:
        port = int(raw_port)
    except (TypeError, ValueError):
        port = 5000
    if not 1 <= port <= 65535:
        port = 5000

    default_host = "0.0.0.0" if "PORT" in os.environ else "127.0.0.1"
    host = os.environ.get("HOST") or default_host
    return host, port


if __name__ == "__main__":
    # debug is off by default for safety; use "flask --app app run --debug" while developing.
    server_host, server_port = get_server_config()
    app.run(host=server_host, port=server_port, debug=False)
