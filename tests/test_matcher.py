"""Tests for the GitError Guide backend (matcher and Flask API)."""

import os
import subprocess
import sys
from pathlib import Path

import pytest

# Make the project root importable no matter where pytest is started from.
PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

import matcher
import app as app_module
from app import app


# Realistic sample messages, one for each supported error in git_errors.json.
KNOWN_ERROR_SAMPLES = [
    (
        "not-a-git-repository",
        "fatal: not a git repository (or any of the parent directories): .git",
    ),
    (
        "remote-origin-already-exists",
        "error: remote origin already exists.",
    ),
    (
        "non-fast-forward-push-rejected",
        "To https://github.com/example/project.git\n"
        " ! [rejected]        main -> main (non-fast-forward)\n"
        "error: failed to push some refs to 'https://github.com/example/project.git'\n"
        "hint: Updates were rejected because the tip of your current branch is behind",
    ),
    (
        "merge-conflict",
        "Auto-merging app.py\n"
        "CONFLICT (content): Merge conflict in app.py\n"
        "Automatic merge failed; fix conflicts and then commit the result.",
    ),
    (
        "local-changes-would-be-overwritten",
        "error: Your local changes to the following files would be overwritten by merge:\n"
        "        app.py\n"
        "Please commit your changes or stash them before you merge.",
    ),
    (
        "unrelated-histories",
        "fatal: refusing to merge unrelated histories",
    ),
    (
        "permission-denied-publickey",
        "git@github.com: Permission denied (publickey).\n"
        "fatal: Could not read from remote repository.",
    ),
    (
        "authentication-failed",
        "remote: Support for password authentication was removed on August 13, 2021.\n"
        "fatal: Authentication failed for 'https://github.com/example/project.git/'",
    ),
    (
        "pathspec-did-not-match",
        "error: pathspec 'index.html' did not match any file(s) known to git",
    ),
    (
        "src-refspec-does-not-match",
        "error: src refspec main does not match any\n"
        "error: failed to push some refs to 'https://github.com/example/project.git'",
    ),
    (
        "author-identity-unknown",
        "Author identity unknown\n\n"
        "*** Please tell me who you are.\n\n"
        "Run\n\n"
        '  git config --global user.email "you@example.com"',
    ),
    (
        "destination-path-already-exists",
        "fatal: destination path 'project' already exists and is not an empty directory.",
    ),
    (
        "no-upstream-branch",
        "fatal: The current branch feature-login has no upstream branch.\n"
        "To push the current branch and set the remote as upstream, use\n\n"
        "    git push --set-upstream origin feature-login",
    ),
    (
        "detached-head",
        "Note: switching to 'a1b2c3d'.\n\n"
        "You are in 'detached HEAD' state.",
    ),
    (
        "lock-file-exists",
        "fatal: Unable to create 'C:/Users/me/project/.git/index.lock': File exists.\n\n"
        "Another git process seems to be running in this repository",
    ),
    (
        "network-error",
        "fatal: unable to access 'https://github.com/example/project.git/': "
        "Could not resolve host: github.com",
    ),
    (
        "repository-not-found",
        "remote: Repository not found.\n"
        "fatal: repository 'https://github.com/example/project.git/' not found",
    ),
    (
        "no-commits-yet",
        "fatal: your current branch 'main' does not have any commits yet",
    ),
    (
        "branch-already-exists",
        "fatal: A branch named 'feature-login' already exists.",
    ),
    (
        "outside-repository",
        "fatal: '../secret.txt' is outside repository at 'C:/Users/me/project'",
    ),
    (
        "not-possible-to-fast-forward",
        "fatal: Not possible to fast-forward, aborting.",
    ),
    (
        "ssl-certificate-error",
        "fatal: unable to access 'https://github.com/example/project.git/': "
        "SSL certificate problem: unable to get local issuer certificate",
    ),
    (
        "protected-branch-push-rejected",
        "To https://github.com/example/project.git\n"
        " ! [remote rejected] main -> main (protected branch hook declined)\n"
        "error: failed to push some refs to 'https://github.com/example/project.git'",
    ),
    (
        "filesystem-permission-denied",
        "error: insufficient permission for adding an object to repository "
        "database .git/objects",
    ),
    (
        "invalid-git-config",
        "fatal: bad config line 4 in file C:/Users/me/.gitconfig",
    ),
]

