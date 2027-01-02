"""Tests for app.llm.validation."""

from __future__ import annotations

import pytest
from app.llm.schema import LexContact, LexSource
from app.llm.validation import (
    LexValidationError,
    is_body_fragment_clean,
    strip_markup_artifacts,
    validate_lex_response,
)

from .conftest import make_answer_response, make_decline_response


def _source(source_id: int = 1) -> LexSource:
    return LexSource(
        id=source_id,
        title="Guide",
        publisher="Gov",
        url="https://example.lu",
    )


def _contact(
    contact_id: int = 1, *, source_id: int = 1, name: str = "Office"
) -> LexContact:
    return LexContact(
        id=contact_id,
        name=name,
        kind="authority",
        country_code="LU",
        website="https://example.lu",
        phone=None,
        email=None,
        commercial=False,
        note="A note.",
        source_id=source_id,
    )


def _assert_code(exc: pytest.ExceptionInfo[LexValidationError], code: str) -> None:
    assert exc.value.code == code


def test_valid_answer_passes() -> None:
    validate_lex_response(make_answer_response())


def test_valid_decline_passes() -> None:
    validate_lex_response(make_decline_response())


def test_missing_sign_off() -> None:
    resp = make_answer_response(body_markdown="No sign off here [1].")
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp)
    _assert_code(exc, "missing_sign_off")


def test_em_dash_allowed() -> None:
    resp = make_answer_response(
        body_markdown=("Text \u2014 more. Contact the Commune office [1].\n\nLex.")
    )
    validate_lex_response(resp)


def test_code_fence_rejected() -> None:
    resp = make_answer_response(body_markdown="Text ```code``` [1].\n\nLex.")
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp)
    _assert_code(exc, "code_fence")


def test_raw_html_rejected() -> None:
    resp = make_answer_response(body_markdown="Text <div>x</div> [1].\n\nLex.")
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp)
    _assert_code(exc, "raw_html")


def test_continuation_in_body_rejected() -> None:
    resp = make_answer_response(
        body_markdown="Just reply to this email for more [1].\n\nLex."
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp)
    _assert_code(exc, "continuation_in_body")


def test_footer_in_body_rejected() -> None:
    resp = make_answer_response(
        body_markdown="Clarvia is a nonprofit and more [1].\n\nLex."
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp)
    _assert_code(exc, "footer_in_body")


def test_care_footer_in_body_rejected_before_composition() -> None:
    resp = make_answer_response(
        body_markdown=(
            "Want hands-on help with the paperwork? Clarvia Care can help [1].\n\nLex."
        )
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp)
    _assert_code(exc, "footer_in_body")


def test_donation_in_body_rejected() -> None:
    resp = make_answer_response(
        body_markdown="Consider making a donation today [1].\n\nLex."
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp)
    _assert_code(exc, "donation_in_body")


def test_disclaimer_in_body_rejected() -> None:
    resp = make_answer_response(
        body_markdown="This is not legal advice at all [1].\n\nLex."
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp)
    _assert_code(exc, "disclaimer_in_body")


def test_non_contiguous_source_ids() -> None:
    resp = make_answer_response(
        body_markdown="Text [2].\n\nLex.",
        sources=[_source(2)],
        contacts=[_contact(source_id=2, name="Office")],
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp)
    _assert_code(exc, "non_contiguous_source_ids")


def test_non_contiguous_contact_ids() -> None:
    resp = make_answer_response(
        body_markdown="See Office [1].\n\nLex.",
        sources=[_source(1)],
        contacts=[_contact(contact_id=2, source_id=1, name="Office")],
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp)
    _assert_code(exc, "non_contiguous_contact_ids")


def test_citation_without_source() -> None:
    resp = make_answer_response(
        body_markdown="Office text [1] and [2].\n\nLex.",
        sources=[_source(1)],
        contacts=[_contact(source_id=1, name="Office")],
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp)
    _assert_code(exc, "citation_without_source")


def test_uncited_source() -> None:
    resp = make_answer_response(
        body_markdown="Body with no markers.\n\nLex.",
        sources=[_source(1)],
        contacts=[],
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp)
    _assert_code(exc, "uncited_source")


def test_contact_without_source() -> None:
    resp = make_answer_response(
        body_markdown="See Office [1].\n\nLex.",
        sources=[_source(1)],
        contacts=[_contact(source_id=2, name="Office")],
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp)
    _assert_code(exc, "contact_without_source")


def test_contact_not_in_body() -> None:
    resp = make_answer_response(
        body_markdown="Body text [1].\n\nLex.",
        sources=[_source(1)],
        contacts=[_contact(source_id=1, name="Missing Org")],
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp)
    _assert_code(exc, "contact_not_in_body")


