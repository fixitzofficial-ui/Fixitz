import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    # try to read frontend .env
    try:
        with open("/app/frontend/.env") as f:
            for line in f:
                if line.startswith("REACT_APP_BACKEND_URL="):
                    BASE_URL = line.split("=", 1)[1].strip().strip('"').rstrip("/")
                    break
    except Exception:
        pass

ADMIN_EMAIL = "coralreaf.live.in@gmail.com"
ADMIN_PASSWORD = "nanukerniK123*@"
TECH_EMAIL = "tech@fixitz.in"
TECH_PASSWORD = "Tech@12345"


@pytest.fixture(scope="session")
def base_url():
    return BASE_URL


@pytest.fixture(scope="session")
def api_client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


def _login(session, email, password):
    r = session.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": password})
    if r.status_code != 200:
        pytest.skip(f"Login failed for {email}: {r.status_code} {r.text[:200]}")
    return r.json()


@pytest.fixture(scope="session")
def admin_auth(api_client):
    # ensure seed
    api_client.post(f"{BASE_URL}/api/seed")
    return _login(api_client, ADMIN_EMAIL, ADMIN_PASSWORD)


@pytest.fixture(scope="session")
def admin_token(admin_auth):
    return admin_auth["access_token"]


@pytest.fixture(scope="session")
def tech_auth(api_client):
    return _login(api_client, TECH_EMAIL, TECH_PASSWORD)


@pytest.fixture(scope="session")
def tech_token(tech_auth):
    return tech_auth["access_token"]


@pytest.fixture(scope="session")
def user_auth(api_client):
    unique = uuid.uuid4().hex[:8]
    email = f"test_user_{unique}@example.com"
    payload = {
        "email": email,
        "password": "Passw0rd!",
        "name": f"TEST User {unique}",
        "phone": "+91-9800000000",
    }
    r = api_client.post(f"{BASE_URL}/api/auth/register", json=payload)
    if r.status_code != 200:
        pytest.skip(f"Register failed: {r.status_code} {r.text[:200]}")
    return {"auth": r.json(), "email": email, "password": payload["password"]}


@pytest.fixture(scope="session")
def user_token(user_auth):
    return user_auth["auth"]["access_token"]


def bearer(token):
    return {"Authorization": f"Bearer {token}"}
