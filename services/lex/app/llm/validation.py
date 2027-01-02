"""Application-level validation of a structured Lex response (blueprint 18).

These checks run before composition. Rules that require the raw OpenAI
web-search source set are enforced when that evidence is supplied; the
deterministic, content-only rules always run.
"""

from __future__ import annotations

import re
from collections.abc import Collection

from app.llm.language import detect_prose_language, normalize_language_code
from app.llm.schema import LexResponse
from app.llm.url_normalize import (
    find_email_domain_typo,
    is_blog_subdomain,
    match_search_url,
    source_dedup_key,
)

_SIGN_OFF_RE = re.compile(r"(?:^|\n|\r)Lex\.\s*$")
_CITATION_RE = re.compile(r"\[(\d+)\]")
_CODE_FENCE_RE = re.compile(r"```|~~~")
_HTML_TAG_NAMES = (
    r"script|style|div|span|table|thead|tbody|tr|td|th|img|iframe|"
    r"object|embed|link|meta|form|input|button|svg|p|br|hr|a|h[1-6]|ul|ol|li|"
    r"strong|em|b|i|u|blockquote|pre|code"
)
_HTML_TAG_RE = re.compile(rf"</?\s*(?:{_HTML_TAG_NAMES})\b", re.IGNORECASE)
_HTML_BLOCK_ELEMENT_RE = re.compile(
    r"<\s*(script|style)\b(?:\"[^\"]*\"|'[^']*'|[^<>\"'])*>.*?"
    r"(?:</\s*\1\s*>|$)",
    re.IGNORECASE | re.DOTALL,
)
_HTML_TAG_FULL_RE = re.compile(
    rf"</?\s*(?:{_HTML_TAG_NAMES})\b(?:\s+(?:[^<>\"']|\"[^\"]*\"|'[^']*')*|\s*)/?>",
    re.IGNORECASE,
)
_HTML_TAG_UNCLOSED_RE = re.compile(
    rf"</?\s*(?:{_HTML_TAG_NAMES})\b[^<\n]*",
    re.IGNORECASE,
)
_FENCE_OPEN_RE = re.compile(r"^[ \t]*(`{3,}|~{3,})[^\n]*$")
_FENCE_CLOSE_TRAIL_RE = re.compile(r"^[ \t]*(?:\([^)\n]+\)|\[\d+\]|[ \t])*$")

_CONTINUATION_MARKERS = (
    "reply to this email for",
    "send a fresh email to",
    "we're happy to help with anything else",
)
_FOOTER_MARKERS = (
    "want hands-on help with the paperwork?",
    "clarvia is a nonprofit",
    "lex is clarvia's ai-powered information service",
    "we're also looking for volunteers",
    "follow us on linkedin",
    "long conversation threads can become difficult",
)
_DONATION_MARKERS = (
    "making a donation",
    "consider a donation",
    "keep this service free",
    "please donate",
)
_DISCLAIMER_MARKERS = (
    "clarvia does not provide",
    "this is not legal advice",
    "not a substitute for professional",
    "lex may produce incomplete or incorrect",
    "for informational purposes only",
)

_PROVIDER_NEUTRALITY_PATTERNS: tuple[re.Pattern[str], ...] = tuple(
    re.compile(pattern, re.IGNORECASE)
    for pattern in (
        r"\brecommended\b",
        r"\brecommend(?:ing|s|ed)?\b",
        r"\bwe recommend\b",
        r"\bendorsed\b",
        r"\bendorse(?:ment|s|ing)?\b",
        r"\bbest (?:option|choice|provider|funeral|service)\b",
        r"\bhighly rated\b",
        r"\btop[- ]rated\b",
        r"\bour preferred\b",
        r"\bpreferred provider\b",
    )
)