def test_answer_research_not_adequate() -> None:
    resp = make_answer_response(research_status="insufficient")
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp)
    _assert_code(exc, "answer_research_not_adequate")
    # Post-retry fallback revalidation permits honest insufficient status when grounded.
    validate_lex_response(resp, allow_insufficient_answer=True)


def test_strip_markup_artifacts_and_fragment_cleanliness() -> None:
    dirty = (
        "Register at Commune office [1].\n"
        "<script>alert('x')</script>"
        '<a title="a > b" href="https://evil.example">Extra</a>\n'
        "<di<div>v>Nested</div>\n"
        '````json\n{"a": 1}\n````\n'
        "Bring ID & passport."
    )
    cleaned = strip_markup_artifacts(dirty)
    assert "<script" not in cleaned
    assert "alert(" not in cleaned
    assert "evil.example" not in cleaned
    assert "<div>" not in cleaned
    assert "```" not in cleaned
    assert '{"a": 1}' not in cleaned
    assert "Extra" in cleaned
    assert "Nested" in cleaned
    assert "Bring ID & passport." in cleaned

    unclosed_fence = 'Safe step [1].\n```json\n{"internal_debug": true}'
    assert "internal_debug" not in strip_markup_artifacts(unclosed_fence)
    assert "Safe step [1]." in strip_markup_artifacts(unclosed_fence)

    unclosed_script = "Safe step [1].\n<script>alert('xss')"
    assert "alert(" not in strip_markup_artifacts(unclosed_script)
    assert "Safe step [1]." in strip_markup_artifacts(unclosed_script)

    fenced_with_inline_contact = '## Code\n```json\n{"a": 1}\n``` (Commune office) [1]'
    assert '{"a": 1}' not in strip_markup_artifacts(fenced_with_inline_contact)

    assert is_body_fragment_clean("Register at Commune office [1].")
    assert not is_body_fragment_clean("We recommend Acme Funeral Home [2].")
    assert not is_body_fragment_clean("This is not legal advice.")
    assert not is_body_fragment_clean("Consider making a donation today.")


def test_answer_without_source() -> None:
    resp = make_answer_response(
        body_markdown="No citations here.\n\nLex.",
        sources=[],
        contacts=[],
        research_status="adequate",
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp)
    _assert_code(exc, "answer_without_source")


def test_decline_with_sources() -> None:
    resp = make_decline_response(sources=[_source(1)])
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp)
    _assert_code(exc, "decline_with_sources")


def test_decline_with_contacts() -> None:
    resp = make_decline_response(
        body_markdown="See Office here.\n\nLex.",
        contacts=[_contact(source_id=1, name="Office")],
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp)
    _assert_code(exc, "decline_with_contacts")


def test_answer_without_search_when_evidence_supplied() -> None:
    resp = make_answer_response()
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(
            resp,
            web_search_source_urls=frozenset(),
            web_search_calls=0,
        )
    _assert_code(exc, "answer_without_search")


