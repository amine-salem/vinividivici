"""Shared building blocks of the API contract: language, lists, pages, images, route names."""

from collections.abc import Sequence
from dataclasses import dataclass
from enum import StrEnum
from typing import Annotated, Any

from fastapi import Depends, Path, Query
from fastapi.routing import APIRoute
from pydantic import BaseModel, ConfigDict, Field

from app.platform.errors import ProblemDetail


class Schema(BaseModel):
    """Parent of every request and response schema.

    Unknown fields are refused (422), so a typo in a request body fails loudly
    instead of being silently ignored.
    """

    model_config = ConfigDict(extra="forbid")


# --- Language -------------------------------------------------------------------


class Lang(StrEnum):
    FR = "fr"
    AR = "ar"


LangQuery = Annotated[Lang, Query(description="Language of the returned texts.")]


def pick(lang: Lang, fr: str, ar: str) -> str:
    """The text in the requested language."""
    return fr if lang is Lang.FR else ar


SLUG_PATTERN = r"^[a-z0-9]+(?:-[a-z0-9]+)*$"
SlugPath = Annotated[
    str,
    Path(
        pattern=SLUG_PATTERN,
        max_length=100,
        description="URL-friendly name, e.g. sac-camera-urbain.",
    ),
]


# --- Lists and pages --------------------------------------------------------------


class ItemList[T](Schema):
    """A short list that is never paginated (services, categories)."""

    items: list[T]


class Page[T](Schema):
    """One page of a longer list."""

    items: list[T]
    page: int
    page_size: int
    total: int


MAX_PAGE_SIZE = 50


@dataclass(frozen=True)
class PageParams:
    page: int
    page_size: int

    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size

    def window[T](self, items: Sequence[T]) -> list[T]:
        """The items of this page, from a full in-memory list (used by the stubs)."""
        return list(items[self.offset : self.offset + self.page_size])


def page_params(
    page: Annotated[int, Query(ge=1, description="Page number, starting at 1.")] = 1,
    page_size: Annotated[int, Query(ge=1, le=MAX_PAGE_SIZE, description="Items per page.")] = 20,
) -> PageParams:
    return PageParams(page=page, page_size=page_size)


PageDep = Annotated[PageParams, Depends(page_params)]


# --- Images -----------------------------------------------------------------------


class Image(Schema):
    """An image shown on the public site."""

    url: str = Field(description="Absolute URL.")
    width: int = Field(gt=0)
    height: int = Field(gt=0)
    alt: str


class Media(Schema):
    """An uploaded image, as the admin sees it."""

    id: int
    url: str = Field(description="Absolute URL.")
    width: int = Field(gt=0)
    height: int = Field(gt=0)


# --- Error responses in OpenAPI -------------------------------------------------


def problem_responses(*statuses: int) -> dict[int | str, dict[str, Any]]:
    """Declares error statuses in OpenAPI with the body the API really sends.

    FastAPI cannot see our error handlers, nor a `raise` inside a route: without this,
    it documents 422 with its own default shape and leaves 404 out of the contract.
    """
    return {status: {"model": ProblemDetail} for status in statuses}


# --- Route names in OpenAPI -----------------------------------------------------


def operation_id(route: APIRoute) -> str:
    """Each route's OpenAPI name is its Python function name (list_products)."""
    return route.name