_PROVIDER_NEGATION_SCRUB_RE = re.compile(
    r"\b(?:does|do|did)\s+not\s+"
    r"(?:endorse|recommend|rank)(?:s|ed|ing|ment)?"
    r"(?:\s*,\s*(?:endorse|recommend|rank)(?:s|ed|ing|ment)?)*"
    r"(?:\s*,?\s*or\s+(?:endorse|recommend|rank)(?:s|ed|ing|ment)?)?"
    r"|\bnot\s+(?:endorse|recommend|rank)(?:s|ed|ing|ment)?"
    r"|\bno\s+(?:endorsement|recommendation)\b"
    # Orientation language: recommend contacting/consulting a professional is allowed.
    r"|\brecommend(?:ing|s|ed)?\s+"
    r"(?:contacting|consulting|speaking(?:\s+with)?|seeing|seeking|asking|discussing)"
    r"|\bit is recommended (?:that you |to )?"
    r"(?:contact|consult|speak|see|seek|ask|discuss)",
    re.IGNORECASE,
)


class LexValidationError(ValueError):
    """Raised when a structured response fails an application validation rule."""

    def __init__(self, code: str, message: str | None = None) -> None:
        self.code = code
        super().__init__(message or code)


def _require(condition: bool, code: str, message: str) -> None:
    if not condition:
        raise LexValidationError(code, message)


def _contains_any(haystack: str, needles: Collection[str]) -> bool:
    folded = haystack.casefold()
    return any(needle in folded for needle in needles)


def _validate_body_text(body: str) -> None:
    stripped = body.strip()
    _require(bool(stripped), "empty_body", "body_markdown is empty.")
    _require(
        _SIGN_OFF_RE.search(stripped) is not None,
        "missing_sign_off",
        "body_markdown must end with 'Lex.' on its own line.",
    )
    _require(
        _CODE_FENCE_RE.search(body) is None,
        "code_fence",
        "body_markdown contains a code fence.",
    )
    _require(
        _HTML_TAG_RE.search(body) is None,
        "raw_html",
        "body_markdown contains raw HTML.",
    )
    _require(
        not _contains_any(body, _CONTINUATION_MARKERS),
        "continuation_in_body",
        "body_markdown contains continuation text.",
    )
    _require(
        not _contains_any(body, _FOOTER_MARKERS),
        "footer_in_body",
        "body_markdown contains footer content.",
    )
    _require(
        not _contains_any(body, _DONATION_MARKERS),
        "donation_in_body",
        "body_markdown contains a donation appeal.",
    )
    _require(
        not _contains_any(body, _DISCLAIMER_MARKERS),
        "disclaimer_in_body",
        "body_markdown contains a disclaimer.",
    )


def _validate_ids_contiguous(ids: list[int], code: str, label: str) -> None:
    expected = list(range(1, len(ids) + 1))
    _require(
        sorted(ids) == expected,
        code,
        f"{label} IDs must be contiguous starting at 1.",
    )


def _validate_citations(response: LexResponse) -> None:
    body = response.body_markdown
    source_ids = {source.id for source in response.sources}
    marker_ids = {int(match) for match in _CITATION_RE.findall(body)}

    for marker in marker_ids:
        _require(
            marker in source_ids,
            "citation_without_source",
            "A citation marker has no matching source.",
        )

    seen_dedup_keys: set[str] = set()
    for source in response.sources:
        _require(
            not is_blog_subdomain(source.url),
            "unsupported_source_url",
            "Blog subdomains are not allowed as official sources.",
        )
        dedup_key = source_dedup_key(source.url)
        _require(
            dedup_key not in seen_dedup_keys,
            "duplicate_source_url",
            "Duplicate source URLs are not allowed.",
        )
        seen_dedup_keys.add(dedup_key)
    for source in response.sources:
        _require(
            source.id in marker_ids,
            "uncited_source",
            "Every source must be cited as [id] in body_markdown.",
        )


def _validate_contacts(
    response: LexResponse,
    *,
    web_search_source_urls: Collection[str] | None = None,
) -> None:
    contact_websites = [contact.website for contact in response.contacts]
    known_urls = [
        *(web_search_source_urls or ()),
        *(source.url for source in response.sources),
    ]
    _require(
        find_email_domain_typo(
            response.body_markdown, contact_websites, known_urls=known_urls
        )
        is None,
        "contact_email_domain_typo",
        "body_markdown contains an email domain that is a typo of a contact website.",
    )
    for contact in response.contacts:
        _require(
            find_email_domain_typo(
                contact.note, contact_websites, known_urls=known_urls
            )
            is None,
            "contact_email_domain_typo",
            "contact.note contains a near-miss contact website email domain.",
        )
        if contact.email:
            _require(
                find_email_domain_typo(
                    contact.email, contact_websites, known_urls=known_urls
                )
                is None,
                "contact_email_domain_typo",
                "contact.email contains a near-miss contact website email domain.",
            )
    source_ids = {source.id for source in response.sources}
    body_folded = response.body_markdown.casefold()
    for contact in response.contacts:
        _require(
            contact.source_id in source_ids,
            "contact_without_source",
            "A contact references a non-existent source ID.",
        )
        _require(
            contact.name.casefold() in body_folded,
            "contact_not_in_body",
            "A named contact does not appear in body_markdown.",
        )