# Extra real-world variations that should map to the same entries.
EXTRA_ERROR_VARIANTS = [
    (
        "authentication-failed",
        "fatal: could not read Username for 'https://github.com': "
        "terminal prompts disabled",
    ),
    (
        "lock-file-exists",
        "error: cannot lock ref 'refs/remotes/origin/main': Unable to create "
        "'.git/refs/remotes/origin/main.lock': File exists.",
    ),
    (
        "lock-file-exists",
        "fatal: Unable to create '.git/HEAD.lock': File exists.",
    ),
    (
        "merge-conflict",
        "error: Committing is not possible because you have unmerged files.",
    ),
    (
        "merge-conflict",
        "fatal: Exiting because of an unresolved conflict.",
    ),
    (
        "merge-conflict",
        "error: You have not concluded your merge (MERGE_HEAD exists).",
    ),
    (
        "no-commits-yet",
        "fatal: ambiguous argument 'HEAD': unknown revision or path not in "
        "the working tree.",
    ),
    (
        "not-possible-to-fast-forward",
        "fatal: Need to specify how to reconcile divergent branches.",
    ),
    (
        "network-error",
        "fatal: The remote end hung up unexpectedly",
    ),
    (
        "network-error",
        "error: RPC failed; curl 92 HTTP/2 stream 0 was not closed cleanly",
    ),
    (
        "permission-denied-publickey",
        "git@github.com: Permission denied (publickey,password).",
    ),
    (
        "filesystem-permission-denied",
        "fatal: Unable to create '.git/index': Permission denied",
    ),
    (
        "invalid-git-config",
        "fatal: bad boolean config value 'maybe' for 'core.ignorecase'",
    ),
]


def test_data_file_has_at_least_twelve_entries():
    assert len(matcher.ERROR_ENTRIES) >= 12


def test_every_entry_has_unique_id_and_complete_content():
    ids = [entry["id"] for entry, _patterns in matcher.ERROR_ENTRIES]
    assert len(ids) == len(set(ids))

    for entry, patterns in matcher.ERROR_ENTRIES:
        assert entry["title"].strip()
        assert entry["explanation"].strip()
        assert entry["steps"]
        assert all(step.strip() for step in entry["steps"])
        assert entry["commands"]
        for command in entry["commands"]:
            assert command["command"].strip()
            assert command["description"].strip()
        assert patterns, f"{entry['id']} has no patterns"


@pytest.mark.parametrize("expected_id, error_text", KNOWN_ERROR_SAMPLES)
def test_known_errors_are_identified(expected_id, error_text):
    result = matcher.find_error(error_text)
    assert result is not None
    assert result["id"] == expected_id


@pytest.mark.parametrize("expected_id, error_text", EXTRA_ERROR_VARIANTS)
def test_error_variations_are_identified(expected_id, error_text):
    result = matcher.find_error(error_text)
    assert result is not None
    assert result["id"] == expected_id


def test_there_is_a_sample_for_every_entry():
    sample_ids = {expected_id for expected_id, _text in KNOWN_ERROR_SAMPLES}
    entry_ids = {entry["id"] for entry, _patterns in matcher.ERROR_ENTRIES}
    assert sample_ids == entry_ids


def test_frontend_has_causes_for_every_entry():
    app_js = (PROJECT_ROOT / "static" / "js" / "app.js").read_text(encoding="utf-8")
    for entry, _patterns in matcher.ERROR_ENTRIES:
        assert '"' + entry["id"] + '": [' in app_js, (
            f"CAUSES is missing an entry for {entry['id']}"
        )


def test_matching_is_case_insensitive():
    result = matcher.find_error(
        "FATAL: NOT A GIT REPOSITORY (OR ANY OF THE PARENT DIRECTORIES): .GIT"
    )
    assert result is not None
    assert result["id"] == "not-a-git-repository"


def test_matching_handles_extra_whitespace():
    result = matcher.find_error("fatal:   refusing   to\n\nmerge   unrelated   histories")
    assert result is not None
    assert result["id"] == "unrelated-histories"


def test_unknown_error_returns_none():
    assert matcher.find_error("fatal: something completely unexpected happened") is None


@pytest.mark.parametrize("bad_input", ["", "   ", "\n\t  "])
def test_clean_input_rejects_empty_text(bad_input):
    with pytest.raises(ValueError):
        matcher.clean_input(bad_input)


def test_clean_input_rejects_non_text():
    with pytest.raises(ValueError):
        matcher.clean_input(None)
    with pytest.raises(ValueError):
        matcher.clean_input(123)


def test_clean_input_trims_and_enforces_character_limit():
    assert matcher.clean_input("  fatal: error  ") == "fatal: error"
    assert len(matcher.clean_input("a" * 2000)) == 2000
    with pytest.raises(ValueError):
        matcher.clean_input("a" * 2001)


@pytest.fixture()
def client():
    app.config.update(TESTING=True)
    with app.test_client() as test_client:
        yield test_client


def test_index_page_loads(client):
    response = client.get("/")
    assert response.status_code == 200


def test_security_headers_are_present(client):
    response = client.get("/")
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["X-Frame-Options"] == "DENY"
    assert response.headers["Content-Security-Policy"] == "default-src 'self'"


