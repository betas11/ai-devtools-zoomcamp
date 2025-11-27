# Django TODO Application

A simple, functional TODO list application built with Django and Python. This project implements full CRUD (Create, Read, Update, Delete) functionality, allows assigning due dates, and marking tasks as resolved.

## Prerequisites

- **Python** (3.x)
- **uv** (An extremely fast Python package installer and resolver)

## 1. Environment Setup & Installation

We used `uv` for environment management and package installation.

```bash
# 1. Install uv (if not installed)
pip install uv

# 2. Create a virtual environment
uv venv

# 3. Activate the environment
# MacOS/Linux:
source .venv/bin/activate
# Windows:
# .venv\Scripts\activate

# 4. Install Django
uv pip install django
```

## 2. Project Initialization

We created the standard Django project structure and a specific app for handling todos.

```bash
# Create the project in the current directory
django-admin startproject todo_project .

# Create the 'todos' app
python manage.py startapp todos
```

## 3. Configuration

### Registering the App

In `todo_project/settings.py`, the new app was added to `INSTALLED_APPS`:

```python
INSTALLED_APPS = [
    # ... default apps ...
    'todos',
]
```

### Template Configuration

We configured Django to look for templates in a root `templates` directory. In `todo_project/settings.py`:

```python
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

TEMPLATES = [
    {
        # ...
        'DIRS': [BASE_DIR / 'templates'], # Added this path
        'APP_DIRS': True,
        # ...
    },
]
```

## 4. Database Models

We defined the data structure in `todos/models.py`.

**Model: `Todo`**

- `title`: CharField (max 255)
- `description`: TextField (optional)
- `due_date`: DateField (optional)
- `is_resolved`: BooleanField (default=False)
- `created_at`: DateTimeField (auto timestamp)

**Migrations:**
Database changes were applied using:

```bash
python manage.py makemigrations
python manage.py migrate
```

## 5. Application Logic (Views & URLs)

We implemented function-based views in `todos/views.py` to handle the logic:

1.  **List View:** Displays all tasks, ordered by status and date.
2.  **Create View:** Handles form submission to add new tasks.
3.  **Update View:** Allows editing details and toggling `is_resolved`.
4.  **Delete View:** Handles removal of tasks.

**URL Routing:**

- App URLs are defined in `todos/urls.py`.
- Project URLs (`todo_project/urls.py`) include the app URLs via `path('', include('todos.urls'))`.

## 6. Templates

The frontend was built using Django Templates and **Bootstrap 5** for styling.

**Directory Structure:**

```text
templates/
├── base.html                   # Master template with Bootstrap CDN
├── home.html                   # Main list view (extends base)
└── todos/
    ├── todo_form.html          # Shared template for Create and Update
    └── todo_confirm_delete.html # Confirmation page for deletion
```

## 7. Testing

We implemented automated tests in `todos/tests.py` using `django.test.TestCase`.

**Test Scenarios Covered:**

- **Model:** Verifying object creation and default values.
- **List View:** Verifying the home page loads (HTTP 200) and uses the correct template.
- **Create View:** Verifying POST requests successfully add records to the DB.
- **Update View:** Verifying editing tasks (resolving) updates the DB.
- **Delete View:** Verifying tasks are removed from the DB.

**Running Tests:**

```bash
python manage.py test
```

## 8. Running the Application

To start the development server:

```bash
python manage.py runserver
```

Open your browser to `http://127.0.0.1:8000/`.
