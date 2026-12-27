# GitError Guide

A beginner-friendly tool that helps developers understand and fix common Git errors.

## Problem

Beginners often struggle to understand Git error messages. Error messages can be confusing, and finding the correct solution takes time.

## Our Solution

GitError Guide takes a Git error message as input and provides:
- A simple explanation of the error.
- Common reasons why it occurs.
- Step-by-step solutions.
- Safe, copyable Git commands.
- Sample errors to help users test the tool.

## Technologies Used

- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Python, Flask
- **Knowledge Base:** JSON
- **Testing:** Pytest

## How to Run

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd sosc-challenge-2
```

### 2. Create a virtual environment

```bash
python -m venv .venv
```

### 3. Activate it

**Windows PowerShell:**

```powershell
.\.venv\Scripts\Activate.ps1
```

### 4. Install dependencies

```bash
python -m pip install -r requirements.txt
```

### 5. Run the application

```bash
python app.py
```

### 6. Open in your browser

Visit:

http://127.0.0.1:5000

## Testing

Run the tests using:

```bash
python -m pytest -v
```

## Project Structure

```text
sosc-challenge-2/
├── app.py
├── matcher.py
├── data/
├── static/
├── templates/
├── tests/
├── requirements.txt
└── README.md
```

## Note

GitError Guide identifies common Git errors using a local rule-based matching system. It does not execute commands entered by users.