def _validate_provider_neutrality(body: str) -> None:
    # Prompt-approved wording uses "does not endorse/recommend"; scrub negations first.
    scrubbed = _PROVIDER_NEGATION_SCRUB_RE.sub(" ", body)
    for pattern in _PROVIDER_NEUTRALITY_PATTERNS:
        if pattern.search(scrubbed):
            raise LexValidationError(
                "provider_not_neutral",
                "body_markdown contains non-neutral provider language.",
            )


def _validate_search_evidence(
    response: LexResponse,
    *,
    web_search_source_urls: Collection[str],
    web_search_calls: int,
) -> None:
    if response.action != "answer":
        return

    _require(
        web_search_calls >= 1,
        "answer_without_search",
        "An answer requires a completed web_search_call.",
    )

    search_list = list(web_search_source_urls)
    seen_dedup_keys: set[str] = set()
    for source in response.sources:
        matched = match_search_url(source.url, search_list)
        _require(
            matched is not None,
            "unsupported_source_url",
            "A source URL was not returned by web search.",
        )
        if matched is not None and matched != source.url:
            source.url = matched
        dedup_key = source_dedup_key(source.url)
        _require(
            dedup_key not in seen_dedup_keys,
            "duplicate_source_url",
            "Duplicate source URLs are not allowed.",
        )
        seen_dedup_keys.add(dedup_key)
    for contact in response.contacts:
        matched = match_search_url(contact.website, search_list)
        _require(
            matched is not None,
            "unsupported_contact_website",
            "A contact website was not returned by web search.",
        )
        if matched is not None and matched != contact.website:
            contact.website = matched


def _strip_fenced_code_blocks(body: str) -> str:
    """Remove CommonMark fenced code blocks (3+ backticks/tildes, closed or EOF)."""
    kept: list[str] = []
    fence_char: str | None = None
    fence_len = 0

    for line in body.split("\n"):
        if fence_char is None:
            match = _FENCE_OPEN_RE.match(line)
            if match is not None:
                marker = match.group(1)
                fence_char = marker[0]
                fence_len = len(marker)
                continue
            kept.append(line)
            continue

        stripped = line.lstrip(" \t")
        if stripped.startswith(fence_char * fence_len):
            rest = stripped.lstrip(fence_char)
            if _FENCE_CLOSE_TRAIL_RE.match(rest) is not None:
                fence_char = None
                fence_len = 0
        # Drop both interior lines and the closing fence line.

    return _CODE_FENCE_RE.sub("", "\n".join(kept))


def strip_markup_artifacts(body: str) -> str:
    """Remove Markdown code fences and raw HTML tags while keeping plain prose."""
    cleaned = _strip_fenced_code_blocks(body)
    for _ in range(5):
        updated = _HTML_BLOCK_ELEMENT_RE.sub("", cleaned)
        updated = _HTML_TAG_FULL_RE.sub("", updated)
        if updated == cleaned:
            break
        cleaned = updated
    cleaned = _HTML_TAG_UNCLOSED_RE.sub("", cleaned)
    return _HTML_TAG_RE.sub("", cleaned)


def is_body_fragment_clean(text: str) -> bool:
    """True when a prose fragment violates no content-quality or neutrality rule."""
    if (
        _CODE_FENCE_RE.search(text) is not None
        or _HTML_TAG_RE.search(text) is not None
        or _contains_any(text, _CONTINUATION_MARKERS)
        or _contains_any(text, _FOOTER_MARKERS)
        or _contains_any(text, _DONATION_MARKERS)
        or _contains_any(text, _DISCLAIMER_MARKERS)
    ):
        return False
    try:
        _validate_provider_neutrality(text)
    except LexValidationError:
        return False
    return True


