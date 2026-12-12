from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_sql_analytics_query() -> None:
    response = client.post(
        "/execute",
        json={
            "language": "SQL",
            "code": "SELECT region, SUM(net_amount) AS net_revenue FROM orders GROUP BY region ORDER BY net_revenue DESC",
        },
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert "region" in payload["columns"]
    assert len(payload["rows"]) == 4


def test_sql_blocks_destructive_statements() -> None:
    response = client.post(
        "/execute",
        json={"language": "SQL", "code": "DROP TABLE orders;"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "error"
    assert "read-only" in payload["error"].lower()


def test_python_restricted_execution() -> None:
    response = client.post(
        "/execute",
        json={
            "language": "PYTHON",
            "code": "print(round(orders_df['net_amount'].sum(), 2))",
        },
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert "1067.0" in payload["stdout"]


def test_python_blocks_os_import() -> None:
    response = client.post(
        "/execute",
        json={"language": "PYTHON", "code": "import os\nprint(os.listdir('.'))"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "error"
    assert "not permitted" in payload["error"].lower()
