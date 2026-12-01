"""The contract documents errors with the body the API really sends (ProblemDetail)."""

from collections.abc import Iterator
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.platform.config import Settings
from app.platform.errors import ProblemDetail

PROBLEM_REF = "#/components/schemas/ProblemDetail"


@pytest.fixture(scope="module")
def schema() -> dict[str, Any]:
    return create_app(Settings(_env_file=None)).openapi()


def _operations(schema: dict[str, Any]) -> Iterator[tuple[str, dict[str, Any]]]:
    for path, methods in schema["paths"].items():
        for method, operation in methods.items():
            yield f"{method.upper()} {path}", operation


def _body_ref(response: dict[str, Any]) -> str:
    ref: str = response["content"]["application/json"]["schema"]["$ref"]
    return ref


def test_every_documented_422_is_a_problem_detail(schema: dict[str, Any]) -> None:
    refs = {
        name: _body_ref(operation["responses"]["422"])
        for name, operation in _operations(schema)
        if "422" in operation["responses"]
    }

    assert refs, "no route documents a 422"
    assert set(refs.values()) == {PROBLEM_REF}, refs


def test_fastapi_default_error_shape_is_not_in_the_contract(schema: dict[str, Any]) -> None:
    """Fails when a router forgets responses=problem_responses(422)."""
    assert "HTTPValidationError" not in schema["components"]["schemas"]


def test_project_detail_documents_404(schema: dict[str, Any]) -> None:
    operation = schema["paths"]["/api/v1/projects/{slug}"]["get"]

    assert _body_ref(operation["responses"]["404"]) == PROBLEM_REF


def test_real_422_body_matches_the_documented_shape() -> None:
    client = TestClient(create_app(Settings(_env_file=None)))

    response = client.get("/api/v1/services?lang=en")

    assert response.status_code == 422
    assert ProblemDetail.model_validate(response.json()).code == "validation_error"