def test_unsupported_source_url_when_not_in_search_set() -> None:
    resp = make_answer_response(
        sources=[
            LexSource(
                id=1,
                title="Guide",
                publisher="Gov",
                url="https://not-in-search.example",
            )
        ],
        contacts=[],
        body_markdown="Details [1].\n\nLex.",
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(
            resp,
            web_search_source_urls=frozenset({"https://guichet.public.lu"}),
            web_search_calls=1,
        )
    _assert_code(exc, "unsupported_source_url")


def test_duplicate_source_url_after_search_canonicalization() -> None:
    resp = make_answer_response(
        sources=[
            LexSource(
                id=1,
                title="Root",
                publisher="Gov",
                url="https://example.gov/",
            ),
            LexSource(
                id=2,
                title="Guide",
                publisher="Gov",
                url="https://example.gov/guide",
            ),
        ],
        contacts=[],
        body_markdown="Details [1] and [2].\n\nLex.",
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(
            resp,
            web_search_source_urls=frozenset({"https://example.gov/guide"}),
            web_search_calls=1,
        )
    _assert_code(exc, "duplicate_source_url")


def test_provider_neutrality_rejected() -> None:
    resp = make_answer_response(
        body_markdown="We recommend Commune office for families [1].\n\nLex."
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(
            resp,
            web_search_source_urls=frozenset({"https://guichet.public.lu"}),
            web_search_calls=1,
        )
    _assert_code(exc, "provider_not_neutral")


def test_clarify_requires_not_needed_research() -> None:
    resp = make_answer_response(
        action="clarify",
        research_status="adequate",
        body_markdown="Which country was the person living in?\n\nLex.",
        sources=[],
        contacts=[],
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp)
    _assert_code(exc, "clarify_research_not_needed")


def test_language_mismatch_rejected_for_declared_language() -> None:
    resp = make_answer_response(language="es")
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp, expected_language="en")
    _assert_code(exc, "response_language_mismatch")


def test_language_mismatch_rejected_for_detected_body_language() -> None:
    resp = make_answer_response(
        language="en",
        body_markdown=(
            "Mi padre falleció en Madrid ayer y debe solicitar el certificado "
            "de defunción ante el registro civil [1].\n\nLex."
        ),
        contacts=[],
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(resp, expected_language="en")
    _assert_code(exc, "response_language_mismatch")


def test_language_validation_allows_subtags_aliases_and_none() -> None:
    resp_en = make_answer_response(
        language="en-US",
        body_markdown=(
            "Contact the Commune office to request the official death "
            "certificate in Luxembourg [1].\n\nLex."
        ),
    )
    validate_lex_response(resp_en, expected_language="en")

    resp_lb = make_answer_response(
        language="lu",
        body_markdown=(
            "Kontaktéiert d'Gemeng zu Lëtzebuerg fir den Doudesakt [1].\n\nLex."
        ),
        contacts=[],
    )
    validate_lex_response(resp_lb, expected_language="lb")

    resp_es = make_answer_response(language="es")
    validate_lex_response(resp_es, expected_language=None)


def test_language_validation_allows_concise_english_with_foreign_authorities() -> None:
    base = make_answer_response()
    contact = base.contacts[0].model_copy(
        update={
            "name": "Administration communale de la Ville de Luxembourg",
        }
    )
    source = base.sources[0].model_copy(
        update={
            "title": "Service de la population - Acte de décès",
            "publisher": "Ville de Luxembourg",
        }
    )
    resp = base.model_copy(
        update={
            "language": "en",
            "body_markdown": (
                "Contact Administration communale de la Ville de Luxembourg "
                "(Service de la population) and Ministère de la Justice for "
                "the Acte de décès [1].\n\nLex."
            ),
            "contacts": [contact],
            "sources": [source],
        }
    )
    validate_lex_response(resp, expected_language="en")

    resp_no_contacts = make_answer_response(
        language="en",
        body_markdown=(
            "Steps in Germany:\n"
            "- Standesamt der Stadt Berlin\n"
            "- Amtsgericht der Stadt\n"
            "- Bundesministerium der Justiz und des Innern [1]\n\nLex."
        ),
        contacts=[],
    )
    validate_lex_response(resp_no_contacts, expected_language="en")

    for checklist in (
        "In Luxembourg, contact:\n"
        "- Service de l'état civil de la commune\n"
        "- Caisse nationale de santé (CNS)\n"
        "- Administration de l'enregistrement, des domaines et de la TVA [1]\n\nLex.",
        "In Spain, contact:\n"
        "- Registro Civil (certificado literal de defunción)\n"
        "- Ministerio de Justicia (Certificado de Actos de Última Voluntad)\n"
        "- Agencia Estatal de Administración Tributaria (AEAT) [1]\n\nLex.",
        "In Portugal, contact:\n"
        "- Conservatória do Registo Civil (certidão de óbito)\n"
        "- Instituto dos Registos e do Notariado (IRN)\n"
        "- Segurança Social [1]\n\nLex.",
        "In Italy, contact:\n"
        "- Ufficio di stato civile del comune (certificato di morte)\n"
        "- Agenzia delle Entrate\n"
        "- Ministero degli Affari Esteri [1]\n\nLex.",
    ):
        validate_lex_response(
            make_answer_response(language="en", body_markdown=checklist, contacts=[]),
            expected_language="en",
        )

    for wrong_body in (
        "Schritte in Deutschland:\n"
        "- Standesamt der Stadt München kontaktieren\n"
        "- Sterbeurkunde und Geburtsurkunde beim Amt anfordern\n"
        "- Nachlassgericht und Krankenkasse informieren [1]\n\nLex.",
        "Kontaktéiert d'Gemeng zu Lëtzebuerg fir den Doudesakt unzefroen "
        "a mellt den Doudesfall bannent 24 Stonnen [1].\n\nLex.",
    ):
        with pytest.raises(LexValidationError) as exc:
            validate_lex_response(
                make_answer_response(
                    language="en", body_markdown=wrong_body, contacts=[]
                ),
                expected_language="en",
            )
        _assert_code(exc, "response_language_mismatch")