def test_identify_endpoint_returns_explanation_and_steps(client):
    response = client.post(
        "/api/identify",
        json={"error": "fatal: not a git repository (or any of the parent directories): .git"},
    )
    assert response.status_code == 200

    data = response.get_json()
    assert data["matched"] is True
    assert data["id"] == "not-a-git-repository"
    assert data["explanation"]
    assert data["steps"]
    assert data["commands"]
    assert data["commands"][0]["command"]
    # Internal matching patterns must not be sent to the browser.
    assert "patterns" not in data


def test_identify_endpoint_returns_helpful_fallback_for_unknown_error(client):
    response = client.post(
        "/api/identify",
        json={"error": "fatal: totally unknown failure"},
    )
    assert response.status_code == 200

    data = response.get_json()
    assert data["matched"] is False
    assert data["explanation"]
    assert data["steps"]
    assert data["commands"]


@pytest.mark.parametrize(
    "body",
    [{}, {"error": ""}, {"error": "   "}, {"error": 123}, {"error": "a" * 2001}],
)
def test_identify_endpoint_rejects_invalid_input(client, body):
    response = client.post("/api/identify", json=body)
    assert response.status_code == 400
    assert "error" in response.get_json()


def test_identify_endpoint_accepts_exactly_2000_characters(client):
    # 2000 characters of unrelated text still gets a valid "unknown error" reply.
    response = client.post("/api/identify", json={"error": "q" * 2000})
    assert response.status_code == 200
    assert response.get_json()["matched"] is False


def test_identify_endpoint_rejects_non_json_body(client):
    response = client.post("/api/identify", data="not json", content_type="text/plain")
    assert response.status_code == 400
    assert "error" in response.get_json()


def test_identify_endpoint_rejects_json_array(client):
    response = client.post("/api/identify", json=["fatal: not a git repository"])
    assert response.status_code == 400
    assert "error" in response.get_json()


def test_identify_endpoint_rejects_oversized_body(client):
    response = client.post(
        "/api/identify",
        data="{" + '"error":"' + "a" * 20000 + '"}',
        content_type="application/json",
    )
    assert response.status_code == 413
    assert "error" in response.get_json()


def test_static_assets_load(client):
    for path in ("/static/css/style.css", "/static/js/app.js", "/static/favicon.svg"):
        response = client.get(path)
        assert response.status_code == 200, path


def test_security_headers_are_present_on_api_responses(client):
    response = client.post("/api/identify", json={"error": "fatal: unknown failure"})
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["X-Frame-Options"] == "DENY"
    assert response.headers["Referrer-Policy"] == "no-referrer"
    assert response.headers["Content-Security-Policy"] == "default-src 'self'"


def test_user_input_is_treated_as_text_not_commands(client, monkeypatch):
    def fail_if_called(*_args, **_kwargs):
        raise AssertionError("User input must never be executed.")

    # If any of these were called the test would fail.
    monkeypatch.setattr(subprocess, "run", fail_if_called)
    monkeypatch.setattr(subprocess, "Popen", fail_if_called)
    monkeypatch.setattr(os, "system", fail_if_called)
    monkeypatch.setattr(os, "popen", fail_if_called)

    response = client.post(
        "/api/identify",
        json={"error": "fatal: not a git repository && echo hacked"},
    )
    assert response.status_code == 200
    # The extra text is simply ignored while matching.
    assert response.get_json()["id"] == "not-a-git-repository"


def test_server_config_defaults_to_localhost(monkeypatch):
    monkeypatch.delenv("PORT", raising=False)
    monkeypatch.delenv("HOST", raising=False)
    assert app_module.get_server_config() == ("127.0.0.1", 5000)


def test_server_config_uses_platform_port(monkeypatch):
    monkeypatch.setenv("PORT", "8080")
    monkeypatch.delenv("HOST", raising=False)
    assert app_module.get_server_config() == ("0.0.0.0", 8080)


def test_server_config_allows_host_override_and_invalid_port(monkeypatch):
    monkeypatch.setenv("PORT", "not-a-port")
    monkeypatch.setenv("HOST", "127.0.0.1")
    assert app_module.get_server_config() == ("127.0.0.1", 5000)

    monkeypatch.setenv("PORT", "70000")
    monkeypatch.delenv("HOST", raising=False)
    assert app_module.get_server_config() == ("0.0.0.0", 5000)


def test_deployment_files_configure_production_server(monkeypatch):
    import runpy

    procfile = (PROJECT_ROOT / "Procfile").read_text(encoding="utf-8").strip()
    assert procfile == "web: gunicorn --config gunicorn.conf.py app:app"

    monkeypatch.setenv("PORT", "9000")
    monkeypatch.setenv("WEB_CONCURRENCY", "3")
    config = runpy.run_path(str(PROJECT_ROOT / "gunicorn.conf.py"))
    assert config["bind"] == "0.0.0.0:9000"
    assert config["workers"] == 3
    assert config["accesslog"] == "-"
    assert config["errorlog"] == "-"
