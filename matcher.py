"""Rule-based matching for common Git error messages.

This module never runs commands and never calls an AI service. It only
compares the user's text with regular expressions stored in
data/git_errors.json and returns the best matching explanation.
"""

import json
import re
from pathlib import Path

# Longest error message the API accepts. Keeps requests small and cheap to match.
MAX_INPUT_LENGTH = 2000

# Location of the JSON knowledge base, relative to this file.
DATA_FILE = Path(__file__).resolve().parent / "data" / "git_errors.json"

# Every entry in git_errors.json must contain these keys.
REQUIRED_FIELDS = (
    "id",
    "title",
    "category",
    "patterns",
    "explanation",
    "steps",
    "commands",
)


def clean_input(user_input):
    """Validate and trim the text sent by the user.

    Raises ValueError with a friendly message when the input is not text,
    is empty, or is longer than MAX_INPUT_LENGTH characters.
    """
    if not isinstance(user_input, str):
        raise ValueError("Please provide the Git error message as text.")

    if len(user_input) > MAX_INPUT_LENGTH:
        raise ValueError(
            f"Input is too long. Please keep it under {MAX_INPUT_LENGTH} characters."
        )

    text = user_input.strip()
    if not text:
        raise ValueError("Please paste a Git error message first.")

    return text


def load_entries(path=DATA_FILE):
    """Read git_errors.json and pre-compile its regular expressions.

    Returns a list of (entry, compiled_patterns) pairs. Patterns are
    compiled once at startup so each API request only has to search them.
    """
    with open(path, "r", encoding="utf-8") as file:
        raw_entries = json.load(file)

    if not isinstance(raw_entries, list):
        raise ValueError("git_errors.json must contain a list of error entries.")

    compiled_entries = []
    for position, entry in enumerate(raw_entries):
        # Fail early with a clear message if the JSON data is incomplete.
        missing_fields = [field for field in REQUIRED_FIELDS if field not in entry]
        if missing_fields:
            raise ValueError(
                f"Entry {position} is missing fields: {', '.join(missing_fields)}"
            )

        # re.IGNORECASE makes matching work no matter how the text is capitalised.
        patterns = [
            re.compile(pattern, re.IGNORECASE) for pattern in entry["patterns"]
        ]
        compiled_entries.append((entry, patterns))

    return compiled_entries


# Load the knowledge base once when the module is imported.
ERROR_ENTRIES = load_entries()


def find_error(user_input, entries=None):
    """Return the best matching error entry for user_input, or None.

    Every pattern that matches adds one point to an entry's score. The entry
    with the highest score wins, so a full terminal message (which matches
    several patterns) is preferred over a vague short phrase.
    """
    # Collapse line breaks and repeated spaces so patterns can use simple spaces.
    text = re.sub(r"\s+", " ", user_input).strip()
    if not text:
        return None

    entries_to_search = ERROR_ENTRIES if entries is None else entries

    best_entry = None
    best_score = 0
    for entry, patterns in entries_to_search:
        score = sum(1 for pattern in patterns if pattern.search(text))
        if score > best_score:
            best_entry = entry
            best_score = score

    return best_entry
