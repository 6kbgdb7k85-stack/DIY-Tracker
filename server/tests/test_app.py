def signup(client, username, password="secret-password"):
    response = client.post(
        "/api/signup",
        json={"username": username, "password": password},
    )
    assert response.status_code == 201
    return response.json


def auth_headers(token):
    return {"Authorization": f"Bearer {token}"}


def test_protected_endpoint_rejects_requests_without_a_token(client):
    response = client.get("/api/projects")

    assert response.status_code == 401
    assert response.json == {"msg": "Missing Authorization Header"}


def test_signup_requires_credentials_and_rejects_duplicate_usernames(client):
    missing_credentials = client.post("/api/signup", json={"username": "ada"})
    assert missing_credentials.status_code == 400

    signup(client, "ada")
    duplicate = client.post(
        "/api/signup",
        json={"username": "ada", "password": "another-password"},
    )

    assert duplicate.status_code == 422
    assert "already in use" in duplicate.json["fieldErrors"]["username"][0]


def test_login_returns_a_token_for_valid_credentials_and_rejects_invalid_ones(client):
    signup(client, "ada", "secret-password")

    invalid_login = client.post(
        "/api/login",
        json={"username": "ada", "password": "wrong-password"},
    )
    valid_login = client.post(
        "/api/login",
        json={"username": "ada", "password": "secret-password"},
    )

    assert invalid_login.status_code == 401
    assert invalid_login.json["alert"]["severity"] == "error"
    assert valid_login.status_code == 200
    assert valid_login.json["user"]["username"] == "ada"
    assert valid_login.json["token"]


def test_project_crud_is_available_to_its_owner(client):
    credentials = signup(client, "ada")
    headers = auth_headers(credentials["token"])

    created = client.post(
        "/api/projects",
        headers=headers,
        json={"name": "Workshop", "description": "Build a bench"},
    )
    project_id = created.json["id"]
    listed = client.get("/api/projects", headers=headers)
    updated = client.patch(
        f"/api/projects/{project_id}",
        headers=headers,
        json={"description": "Build a workbench"},
    )
    deleted = client.delete(f"/api/projects/{project_id}", headers=headers)

    assert created.status_code == 201
    assert listed.status_code == 200
    assert listed.json["items"][0]["name"] == "Workshop"
    assert updated.status_code == 200
    assert updated.json["description"] == "Build a workbench"
    assert deleted.status_code == 204


def test_user_cannot_access_another_users_project(client):
    owner = signup(client, "owner")
    other_user = signup(client, "other-user")
    created = client.post(
        "/api/projects",
        headers=auth_headers(owner["token"]),
        json={"name": "Private project"},
    )

    response = client.get(
        f"/api/projects/{created.json['id']}",
        headers=auth_headers(other_user["token"]),
    )

    assert response.status_code == 403
