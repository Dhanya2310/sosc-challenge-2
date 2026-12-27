(function () {
  "use strict";

  var API_ENDPOINT = "/api/identify";
  var MAX_LENGTH = 2000;
  var THEME_KEY = "geg-theme";
  var SVG_NS = "http://www.w3.org/2000/svg";

  var EXAMPLES = [
    {
      label: "Not a Git repo",
      text: "fatal: not a git repository (or any of the parent directories): .git"
    },
    {
      label: "Remote origin exists",
      text: "error: remote origin already exists."
    },
    {
      label: "Merge conflict",
      text:
        "Auto-merging app.py\n" +
        "CONFLICT (content): Merge conflict in app.py\n" +
        "Automatic merge failed; fix conflicts and then commit the result."
    },
    {
      label: "Push rejected",
      text:
        "To https://github.com/example/project.git\n" +
        " ! [rejected]        main -> main (non-fast-forward)\n" +
        "error: failed to push some refs to 'https://github.com/example/project.git'\n" +
        "hint: Updates were rejected because the tip of your current branch is behind"
    },
    {
      label: "No upstream branch",
      text:
        "fatal: The current branch feature-login has no upstream branch.\n" +
        "To push the current branch and set the remote as upstream, use\n\n" +
        "    git push --set-upstream origin feature-login"
    },
    {
      label: "Permission denied",
      text:
        "git@github.com: Permission denied (publickey).\n" +
        "fatal: Could not read from remote repository."
    },
    {
      label: "SSL cert error",
      text:
        "fatal: unable to access 'https://github.com/example/project.git/': " +
        "SSL certificate problem: unable to get local issuer certificate"
    },
    {
      label: "Branch exists",
      text: "fatal: A branch named 'feature-login' already exists."
    },
    {
      label: "No commits yet",
      text: "fatal: your current branch 'main' does not have any commits yet"
    },
    {
      label: "Protected branch",
      text:
        "To https://github.com/example/project.git\n" +
        " ! [remote rejected] main -> main (protected branch hook declined)\n" +
        "error: failed to push some refs to 'https://github.com/example/project.git'"
    }
  ];

  var CAUSES = {
    "not-a-git-repository": [
      "Your terminal is in a folder that is not inside a Git project.",
      "The project has not been initialised with git init yet.",
      "The .git folder was deleted, renamed or the project was moved without it."
    ],
    "remote-origin-already-exists": [
      "The repository already has a remote named origin, often from cloning.",
      "You ran git remote add origin a second time by mistake.",
      "A setup script or IDE added the remote for you already."
    ],
    "non-fast-forward-push-rejected": [
      "The remote branch has commits that your local branch does not have yet.",
      "Someone else pushed to the same branch after you last pulled.",
      "You amended, rebased or reset commits that were already pushed."
    ],
    "merge-conflict": [
      "Two branches changed the same lines of the same file.",
      "One branch edited a file that the other branch deleted or renamed.",
      "Uncommitted local changes overlap with incoming changes from a pull or merge."
    ],
    "local-changes-would-be-overwritten": [
      "You have uncommitted edits in files that the incoming changes also touch.",
      "Untracked files would be replaced by files from the branch you are pulling.",
      "Your working tree is dirty when Git needs it clean to switch or merge."
    ],
    "unrelated-histories": [
      "This repository was initialised locally and the remote has its own separate history.",
      "Two projects were merged that never shared a common commit.",
      "A fresh git init was combined with an existing repository on the remote."
    ],
    "permission-denied-publickey": [
      "No SSH key is registered on your Git host account.",
      "The SSH agent is not offering the right key, or the key has a passphrase you did not enter.",
      "The remote uses SSH for a different account than the one you expect."
    ],
    "authentication-failed": [
      "Password authentication is no longer accepted by most Git hosts.",
      "Your personal access token is expired, revoked or copied incorrectly.",
      "A credential helper is still sending an old username or password."
    ],
    "pathspec-did-not-match": [
      "The file name or path has a typo, or the file is in a different folder.",
      "The file exists but has not been added to Git yet.",
      "The file only exists on another branch, or the letter case does not match."
    ],
    "src-refspec-does-not-match": [
      "The local branch has no commits yet, so there is nothing to push.",
      "The branch name in the push command is misspelled or uses a different name.",
      "You reset or rewrote history and the commit Git is asked to push no longer exists."
    ],
    "author-identity-unknown": [
      "Git does not know which name and email to attach to your commits.",
      "Git was just installed on this computer and has never been configured.",
      "The settings were only set for one repository, not globally for your machine."
    ],
    "destination-path-already-exists": [
      "A folder with the same name already exists in the current directory.",
      "That folder already contains files, so Git will not clone over it.",
      "You ran the same git clone command twice or an earlier clone was interrupted."
    ],
    "no-upstream-branch": [
      "This local branch has never been pushed to a remote before.",
      "You created the branch locally with git checkout -b or git switch -c.",
      "The branch was renamed and has no tracking link to the remote yet."
    ],
    "detached-head": [
      "You checked out a specific commit, tag or remote branch directly.",
      "An interactive rebase or git bisect is in progress.",
      "A command moved HEAD without switching to a named branch."
    ],
    "lock-file-exists": [
      "Another Git command or your editor's Git integration is still running.",
      "A previous Git command crashed and left a stale .lock file behind.",
      "A cloud sync tool or permission problem is holding the lock file open."
    ],
    "network-error": [
      "There is no internet connection, or a firewall or VPN is blocking Git.",
      "The remote URL is wrong or points to a server that cannot be reached.",
      "A proxy, DNS or SSL configuration issue is stopping the connection."
    ],
    "repository-not-found": [
      "The repository URL contains a typo in the owner or project name.",
      "The repository was deleted, renamed or is private and your account lacks access.",
      "You are authenticated as a different account than the one with permission."
    ],
    "no-commits-yet": [
      "The repository was just created with git init and has no commits yet.",
      "You created a new branch and have not committed to it yet.",
      "A command that needs a commit (such as push or log) was run before the first commit."
    ],
    "branch-already-exists": [
      "You ran git branch or git switch -c with a name that is already in use.",
      "An earlier attempt created the branch, even if the command looked unfinished.",
      "The branch was restored or recreated from another terminal or tool."
    ],
    "outside-repository": [
      "The path uses ../ or points to a different drive or folder.",
      "The file was moved into the project folder after you started typing the command.",
      "You are running Git from a subfolder and used a path relative to the wrong place."
    ],
    "not-possible-to-fast-forward": [
      "Both your local branch and the remote branch gained new commits separately.",
      "pull.ff is set to only, which forbids merge commits during a pull.",
      "Git has no pull.rebase or pull.ff setting and cannot choose between merge and rebase."
    ],
    "ssl-certificate-error": [
      "A corporate proxy, VPN or antivirus is replacing HTTPS certificates.",
      "Git's CA certificate bundle is missing or out of date.",
      "The remote server uses a self-signed or internal certificate.",
      "Your computer's clock is set to the wrong date or time."
    ],
    "protected-branch-push-rejected": [
      "Direct pushes to main or another protected branch are blocked by the host.",
      "A required review, status check or signed commit is missing.",
      "Your account does not have permission to push to that branch."
    ],
    "filesystem-permission-denied": [
      "The repository or .git folder is owned by another user, often after using sudo.",
      "Your account does not have write permission on the project folder.",
      "Antivirus, a backup tool or an editor is holding a .git file open."
    ],
    "invalid-git-config": [
      "A line in ~/.gitconfig or .git/config has a missing quote or bracket.",
      "A setting has an invalid value, such as yes/no when a number is required.",
      "A section header like [user] is missing above its settings."
    ]
  };

  var FALLBACK_CAUSES = [
    "The message may come from a less common workflow or a different Git version.",
    "Only part of the terminal output was pasted, which hides the real cause.",
    "Local configuration or an unusual repository state may need a closer look."
  ];

  var ICONS = {
    copy: ["M9 9h10v10H9z", "M5 15V5h10"],
    check: ["M20 6 9 17l-5-5"],
    info: [
      "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
      "M12 11v5",
      "M12 8h.01"
    ],
    branch: [
      "M6 3v12",
      "M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
      "M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
      "M18 9a9 9 0 0 1-9 9"
    ],
    list: [
      "M8 6h13",
      "M8 12h13",
      "M8 18h13",
      "M3 6h.01",
      "M3 12h.01",
      "M3 18h.01"
    ],
    terminal: ["m4 17 6-6-6-6", "M12 19h8"],
    alert: [
      "M12 3 2 21h20L12 3Z",
      "M12 9v5",
      "M12 17h.01"
    ],
    refresh: [
      "M3 12a9 9 0 0 1 15-6.7L21 8",
      "M21 3v5h-5",
      "M21 12a9 9 0 0 1-15 6.7L3 16",
      "M3 21v-5h5"
    ]
  };

  var root = document.documentElement;
  var themeToggle = document.getElementById("themeToggle");
  var errorInput = document.getElementById("errorInput");
  var charCount = document.getElementById("charCount");
  var fieldError = document.getElementById("fieldError");
  var identifyBtn = document.getElementById("identifyBtn");
  var identifyLabel = document.getElementById("identifyLabel");
  var btnSpinner = document.getElementById("btnSpinner");
  var clearBtn = document.getElementById("clearBtn");
  var exampleList = document.getElementById("exampleList");
  var resultRegion = document.getElementById("resultRegion");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var isLoading = false;
  var requestCounter = 0;

  /* ---------- Theme ---------- */

  function getStoredTheme() {
    try {
      var saved = window.localStorage.getItem(THEME_KEY);
      return saved === "light" || saved === "dark" ? saved : null;
    } catch (error) {
      return null;
    }
  }

  function storeTheme(theme) {
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch (error) {
      /* Storage can be blocked; the theme still applies for this visit. */
    }
  }

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    var isLight = theme === "light";
    var label = isLight ? "Switch to dark mode" : "Switch to light mode";
    themeToggle.setAttribute("aria-label", label);
    themeToggle.setAttribute("title", label);
    themeToggle.setAttribute("aria-pressed", String(isLight));
  }

  themeToggle.addEventListener("click", function () {
    var current = root.getAttribute("data-theme") === "light" ? "light" : "dark";
    var next = current === "dark" ? "light" : "dark";
    applyTheme(next);
    storeTheme(next);
  });

  /* ---------- DOM helpers (never innerHTML) ---------- */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text !== undefined && text !== null) {
      node.textContent = String(text);
    }
    return node;
  }

  function svgIcon(name, extraClass) {
    var spec = ICONS[name];
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("class", "icon" + (extraClass ? " " + extraClass : ""));
    spec.forEach(function (d) {
      var path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("d", d);
      svg.appendChild(path);
    });
    return svg;
  }

  function safeText(value, fallback) {
    return typeof value === "string" && value.trim() ? value : fallback;
  }

  function safeList(value) {
    if (!Array.isArray(value)) {
      return [];
    }
    return value.filter(function (item) {
      return typeof item === "string" && item.trim() !== "";
    });
  }

  function safeCommands(value) {
    if (!Array.isArray(value)) {
      return [];
    }
    return value.filter(function (item) {
      return (
        item &&
        typeof item === "object" &&
        typeof item.command === "string" &&
        item.command.trim() !== ""
      );
    });
  }

  /* ---------- Input state ---------- */

  function updateCounter() {
    var length = errorInput.value.length;
    charCount.textContent = length + " / " + MAX_LENGTH;
    charCount.classList.toggle("over", length > MAX_LENGTH);
  }

  function showFieldError(message) {
    fieldError.textContent = message;
    fieldError.hidden = false;
    errorInput.setAttribute("aria-invalid", "true");
  }

  function clearFieldError() {
    fieldError.hidden = true;
    fieldError.textContent = "";
    errorInput.removeAttribute("aria-invalid");
  }

  function setLoading(nextLoading) {
    isLoading = nextLoading;
    identifyBtn.disabled = nextLoading;
    btnSpinner.hidden = !nextLoading;
    identifyLabel.textContent = nextLoading ? "Identifying\u2026" : "Identify Error";
    errorInput.setAttribute("aria-busy", String(nextLoading));
    resultRegion.setAttribute("aria-busy", String(nextLoading));
  }

  function scrollToResult() {
    var rect = resultRegion.getBoundingClientRect();
    var comfortablyVisible = rect.top >= 90 && rect.top <= window.innerHeight * 0.6;
    if (!comfortablyVisible) {
      resultRegion.scrollIntoView({
        behavior: reduceMotion.matches ? "auto" : "smooth",
        block: "start"
      });
    }
  }

  /* ---------- Clipboard ---------- */

  function legacyCopy(text) {
    var helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.setAttribute("aria-hidden", "true");
    helper.className = "clipboard-helper";
    document.body.appendChild(helper);
    helper.select();
    helper.setSelectionRange(0, text.length);
    var succeeded = false;
    try {
      succeeded = document.execCommand("copy");
    } catch (error) {
      succeeded = false;
    }
    helper.remove();
    return succeeded;
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () {
          return true;
        },
        function () {
          return legacyCopy(text);
        }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  function wireCopyButton(button, command) {
    button.addEventListener("click", function () {
      if (button.disabled) {
        return;
      }
      button.disabled = true;
      copyToClipboard(command).then(function (succeeded) {
        button.classList.toggle("copied", succeeded);
        button.replaceChildren(
          svgIcon(succeeded ? "check" : "copy"),
          el("span", "copy-label", succeeded ? "Copied!" : "Copy failed")
        );
        window.setTimeout(function () {
          button.disabled = false;
          button.classList.remove("copied");
          button.replaceChildren(svgIcon("copy"), el("span", "copy-label", "Copy"));
        }, succeeded ? 1600 : 2400);
      });
    });
  }

  /* ---------- Result builders ---------- */

  function sectionBlock(label, iconName, content) {
    var section = el("section", "result-section");
    var heading = el("h3", "section-label");
    heading.appendChild(svgIcon(iconName));
    heading.appendChild(el("span", null, label));
    section.appendChild(heading);
    section.appendChild(content);
    return section;
  }

  function createCommandCard(command, description) {
    var card = el("div", "code-card");
    var head = el("div", "code-head");

    if (description) {
      head.appendChild(el("p", "command-desc", description));
    }

    var copyButton = el("button", "copy-btn");
    copyButton.type = "button";
    copyButton.setAttribute("aria-label", "Copy command: " + command);
    copyButton.setAttribute("title", "Copy command");
    copyButton.appendChild(svgIcon("copy"));
    copyButton.appendChild(el("span", "copy-label", "Copy"));
    wireCopyButton(copyButton, command);
    head.appendChild(copyButton);

    var pre = el("pre", "code-pre");
    pre.appendChild(el("code", null, command));

    card.appendChild(head);
    card.appendChild(pre);
    return card;
  }

  function createCausesList(causes) {
    var list = el("ul", "causes-grid");
    causes.forEach(function (cause) {
      list.appendChild(el("li", null, cause));
    });
    return list;
  }

  function createResultCard(data) {
    var matched = data.matched === true;
    var card = el("article", "panel result-card" + (matched ? "" : " result-unknown"));

    var header = el("header", "result-header");
    var badges = el("div", "badge-row");

    var categoryBadge = el("span", "badge badge-category");
    var dot = el("span", "badge-dot");
    dot.setAttribute("aria-hidden", "true");
    categoryBadge.appendChild(dot);
    categoryBadge.appendChild(
      el("span", null, safeText(data.category, matched ? "Git error" : "Not in the guide yet"))
    );
    badges.appendChild(categoryBadge);

    badges.appendChild(
      matched
        ? el("span", "badge badge-success", "Match found")
        : el("span", "badge badge-unknown", "No exact match")
    );

    header.appendChild(badges);
    header.appendChild(
      el(
        "h2",
        "result-title",
        safeText(data.title, matched ? "Git error" : "Unknown Git error")
      )
    );

    var body = el("div", "result-body");

    var explanation = safeText(
      data.explanation,
      "No explanation was provided for this error."
    );
    body.appendChild(sectionBlock("What it means", "info", el("p", "explanation", explanation)));

    if (matched) {
      var causes =
        typeof data.id === "string" && Array.isArray(CAUSES[data.id])
          ? CAUSES[data.id]
          : FALLBACK_CAUSES;
      body.appendChild(sectionBlock("Common causes", "branch", createCausesList(causes)));
    }

    var steps = safeList(data.steps);
    if (steps.length) {
      var stepList = el("ol", "steps");
      steps.forEach(function (step) {
        stepList.appendChild(el("li", null, step));
      });
      body.appendChild(
        sectionBlock(matched ? "How to fix it" : "What to try next", "list", stepList)
      );
    }

    var commands = safeCommands(data.commands);
    if (commands.length) {
      var commandList = el("div", "command-list");
      commands.forEach(function (item) {
        commandList.appendChild(
          createCommandCard(item.command, safeText(item.description, ""))
        );
      });
      body.appendChild(
        sectionBlock(
          matched ? "Safe commands to try" : "Useful commands",
          "terminal",
          commandList
        )
      );
    }

    card.appendChild(header);
    card.appendChild(body);
    return card;
  }

  function createEmptyState() {
    var card = el("div", "panel state-card result-empty");
    var iconWrap = el("div", "state-icon");
    iconWrap.appendChild(svgIcon("terminal"));
    card.appendChild(iconWrap);
    card.appendChild(el("h2", "state-title", "Waiting for an error"));
    card.appendChild(
      el(
        "p",
        "state-text",
        "Paste a Git error above, or pick an example, and the explanation and fix will show up here."
      )
    );
    return card;
  }

  function createLoadingState() {
    var card = el("div", "panel state-card loading-card");
    card.setAttribute("role", "status");
    card.setAttribute("aria-label", "Identifying your Git error");

    var head = el("div", "loading-head");
    var spinner = el("span", "spinner spinner-lg");
    spinner.setAttribute("aria-hidden", "true");
    head.appendChild(spinner);
    head.appendChild(el("span", "loading-title", "Reading your error message\u2026"));
    card.appendChild(head);

    var group = el("div", "skeleton-group");
    group.setAttribute("aria-hidden", "true");
    ["w-40", "w-90", "w-75", "w-60"].forEach(function (widthClass) {
      group.appendChild(el("div", "skeleton " + widthClass));
    });
    card.appendChild(group);

    return card;
  }

  function createErrorState(message, onRetry) {
    var card = el("div", "panel state-card error-state");
    var iconWrap = el("div", "state-icon state-icon-error");
    iconWrap.appendChild(svgIcon("alert"));
    card.appendChild(iconWrap);
    card.appendChild(el("h2", "state-title", "Could not check that error"));
    card.appendChild(el("p", "state-text", message));

    var actions = el("div", "state-actions");
    var retryButton = el("button", "btn btn-secondary");
    retryButton.type = "button";
    retryButton.appendChild(svgIcon("refresh"));
    retryButton.appendChild(el("span", null, "Try again"));
    retryButton.addEventListener("click", onRetry);
    actions.appendChild(retryButton);
    card.appendChild(actions);

    return card;
  }

  /* ---------- Identify request ---------- */

  function runIdentification() {
    var rawText = errorInput.value;
    var trimmedText = rawText.trim();

    if (!trimmedText) {
      showFieldError("Please paste a Git error message first.");
      errorInput.focus();
      return;
    }

    if (rawText.length > MAX_LENGTH) {
      showFieldError(
        "That message is " +
          rawText.length +
          " characters long. Please keep it under " +
          MAX_LENGTH +
          " characters."
      );
      errorInput.focus();
      return;
    }

    clearFieldError();

    var requestId = (requestCounter += 1);
    setLoading(true);
    resultRegion.replaceChildren(createLoadingState());
    scrollToResult();

    fetch(API_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({ error: trimmedText })
    })
      .then(
        function (response) {
          return response
            .json()
            .catch(function () {
              return null;
            })
            .then(function (payload) {
              return { response: response, payload: payload };
            });
        },
        function () {
          throw new Error(
            "Could not reach the server. Make sure the Flask app is running, then try again."
          );
        }
      )
      .then(function (result) {
        if (requestId !== requestCounter) {
          return;
        }

        var response = result.response;
        var payload = result.payload;

        if (!response.ok) {
          var message =
            payload && typeof payload.error === "string" && payload.error.trim()
              ? payload.error
              : "The server replied with an error (HTTP " + response.status + "). Please try again.";
          throw new Error(message);
        }

        if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
          throw new Error("The server sent an unexpected response. Please try again.");
        }

        resultRegion.replaceChildren(createResultCard(payload));
      })
      .catch(function (error) {
        if (requestId !== requestCounter) {
          return;
        }
        var message =
          error && typeof error.message === "string" && error.message.trim()
            ? error.message
            : "Something went wrong. Please try again.";
        resultRegion.replaceChildren(createErrorState(message, runIdentification));
      })
      .then(function () {
        if (requestId === requestCounter) {
          setLoading(false);
        }
      });
  }

  /* ---------- Examples & controls ---------- */

  function renderExamples() {
    exampleList.replaceChildren();
    EXAMPLES.forEach(function (example) {
      var button = el("button", "example-chip");
      button.type = "button";
      button.setAttribute("title", example.text);
      button.setAttribute("aria-label", "Fill the box and identify: " + example.label);

      var arrow = el("span", "chip-arrow", "\u203A");
      arrow.setAttribute("aria-hidden", "true");
      button.appendChild(arrow);
      button.appendChild(el("span", "example-name", example.label));

      button.addEventListener("click", function () {
        errorInput.value = example.text;
        updateCounter();
        clearFieldError();
        runIdentification();
      });

      exampleList.appendChild(button);
    });
  }

  identifyBtn.addEventListener("click", runIdentification);

  clearBtn.addEventListener("click", function () {
    requestCounter += 1;
    setLoading(false);
    errorInput.value = "";
    updateCounter();
    clearFieldError();
    resultRegion.replaceChildren(createEmptyState());
    errorInput.focus();
  });

  errorInput.addEventListener("input", function () {
    updateCounter();
    if (!fieldError.hidden) {
      clearFieldError();
    }
  });

  errorInput.addEventListener("keydown", function (event) {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      if (!isLoading) {
        runIdentification();
      }
    }
  });

  /* ---------- Initial state ---------- */

  applyTheme(getStoredTheme() || "dark");
  updateCounter();
  renderExamples();
  setLoading(false);
  resultRegion.replaceChildren(createEmptyState());
})();