def _validate_action_rules(
    response: LexResponse,
    *,
    allow_insufficient_answer: bool = False,
) -> None:
    if response.action == "answer":
        allowed_statuses = (
            ("adequate", "insufficient") if allow_insufficient_answer else ("adequate",)
        )
        _require(
            response.research_status in allowed_statuses,
            "answer_research_not_adequate",
            "An answer requires research_status 'adequate'.",
        )
        _require(
            len(response.sources) >= 1,
            "answer_without_source",
            "An answer requires at least one source.",
        )
    elif response.action == "decline":
        _require(
            response.research_status == "not_needed",
            "decline_research_not_needed",
            "A decline requires research_status 'not_needed'.",
        )
        _require(
            not response.sources,
            "decline_with_sources",
            "A decline must have no sources.",
        )
        _require(
            not response.contacts,
            "decline_with_contacts",
            "A decline must have no contacts.",
        )
    elif response.action == "clarify":
        _require(
            response.research_status == "not_needed",
            "clarify_research_not_needed",
            "A clarification requires research_status 'not_needed'.",
        )


def response_entity_phrases(response: LexResponse) -> tuple[str, ...]:
    """Return official contact/source strings that may appear in foreign prose."""
    phrases: list[str] = []
    for contact in response.contacts:
        if contact.name.strip():
            phrases.append(contact.name)
    for source in response.sources:
        if source.title.strip():
            phrases.append(source.title)
        if source.publisher.strip():
            phrases.append(source.publisher)
    return tuple(phrases)


def validate_response_language(
    response: LexResponse,
    *,
    expected_language: str | None,
) -> None:
    """Validate that declared and prose languages match ``expected_language``."""
    expected = normalize_language_code(expected_language)
    if expected is None:
        return

    declared = normalize_language_code(response.language)
    if declared != expected:
        raise LexValidationError(
            "response_language_mismatch",
            f"Declared language {response.language!r} does not match {expected!r}",
        )

    detected = detect_prose_language(
        response.body_markdown,
        ignored_phrases=response_entity_phrases(response),
    )
    if detected is not None and detected != expected:
        raise LexValidationError(
            "response_language_mismatch",
            f"Response body detected as {detected!r} instead of {expected!r}",
        )


def validate_lex_response(
    response: LexResponse,
    *,
    web_search_source_urls: Collection[str] | None = None,
    web_search_calls: int | None = None,
    expected_language: str | None = None,
    allow_insufficient_answer: bool = False,
) -> None:
    """Validate a parsed response, raising :class:`LexValidationError`.

    When ``web_search_source_urls`` and ``web_search_calls`` are supplied,
    answer responses must show evidence of a completed web search and every
    source or contact website must appear in that set. When
    ``expected_language`` is supplied, the declared language and detected prose
    language must match it. When ``allow_insufficient_answer`` is True (used
    during post-retry fallback revalidation), a grounded answer may preserve
    ``research_status == "insufficient"`` rather than falsely stamping
    ``"adequate"``.
    """
    _validate_body_text(response.body_markdown)
    _validate_ids_contiguous(
        [source.id for source in response.sources],
        "non_contiguous_source_ids",
        "source",
    )
    _validate_ids_contiguous(
        [contact.id for contact in response.contacts],
        "non_contiguous_contact_ids",
        "contact",
    )
    _validate_action_rules(
        response,
        allow_insufficient_answer=allow_insufficient_answer,
    )
    _validate_citations(response)
    _validate_contacts(response, web_search_source_urls=web_search_source_urls)
    _validate_provider_neutrality(response.body_markdown)

    if web_search_source_urls is not None and web_search_calls is not None:
        _validate_search_evidence(
            response,
            web_search_source_urls=web_search_source_urls,
            web_search_calls=web_search_calls,
        )

    validate_response_language(response, expected_language=expected_language)


__all__ = [
    "LexValidationError",
    "is_body_fragment_clean",
    "response_entity_phrases",
    "strip_markup_artifacts",
    "validate_lex_response",
    "validate_response_language",
]
