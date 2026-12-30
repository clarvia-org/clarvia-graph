"""Tests for the bounded model pipeline."""

from __future__ import annotations

import base64
import logging
from email import message_from_bytes

import pytest
from app.domain.models import ParsedMessage, new_queued_record
from app.domain.ports import LlmGenerationResult
from app.infrastructure.clock import FakeClock
from app.infrastructure.daily_usage import InMemoryDailyUsage
from app.infrastructure.memory import InMemoryGmail, InMemoryMessageState
from app.infrastructure.openai import FakeLlmAdapter, generation_result_from_response
from app.infrastructure.rate_limit import InMemoryRateLimit
from app.llm.url_normalize import (
    match_search_url,
    normalize_source_url,
    normalize_source_url_set,
    repair_email_domain_typos,
    same_site_host,
    source_dedup_key,
    url_compare_key,
)
from app.llm.validation import LexValidationError, validate_lex_response
from app.services.model_pipeline import ModelPipelineFailure, run_model_pipeline
from app.services.processor import PROCESS_STATUS_SENT, Processor

from .conftest import (
    build_settings,
    fake_llm_for_responses,
    make_answer_response,
    make_clarify_response,
)


def test_provider_neutrality_allows_does_not_recommend_disclaimer() -> None:
    response = make_answer_response()
    body = (
        "Lex provides names for orientation. Clarvia does not endorse, "
        "recommend, rank, or have a relationship with the organisations "
        "mentioned. Contact Commune office [1].\n\nLex."
    )
    ok = response.model_copy(update={"body_markdown": body})
    validate_lex_response(
        ok,
        web_search_source_urls=frozenset({"https://guichet.public.lu"}),
        web_search_calls=1,
    )

    with_dash = make_answer_response()
    dashed = with_dash.model_copy(
        update={
            "body_markdown": with_dash.body_markdown.replace(
                "Contact the Commune office",
                "Contact the Commune office\u2014then register",
            )
        }
    )
    llm = FakeLlmAdapter(responses=[generation_result_from_response(dashed)])
    result = run_model_pipeline(
        llm,
        system_prompt="prompt",
        runtime_envelope="envelope",
    )
    assert "\u2014" not in result.response.body_markdown
    assert "Contact the Commune office - then register" in result.response.body_markdown
    validate_lex_response(
        result.response,
        web_search_source_urls=frozenset({"https://guichet.public.lu"}),
        web_search_calls=1,
    )


def test_pipeline_injects_contact_names_missing_from_body() -> None:
    response = make_answer_response()
    # Keep structured contact but remove its name from the body.
    body = response.body_markdown.replace("Commune office", "the local office")
    broken = response.model_copy(update={"body_markdown": body})
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(
            broken,
            web_search_source_urls=frozenset({"https://guichet.public.lu"}),
            web_search_calls=1,
        )
    assert exc.value.code == "contact_not_in_body"

    llm = FakeLlmAdapter(responses=[generation_result_from_response(broken)])
    result = run_model_pipeline(
        llm,
        system_prompt="prompt",
        runtime_envelope="envelope",
    )
    assert "Commune office" in result.response.body_markdown
    validate_lex_response(
        result.response,
        web_search_source_urls=frozenset({"https://guichet.public.lu"}),
        web_search_calls=1,
    )


def test_pipeline_repairs_unsupported_contact_website() -> None:
    response = make_answer_response()
    contact = response.contacts[0].model_copy(
        update={"website": "https://invented-office.example"}
    )
    broken = response.model_copy(update={"contacts": [contact]})
    allowed = frozenset({"https://guichet.public.lu"})
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(
            broken,
            web_search_source_urls=allowed,
            web_search_calls=1,
        )
    assert exc.value.code == "unsupported_contact_website"

    llm = FakeLlmAdapter(
        responses=[generation_result_from_response(broken, source_urls=allowed)]
    )
    result = run_model_pipeline(
        llm,
        system_prompt="prompt",
        runtime_envelope="envelope",
    )
    assert result.response.contacts[0].website == "https://guichet.public.lu"
    validate_lex_response(
        result.response,
        web_search_source_urls=allowed,
        web_search_calls=1,
    )


def test_pipeline_normalizes_em_dash_in_contact_names() -> None:
    response = make_answer_response()
    contact = response.contacts[0].model_copy(update={"name": "Commune\u2014office"})
    body = response.body_markdown.replace("Commune office", "Commune \u2014 office")
    dashed = response.model_copy(update={"body_markdown": body, "contacts": [contact]})
    llm = FakeLlmAdapter(
        responses=[
            generation_result_from_response(
                dashed,
                source_urls=frozenset({"https://guichet.public.lu"}),
            )
        ]
    )
    result = run_model_pipeline(
        llm,
        system_prompt="prompt",
        runtime_envelope="envelope",
    )
    assert "\u2014" not in result.response.body_markdown
    assert "\u2014" not in result.response.contacts[0].name
    assert result.response.contacts[0].name == "Commune - office"
    validate_lex_response(
        result.response,
        web_search_source_urls=frozenset({"https://guichet.public.lu"}),
        web_search_calls=1,
    )

    response = make_answer_response()
    dashed = response.model_copy(
        update={
            "body_markdown": response.body_markdown.replace(
                "Contact the Commune office",
                "Contact the Commune office\u2015then register",
            )
        }
    )
    llm = FakeLlmAdapter(responses=[generation_result_from_response(dashed)])
    result = run_model_pipeline(
        llm,
        system_prompt="prompt",
        runtime_envelope="envelope",
    )
    assert "\u2015" not in result.response.body_markdown
    validate_lex_response(
        result.response,
        web_search_source_urls=frozenset({"https://guichet.public.lu"}),
        web_search_calls=1,
    )


def test_pipeline_retries_once_when_answer_lacks_search() -> None:
    bad = generation_result_from_response(
        make_answer_response(),
        source_urls=frozenset(),
        web_search_calls=0,
    )
    good = generation_result_from_response(make_answer_response())
    llm = FakeLlmAdapter(responses=[bad, good])

    result = run_model_pipeline(
        llm,
        system_prompt="prompt",
        runtime_envelope="envelope",
    )

    assert result.web_search_calls == 1
    assert llm.calls[1]["force_web_search"] is True


def test_pipeline_coerces_after_second_failure() -> None:
    bad = generation_result_from_response(
        make_answer_response(),
        source_urls=frozenset(),
        web_search_calls=0,
    )
    llm = FakeLlmAdapter(responses=[bad, bad])

    result = run_model_pipeline(
        llm,
        system_prompt="prompt",
        runtime_envelope="envelope",
    )

    assert result.response.action == "clarify"
    assert result.response.body_markdown.strip().endswith("Lex.")
    assert "Commune" in result.response.body_markdown or "commune" in (
        result.response.body_markdown.casefold()
    )


def test_pipeline_rejects_unrecoverable_recommendation_only_reply() -> None:
    response = make_answer_response(
        body_markdown="We recommend Commune office for families [1].\n\nLex."
    )
    bad = generation_result_from_response(response)
    llm = FakeLlmAdapter(responses=[bad, bad])

    with pytest.raises(ModelPipelineFailure) as exc:
        run_model_pipeline(
            llm,
            system_prompt="prompt",
            runtime_envelope="envelope",
        )

    assert exc.value.code == "empty_body"
    assert exc.value.attempt_count == 2


def test_pipeline_strips_rejected_recommendation_and_preserves_supported_guidance() -> (
    None
):
    base = make_answer_response()
    src_gov = base.sources[0]
    src_commercial = base.sources[0].model_copy(
        update={
            "id": 2,
            "title": "Acme Funeral Services",
            "publisher": "Acme",
            "url": "https://acme-funerals.example/services",
        }
    )
    contact_gov = base.contacts[0]
    contact_commercial = base.contacts[0].model_copy(
        update={
            "id": 2,
            "name": "Acme Funeral Home",
            "kind": "funeral_provider",
            "website": "https://acme-funerals.example/services",
            "commercial": True,
            "source_id": 2,
        }
    )
    mixed = base.model_copy(
        update={
            "body_markdown": (
                "Register the death at the Commune office within 24 hours [1]. "
                "We recommend Acme Funeral Home as the best funeral provider [2].\n\n"
                "Request certified copies of the death certificate for banks [1].\n\n"
                "Lex."
            ),
            "sources": [src_gov, src_commercial],
            "contacts": [contact_gov, contact_commercial],
        }
    )
    allowed = frozenset(
        {
            "https://guichet.public.lu",
            "https://acme-funerals.example/services",
        }
    )
    bad = generation_result_from_response(mixed, source_urls=allowed)
    llm = FakeLlmAdapter(responses=[bad, bad])

    result = run_model_pipeline(
        llm,
        system_prompt="prompt",
        runtime_envelope="envelope",
    )

    assert result.response.action == "answer"
    assert result.response.research_status == "adequate"
    assert "recommend" not in result.response.body_markdown.casefold()
    assert "Acme Funeral Home" not in result.response.body_markdown
    assert "Commune office" in result.response.body_markdown
    assert "certified copies" in result.response.body_markdown
    assert [s.url for s in result.response.sources] == ["https://guichet.public.lu"]
    assert [c.name for c in result.response.contacts] == ["Commune office"]
    validate_lex_response(
        result.response,
        web_search_source_urls=allowed,
        web_search_calls=1,
    )


def test_pipeline_preserves_insufficient_research_status_when_grounded() -> None:
    response = make_answer_response(research_status="insufficient")
    llm = FakeLlmAdapter(responses=[generation_result_from_response(response)] * 2)
    result = run_model_pipeline(
        llm,
        system_prompt="prompt",
        runtime_envelope="envelope",
    )

    assert llm.calls[1]["force_web_search"] is True
    assert result.response.action == "answer"
    assert result.response.research_status == "insufficient"
    assert result.response.sources
    validate_lex_response(
        result.response,
        web_search_source_urls=result.web_search_source_urls,
        web_search_calls=result.web_search_calls,
        allow_insufficient_answer=True,
    )


def test_pipeline_demotes_unsourced_insufficient_answer_to_clarify() -> None:
    response = make_answer_response(
        research_status="insufficient",
        body_markdown="Which municipality was the person living in?\n\nLex.",
        sources=[],
        contacts=[],
    )
    bad = generation_result_from_response(
        response,
        source_urls=frozenset(),
        web_search_calls=0,
    )
    llm = FakeLlmAdapter(responses=[bad, bad])

    result = run_model_pipeline(
        llm,
        system_prompt="prompt",
        runtime_envelope="envelope",
    )

    assert result.response.action == "clarify"
    assert result.response.research_status == "not_needed"
    assert result.response.sources == []
    assert result.response.contacts == []
    validate_lex_response(
        result.response,
        web_search_source_urls=result.web_search_source_urls,
        web_search_calls=result.web_search_calls,
    )


def test_pipeline_does_not_duplicate_crlf_signoff() -> None:
    response = make_answer_response(
        body_markdown=(
            "Contact the Commune office for registration [1].\r\n\r\nLex.\r\n"
        )
    )
    result = run_model_pipeline(
        FakeLlmAdapter(responses=[generation_result_from_response(response)]),
        system_prompt="prompt",
        runtime_envelope="envelope",
    )

    assert result.response.body_markdown.count("Lex.") == 1
    assert "\r" not in result.response.body_markdown


def test_pipeline_fails_after_unusable_generate(
    caplog: pytest.LogCaptureFixture,
) -> None:
    llm = FakeLlmAdapter(default_error=ValueError("missing_structured_output"))

    with (
        caplog.at_level(logging.WARNING),
        pytest.raises(ModelPipelineFailure) as exc,
    ):
        run_model_pipeline(
            llm,
            system_prompt="prompt",
            runtime_envelope="envelope",
        )

    assert exc.value.code == "missing_structured_output"
    assert exc.value.attempt_count == 1
    assert len(llm.calls) == 1
    assert "lex_generate_unusable" in caplog.text
    assert "ValueError" in caplog.text


def test_pipeline_does_not_swallow_provider_outage() -> None:
    class _Upstream(RuntimeError):
        status_code = 503

    llm = FakeLlmAdapter(default_error=_Upstream("unavailable"))

    with pytest.raises(_Upstream):
        run_model_pipeline(
            llm,
            system_prompt="prompt",
            runtime_envelope="envelope",
        )


def test_clarify_without_search_passes_pipeline() -> None:
    llm = fake_llm_for_responses(make_clarify_response())
    result = run_model_pipeline(
        llm,
        system_prompt="prompt",
        runtime_envelope="envelope",
    )
    assert result.response.action == "clarify"
    assert result.web_search_calls == 0


def test_provider_neutrality_rejected() -> None:
    response = make_answer_response(
        body_markdown="We recommend Commune office for families [1].\n\nLex."
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(
            response,
            web_search_source_urls=generation_result_from_response(
                response
            ).web_search_source_urls,
            web_search_calls=1,
        )
    assert exc.value.code == "provider_not_neutral"


def test_pipeline_strips_inline_backticks_and_upgrades_root_citations() -> None:
    assert (
        match_search_url(
            "https://guichet.public.lu/?lang=de",
            [
                "https://guichet.public.lu/?lang=de",
                "https://guichet.public.lu/fr/citoyens/famille/deces.html",
            ],
        )
        == "https://guichet.public.lu/?lang=de"
    )
    assert (
        match_search_url(
            "https://sub.guichet.public.lu/",
            [
                "https://sub.guichet.public.lu/",
                "https://guichet.public.lu/fr/citoyens/famille/deces.html",
            ],
        )
        == "https://sub.guichet.public.lu/"
    )
    assert (
        match_search_url(
            "https://guichet.public.lu/",
            [
                "http://guichet.public.lu/fr/citoyens/famille/deces.html",
                "https://guichet.public.lu/fr/citoyens/famille/deces.html",
            ],
        )
        == "https://guichet.public.lu/fr/citoyens/famille/deces.html"
    )
    assert not same_site_host("", "guichet.public.lu")
    assert normalize_source_url("mailto:lex@clarvia.org") == "mailto:lex@clarvia.org"
    assert (
        normalize_source_url("https://guichet.public.lu:8443/fr/")
        == "https://guichet.public.lu:8443/fr"
    )
    assert normalize_source_url_set({"https://guichet.public.lu/fr/"}) == frozenset(
        {"https://guichet.public.lu/fr"}
    )
    assert url_compare_key("https://guichet.public.lu/fr/") == "guichet.public.lu|/fr|"
    assert match_search_url("", ["https://guichet.public.lu/"]) is None
    assert (
        match_search_url("ftp://guichet.public.lu/", ["https://guichet.public.lu/"])
        is None
    )
    assert match_search_url("https:///path", ["https://guichet.public.lu/"]) is None
    assert (
        match_search_url(
            "https://other.example/page",
            ["https://guichet.public.lu/fr/citoyens/famille/deces.html"],
        )
        is None
    )
    assert (
        match_search_url(
            "https://guichet.public.lu/fr/citoyens/old.html",
            [
                "https://guichet.public.lu/de/buerger/deces.html",
                "https://guichet.public.lu/fr/citoyens/deces.html",
            ],
        )
        == "https://guichet.public.lu/fr/citoyens/deces.html"
    )

    assert (
        match_search_url(
            "https://guichet.public.lu/",
            ["https://guichet.public.lu/fr/citoyens/famille/deces.html"],
        )
        == "https://guichet.public.lu/fr/citoyens/famille/deces.html"
    )
    assert (
        match_search_url(
            "https://guichet.public.lu/",
            [
                "https://guichet.public.lu/",
                "https://guichet.public.lu/fr/a.html",
                "https://guichet.public.lu/fr/b.html",
            ],
        )
        == "https://guichet.public.lu/"
    )
    assert (
        match_search_url(
            "https://guichet.public.lu/fr/a.html",
            ["https://guichet.public.lu/fr/a.html"],
        )
        == "https://guichet.public.lu/fr/a.html"
    )

    response = make_answer_response(
        body_markdown="Contact the `Commune office` using form `E104` [1].\n\nLex."
    )
    llm = FakeLlmAdapter(
        responses=[
            generation_result_from_response(
                response,
                source_urls=frozenset(
                    {"https://guichet.public.lu/fr/citoyens/famille/deces.html"}
                ),
            )
        ]
    )
    result = run_model_pipeline(
        llm,
        system_prompt="prompt",
        runtime_envelope="envelope",
    )
    assert "`" not in result.response.body_markdown
    assert "form E104" in result.response.body_markdown
    assert (
        result.response.sources[0].url
        == "https://guichet.public.lu/fr/citoyens/famille/deces.html"
    )


def test_pipeline_deduplicates_alias_sources_and_repairs_email_typos() -> None:
    assert source_dedup_key("https://justice.gov.uk/a/b") != source_dedup_key(
        "https://justice.uk/a/b"
    )
    assert source_dedup_key("https://guichet.public.lu") == source_dedup_key(
        "https://guichet.public.lu/"
    )
    assert (
        repair_email_domain_typos(
            "info@counseling.co.uk", ["https://counseling.gov.uk/"]
        )
        == "info@counseling.co.uk"
    )
    assert (
        match_search_url(
            "https://doh.gov.ph/permits",
            ["https://djrmh.doh.gov.ph/images/COVID-19/DM2020-0067.pdf"],
        )
        is None
    )
    assert (
        match_search_url(
            "https://doh.gov.ph/",
            ["https://djrmh.doh.gov.ph/images/COVID-19/DM2020-0067.pdf"],
        )
        is None
    )
    assert (
        match_search_url(
            "https://guichet.public.lu/",
            ["https://www.guichet.public.lu/"],
        )
        == "https://www.guichet.public.lu/"
    )

    base = make_answer_response()
    src1 = base.sources[0].model_copy(
        update={
            "id": 1,
            "url": "https://service-public.fr/particuliers/vosdroits/F16507",
        }
    )
    src2 = base.sources[0].model_copy(
        update={
            "id": 2,
            "url": "https://www.service-public.gouv.fr/particuliers/vosdroits/F16507",
        }
    )
    contact = base.contacts[0].model_copy(
        update={
            "source_id": 2,
            "website": "https://federation-fnf.fr/mentions-legales",
            "email": "contact@federation-nf.fr",
            "note": "Email contact@federation-nf.fr for directory support.",
        }
    )
    dup_and_typo = base.model_copy(
        update={
            "body_markdown": (
                "Contact the Commune office at contact@federation-nf.fr [1][2].\n\nLex."
            ),
            "sources": [src1, src2],
            "contacts": [contact],
        }
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(dup_and_typo)
    assert exc.value.code == "duplicate_source_url"

    typo_only = dup_and_typo.model_copy(
        update={
            "body_markdown": (
                "Contact the Commune office at contact@federation-nf.fr [1].\n\nLex."
            ),
            "sources": [src1],
            "contacts": [contact.model_copy(update={"source_id": 1})],
        }
    )
    with pytest.raises(LexValidationError) as exc2:
        validate_lex_response(typo_only)
    assert exc2.value.code == "contact_email_domain_typo"

    allowed = frozenset(
        {
            "https://service-public.fr/particuliers/vosdroits/F16507",
            "https://www.service-public.gouv.fr/particuliers/vosdroits/F16507",
            "https://federation-fnf.fr/mentions-legales",
        }
    )
    llm = FakeLlmAdapter(
        responses=[generation_result_from_response(dup_and_typo, source_urls=allowed)]
    )
    result = run_model_pipeline(
        llm,
        system_prompt="prompt",
        runtime_envelope="envelope",
    )
    assert len(result.response.sources) == 1
    assert "[2]" not in result.response.body_markdown
    assert "[1][1]" not in result.response.body_markdown
    assert "contact@federation-fnf.fr" in result.response.body_markdown
    assert "contact@federation-fnf.fr" in result.response.contacts[0].note
    assert result.response.contacts[0].email == "contact@federation-fnf.fr"
    validate_lex_response(
        result.response,
        web_search_source_urls=allowed,
        web_search_calls=1,
    )
    assert (
        result.response.sources[0].url
        == "https://service-public.fr/particuliers/vosdroits/F16507"
    )


def test_pipeline_reconciles_contacts_and_strips_redundant_parentheticals() -> None:
    assert not same_site_host("blog.registrocivil.org.br", "registrocivil.org.br")
    assert (
        match_search_url(
            "https://blog.registrocivil.org.br/post",
            ["https://blog.registrocivil.org.br/post"],
        )
        is None
    )
    assert (
        match_search_url(
            "https://registrocivil.org.br/portal",
            [
                "https://blog.registrocivil.org.br/portal",
                "https://www.registrocivil.org.br/portal",
            ],
        )
        == "https://www.registrocivil.org.br/portal"
    )

    base = make_answer_response()
    src1 = base.sources[0].model_copy(
        update={"id": 1, "url": "https://www.exteriores.gob.es/es/Servicios"}
    )
    src2 = base.sources[0].model_copy(
        update={"id": 2, "url": "https://www.notar.at/informationen"}
    )
    contact1 = base.contacts[0].model_copy(
        update={
            "id": 1,
            "name": "Ministerio de Asuntos Exteriores, Unión Europea y Cooperación",
            "source_id": 1,
            "website": "https://www.exteriores.gob.es/es/Servicios",
        }
    )
    contact2 = base.contacts[0].model_copy(
        update={
            "id": 2,
            "name": "Österreichische Notariatskammer",
            "source_id": 2,
            "website": "https://www.notar.at/informationen",
        }
    )
    raw = base.model_copy(
        update={
            "body_markdown": (
                "Contact the Ministerio de Asuntos Exteriores [1]. "
                "See die österreichische Notariatskammer "
                "(Österreichische Notariatskammer) "
                "and ulusal sosyal güvenlik kurumu (Sosyal Güvenlik Kurumu) "
                "or Instituto da Segurança Social (Segurança Social).\n\nLex."
            ),
            "sources": [src1, src2],
            "contacts": [contact1, contact2],
        }
    )
    with pytest.raises(LexValidationError) as exc:
        validate_lex_response(raw)
    assert exc.value.code == "uncited_source"

    allowed = frozenset(
        {
            "https://www.exteriores.gob.es/es/Servicios",
            "https://www.notar.at/informationen",
        }
    )
    llm = FakeLlmAdapter(
        responses=[generation_result_from_response(raw, source_urls=allowed)]
    )
    result = run_model_pipeline(
        llm,
        system_prompt="prompt",
        runtime_envelope="envelope",
    )
    body = result.response.body_markdown
    assert "Organisations and contacts" not in body
    assert "(Österreichische Notariatskammer)" not in body
    assert "die Österreichische Notariatskammer" in body
    assert "ulusal Sosyal Güvenlik Kurumu" in body
    assert "(Segurança Social)" not in body
    assert "Instituto da Segurança Social" in body
    assert "[2]" in body
    assert result.response.contacts[0].name == "Ministerio de Asuntos Exteriores"
    validate_lex_response(
        result.response,
        web_search_source_urls=allowed,
        web_search_calls=1,
    )

    # Non-redundant parentheticals are preserved, diacritic-folded contact
    # prefixes reconcile, and uncited non-contact sources get cited before Lex.
    src3 = base.sources[0].model_copy(
        update={"id": 3, "url": "https://www.justiz.gv.at/service"}
    )
    contact_diacritic = contact1.model_copy(
        update={
            "id": 1,
            "name": "Ministério da Justiça, Direção-Geral",
            "source_id": 1,
        }
    )
    contact_missing = contact2.model_copy(
        update={
            "id": 2,
            "name": "Portal Gov",
            "source_id": 2,
        }
    )
    raw2 = base.model_copy(
        update={
            "body_markdown": ("Contact the Ministerio da Justica (MJ) [1].\n\nLex."),
            "sources": [src1, src2, src3],
            "contacts": [contact_diacritic, contact_missing],
        }
    )
    allowed2 = frozenset(
        {
            "https://www.exteriores.gob.es/es/Servicios",
            "https://www.notar.at/informationen",
            "https://www.justiz.gv.at/service",
        }
    )
    res2 = run_model_pipeline(
        FakeLlmAdapter(
            responses=[generation_result_from_response(raw2, source_urls=allowed2)]
        ),
        system_prompt="prompt",
        runtime_envelope="envelope",
    )
    assert "(MJ)" in res2.response.body_markdown
    assert res2.response.contacts[0].name == "Ministerio da Justica"
    assert "Portal Gov" in res2.response.body_markdown
    assert "[2]" in res2.response.body_markdown
    assert "[3]" in res2.response.body_markdown
    validate_lex_response(
        res2.response,
        web_search_source_urls=allowed2,
        web_search_calls=1,
    )


def test_pipeline_retries_on_language_mismatch_and_recovers() -> None:
    class RecordingLlm(FakeLlmAdapter):
        def __init__(self, responses: list[LlmGenerationResult]) -> None:
            super().__init__(responses=responses)
            self.envelopes: list[str] = []

        def generate(
            self,
            *,
            system_prompt: str,
            runtime_envelope: str,
            force_web_search: bool = False,
        ) -> LlmGenerationResult:
            self.envelopes.append(runtime_envelope)
            return super().generate(
                system_prompt=system_prompt,
                runtime_envelope=runtime_envelope,
                force_web_search=force_web_search,
            )

    drifted = generation_result_from_response(
        make_answer_response(
            language="es",
            body_markdown=(
                "Para registrar el fallecimiento en el extranjero debe acudir al "
                "registro civil correspondiente [1].\n\nLex."
            ),
        )
    )
    recovered = generation_result_from_response(
        make_answer_response(
            language="en",
            body_markdown=(
                "To register the death abroad you should contact the Commune "
                "office with the required documents [1].\n\nLex."
            ),
        )
    )
    llm = RecordingLlm(responses=[drifted, recovered])
    envelope = (
        "<SYSTEM_CONTROLLED_CONTEXT>\n"
        "expected_reply_language: en\n"
        "</SYSTEM_CONTROLLED_CONTEXT>\n\n"
        "<LATEST_USER_MESSAGE>\nWhat steps should I take?\n</LATEST_USER_MESSAGE>"
    )

    result = run_model_pipeline(
        llm,
        system_prompt="prompt",
        runtime_envelope=envelope,
        expected_language="en",
    )

    assert len(llm.calls) == 2
    assert llm.calls[1]["force_web_search"] is False
    assert "language_correction_required:" in llm.envelopes[1]
    assert "'es' instead of 'en'" in llm.envelopes[1]
    assert result.response.language == "en"


def test_pipeline_keeps_sourced_answer_on_double_language_mismatch() -> None:
    drifted = generation_result_from_response(
        make_answer_response(
            language="es",
            body_markdown=(
                "Debe solicitar el certificado oficial de defunción ante la "
                "oficina consular [1].\n\nLex."
            ),
        )
    )
    llm = FakeLlmAdapter(responses=[drifted, drifted])

    result = run_model_pipeline(
        llm,
        system_prompt="prompt",
        runtime_envelope="envelope",
        expected_language="en",
    )

    assert len(llm.calls) == 2
    assert result.response.action == "answer"
    assert result.response.research_status == "adequate"
    assert len(result.response.sources) == 1


def test_processor_retries_spanish_drift_on_english_cross_border_inquiry(
    synthetic_prompt: str,
) -> None:
    drifted = generation_result_from_response(
        make_answer_response(
            language="es",
            body_markdown=(
                "Debe solicitar el certificado de defunción ante el consulado "
                "para iniciar los trámites [1].\n\nLex."
            ),
        )
    )
    recovered = generation_result_from_response(
        make_answer_response(
            language="en",
            body_markdown=(
                "You should request the death certificate from the Commune "
                "office and prepare apostilled copies for use abroad [1].\n\nLex."
            ),
        )
    )
    clock = FakeClock()
    gmail = InMemoryGmail()
    state = InMemoryMessageState(clock=clock)
    llm = FakeLlmAdapter(responses=[drifted, recovered])
    parsed = ParsedMessage(
        message_id="m-us-mx",
        thread_id="t-us-mx",
        from_address="family@example.com",
        reply_to=None,
        to_addresses=("family@example.com",),
        cc_addresses=(),
        subject="Question from clarvia.org",
        body_text=(
            "My relative died in Mexico City last week and her spouse lives in "
            "Chicago. What paperwork do we need in Mexico and the United States?"
        ),
        return_path="family@example.com",
        delivery_channel="web",
        ask_locale="en",
    )
    gmail.seed_parsed_message(parsed)
    state.create_record(
        new_queued_record(
            message_key="m-us-mx",
            thread_id="t-us-mx",
            now=clock.now(),
        )
    )
    processor = Processor(
        settings=build_settings(
            processing_enabled=True,
            processing_mode="public",
            hmac_secret="lang-e2e-secret",
            prompt_path=synthetic_prompt,
        ),
        state=state,
        gmail=gmail,
        rate_limit=InMemoryRateLimit(),
        daily_usage=InMemoryDailyUsage(),
        llm=llm,
        clock=clock,
        worker_id_factory=lambda: "worker-lang-1",
    )

    outcome = processor.run(gmail_message_id="m-us-mx")

    assert outcome.status == PROCESS_STATUS_SENT
    assert len(llm.calls) == 2
    assert gmail.last_sent_raw is not None
    loaded = message_from_bytes(base64.urlsafe_b64decode(gmail.last_sent_raw))
    assert loaded["X-Lex-Locale"] == "en"
    plain_parts = [
        part.get_payload(decode=True)
        for part in loaded.walk()
        if part.get_content_type() == "text/plain"
    ]
    assert len(plain_parts) == 1
    assert isinstance(plain_parts[0], bytes)
    assert "Sources checked:" in plain_parts[0].decode("utf-8")


def test_pipeline_injects_language_correction_when_search_also_missing() -> None:
    class RecordingLlm(FakeLlmAdapter):
        def __init__(self, responses: list[LlmGenerationResult]) -> None:
            super().__init__(responses=responses)
            self.envelopes: list[str] = []

        def generate(
            self,
            *,
            system_prompt: str,
            runtime_envelope: str,
            force_web_search: bool = False,
        ) -> LlmGenerationResult:
            self.envelopes.append(runtime_envelope)
            return super().generate(
                system_prompt=system_prompt,
                runtime_envelope=runtime_envelope,
                force_web_search=force_web_search,
            )

    unsearched_spanish = generation_result_from_response(
        make_answer_response(
            language="es",
            body_markdown=(
                "Debe solicitar el certificado literal de defunción ante el "
                "registro civil correspondiente [1].\n\nLex."
            ),
        ),
        source_urls=frozenset(),
        web_search_calls=0,
    )
    recovered_english = generation_result_from_response(
        make_answer_response(
            language="en",
            body_markdown=(
                "To register the death abroad you should contact the Commune "
                "office with the required documents [1].\n\nLex."
            ),
        )
    )
    llm = RecordingLlm(responses=[unsearched_spanish, recovered_english])
    envelope = (
        "<SYSTEM_CONTROLLED_CONTEXT>\n"
        "expected_reply_language: en\n"
        "</SYSTEM_CONTROLLED_CONTEXT>\n\n"
        "<LATEST_USER_MESSAGE>\nWhat steps should I take?\n</LATEST_USER_MESSAGE>"
    )

    result = run_model_pipeline(
        llm,
        system_prompt="prompt",
        runtime_envelope=envelope,
        expected_language="en",
    )

    assert len(llm.calls) == 2
    assert llm.calls[1]["force_web_search"] is True
    assert "language_correction_required:" in llm.envelopes[1]
    assert "'es' instead of 'en'" in llm.envelopes[1]
    assert result.response.language == "en"


def test_pipeline_sends_validation_retry_instruction_and_recovers() -> None:
    class RecordingLlm(FakeLlmAdapter):
        def __init__(self, responses: list[LlmGenerationResult]) -> None:
            super().__init__(responses=responses)
            self.envelopes: list[str] = []

        def generate(
            self,
            *,
            system_prompt: str,
            runtime_envelope: str,
            force_web_search: bool = False,
        ) -> LlmGenerationResult:
            self.envelopes.append(runtime_envelope)
            return super().generate(
                system_prompt=system_prompt,
                runtime_envelope=runtime_envelope,
                force_web_search=force_web_search,
            )

    bad_neutrality = generation_result_from_response(
        make_answer_response(
            body_markdown=(
                "Register at the Commune office [1]. "
                "We recommend Acme Funeral Home [1].\n\nLex."
            )
        )
    )
    fixed = generation_result_from_response(
        make_answer_response(
            body_markdown="Register at the Commune office [1].\n\nLex."
        )
    )
    llm = RecordingLlm(responses=[bad_neutrality, fixed])
    envelope = (
        "<SYSTEM_CONTROLLED_CONTEXT>\n"
        "expected_reply_language: en\n"
        "</SYSTEM_CONTROLLED_CONTEXT>\n\n"
        "<LATEST_USER_MESSAGE>\nWhat steps?\n</LATEST_USER_MESSAGE>"
    )

    result = run_model_pipeline(
        llm,
        system_prompt="prompt",
        runtime_envelope=envelope,
        expected_language="en",
    )

    assert len(llm.calls) == 2
    assert "validation_correction_required:" in llm.envelopes[1]
    assert "never recommend" in llm.envelopes[1]
    assert result.response.action == "answer"
    assert "recommend" not in result.response.body_markdown.casefold()


def test_pipeline_strips_html_code_fence_and_footer_preserving_answer() -> None:
    dirty = generation_result_from_response(
        make_answer_response(
            body_markdown=(
                "Contact the Commune office to register the death [1].\n\n"
                "<script>alert(1)</script><div>Extra markup</div>\n"
                "```text\nsample\n```\n"
                "This is not legal advice.\n"
                "Consider making a donation today.\n\n"
                "Lex."
            )
        )
    )
    llm = FakeLlmAdapter(responses=[dirty, dirty])

    result = run_model_pipeline(
        llm,
        system_prompt="prompt",
        runtime_envelope="envelope",
    )

    body = result.response.body_markdown
    assert result.response.action == "answer"
    assert "<script" not in body
    assert "<div>" not in body
    assert "```" not in body
    assert "legal advice" not in body.casefold()
    assert "donation" not in body.casefold()
    assert "Commune office" in body
    assert len(result.response.sources) == 1
    validate_lex_response(
        result.response,
        web_search_source_urls=result.web_search_source_urls,
        web_search_calls=result.web_search_calls,
    )


def _decode_sent_parts(raw_b64: str) -> tuple[str, str]:
    loaded = message_from_bytes(base64.urlsafe_b64decode(raw_b64))
    plain = ""
    html_part = ""
    for part in loaded.walk():
        content_type = part.get_content_type()
        payload = part.get_payload(decode=True)
        if not isinstance(payload, bytes):
            continue
        if content_type == "text/plain":
            plain = payload.decode("utf-8")
        elif content_type == "text/html":
            html_part = payload.decode("utf-8")
    return plain, html_part


def test_processor_fallback_email_text_and_html_remove_recommendation_keep_sources(
    synthetic_prompt: str,
) -> None:
    base = make_answer_response()
    src_gov = base.sources[0]
    src_commercial = base.sources[0].model_copy(
        update={
            "id": 2,
            "title": "Acme Funeral Services",
            "publisher": "Acme",
            "url": "https://acme-funerals.example/services",
        }
    )
    contact_gov = base.contacts[0]
    contact_commercial = base.contacts[0].model_copy(
        update={
            "id": 2,
            "name": "Acme Funeral Home",
            "kind": "funeral_provider",
            "website": "https://acme-funerals.example/services",
            "commercial": True,
            "source_id": 2,
        }
    )
    mixed = base.model_copy(
        update={
            "body_markdown": (
                "Contact the Commune office to register the death within 24 hours "
                "[1].\n\n"
                "We recommend Acme Funeral Home as the best funeral provider [2].\n\n"
                "Lex."
            ),
            "sources": [src_gov, src_commercial],
            "contacts": [contact_gov, contact_commercial],
        }
    )
    allowed = frozenset(
        {
            "https://guichet.public.lu",
            "https://acme-funerals.example/services",
        }
    )
    bad = generation_result_from_response(mixed, source_urls=allowed)
    clock = FakeClock()
    gmail = InMemoryGmail()
    state = InMemoryMessageState(clock=clock)
    parsed = ParsedMessage(
        message_id="m-neutral-1",
        thread_id="t-neutral-1",
        from_address="family@example.com",
        reply_to=None,
        to_addresses=("family@example.com",),
        cc_addresses=(),
        subject="Question from clarvia.org",
        body_text="My relative passed away in Luxembourg. What do we do first?",
        return_path="family@example.com",
        delivery_channel="web",
        ask_locale="en",
    )
    gmail.seed_parsed_message(parsed)
    state.create_record(
        new_queued_record(
            message_key="m-neutral-1",
            thread_id="t-neutral-1",
            now=clock.now(),
        )
    )
    processor = Processor(
        settings=build_settings(
            processing_enabled=True,
            processing_mode="public",
            hmac_secret="neutral-e2e-secret",
            prompt_path=synthetic_prompt,
        ),
        state=state,
        gmail=gmail,
        rate_limit=InMemoryRateLimit(),
        daily_usage=InMemoryDailyUsage(),
        llm=FakeLlmAdapter(responses=[bad, bad]),
        clock=clock,
        worker_id_factory=lambda: "worker-neutral-1",
    )

    outcome = processor.run(gmail_message_id="m-neutral-1")

    assert outcome.status == PROCESS_STATUS_SENT
    record = state.get_record("m-neutral-1")
    assert record is not None
    assert record.action is not None
    assert record.action.value == "answer"
    assert gmail.last_sent_raw is not None
    plain, html_part = _decode_sent_parts(gmail.last_sent_raw)

    # Plain-text checks: supported guidance + verified source kept; recommendation gone.
    assert "Commune office" in plain
    assert "Sources checked:" in plain
    assert "Government of Luxembourg, Death registration guide" in plain
    assert "We recommend" not in plain
    assert "Acme Funeral" not in plain
    assert "acme-funerals.example" not in plain

    # HTML checks: clickable link for verified source kept; rejected provider gone.
    assert 'href="https://guichet.public.lu"' in html_part
    assert "Commune office" in html_part
    assert "We recommend" not in html_part
    assert "Acme Funeral" not in html_part
    assert "acme-funerals.example" not in html_part


def test_processor_fallback_email_text_and_html_for_insufficient_grounded_answer(
    synthetic_prompt: str,
) -> None:
    partial = make_answer_response(
        research_status="insufficient",
        body_markdown=(
            "Register the death at the Commune office [1]. "
            "Local cemetery fee schedules could not be confirmed online; ask the "
            "Commune office directly to confirm current charges.\n\nLex."
        ),
    )
    gen = generation_result_from_response(partial)
    clock = FakeClock()
    gmail = InMemoryGmail()
    state = InMemoryMessageState(clock=clock)
    parsed = ParsedMessage(
        message_id="m-insuff-1",
        thread_id="t-insuff-1",
        from_address="family@example.com",
        reply_to=None,
        to_addresses=("family@example.com",),
        cc_addresses=(),
        subject="Question from clarvia.org",
        body_text=(
            "How do we register a death in Luxembourg and what are cemetery fees?"
        ),
        return_path="family@example.com",
        delivery_channel="web",
        ask_locale="en",
    )
    gmail.seed_parsed_message(parsed)
    state.create_record(
        new_queued_record(
            message_key="m-insuff-1",
            thread_id="t-insuff-1",
            now=clock.now(),
        )
    )
    processor = Processor(
        settings=build_settings(
            processing_enabled=True,
            processing_mode="public",
            hmac_secret="insuff-e2e-secret",
            prompt_path=synthetic_prompt,
        ),
        state=state,
        gmail=gmail,
        rate_limit=InMemoryRateLimit(),
        daily_usage=InMemoryDailyUsage(),
        llm=FakeLlmAdapter(responses=[gen, gen]),
        clock=clock,
        worker_id_factory=lambda: "worker-insuff-1",
    )

    outcome = processor.run(gmail_message_id="m-insuff-1")

    assert outcome.status == PROCESS_STATUS_SENT
    record = state.get_record("m-insuff-1")
    assert record is not None
    assert record.action is not None
    assert record.action.value == "answer"
    assert gmail.last_sent_raw is not None
    plain, html_part = _decode_sent_parts(gmail.last_sent_raw)
    assert "Commune office" in plain
    assert "Sources checked:" in plain
    assert "could not be confirmed online" in plain
    assert 'href="https://guichet.public.lu"' in html_part
    assert "could not be confirmed online" in html_part


def test_processor_unrecoverable_recommendation_fails_closed_to_safe_template(
    synthetic_prompt: str,
) -> None:
    only_rec = generation_result_from_response(
        make_answer_response(
            body_markdown="We recommend Commune office for families [1].\n\nLex."
        )
    )
    clock = FakeClock()
    gmail = InMemoryGmail()
    state = InMemoryMessageState(clock=clock)
    parsed = ParsedMessage(
        message_id="m-rec-only",
        thread_id="t-rec-only",
        from_address="family@example.com",
        reply_to=None,
        to_addresses=("family@example.com",),
        cc_addresses=(),
        subject="Question from clarvia.org",
        body_text="Which funeral home should I choose in Luxembourg?",
        return_path="family@example.com",
        delivery_channel="web",
        ask_locale="en",
    )
    gmail.seed_parsed_message(parsed)
    state.create_record(
        new_queued_record(
            message_key="m-rec-only",
            thread_id="t-rec-only",
            now=clock.now(),
        )
    )
    processor = Processor(
        settings=build_settings(
            processing_enabled=True,
            processing_mode="public",
            hmac_secret="rec-only-secret",
            prompt_path=synthetic_prompt,
        ),
        state=state,
        gmail=gmail,
        rate_limit=InMemoryRateLimit(),
        daily_usage=InMemoryDailyUsage(),
        llm=FakeLlmAdapter(responses=[only_rec, only_rec]),
        clock=clock,
        worker_id_factory=lambda: "worker-rec-only",
    )

    processor.run(gmail_message_id="m-rec-only")

    assert gmail.last_sent_raw is not None
    plain, html_part = _decode_sent_parts(gmail.last_sent_raw)
    assert "We recommend" not in plain
    assert "We recommend" not in html_part
    assert "Commune office" not in plain
    assert "Commune office" not in html_part


def test_pipeline_abbreviations_and_list_leadin_strip_recommendations() -> None:
    base = make_answer_response()
    src_gov = base.sources[0]
    src_commercial = base.sources[0].model_copy(
        update={
            "id": 2,
            "title": "Acme Funeral Services",
            "publisher": "Acme",
            "url": "https://acme-funerals.example/services",
        }
    )
    contact_gov = base.contacts[0]
    contact_commercial = base.contacts[0].model_copy(
        update={
            "id": 2,
            "name": "Acme Funeral Home",
            "kind": "funeral_provider",
            "website": "https://acme-funerals.example/services",
            "commercial": True,
            "source_id": 2,
        }
    )
    allowed = frozenset(
        {
            "https://guichet.public.lu",
            "https://acme-funerals.example/services",
        }
    )

    mixed_cases = [
        (
            "Register at the Commune office [1]. "
            "We recommend e.g. Acme Funeral Home for repatriation [2].\n\nLex."
        ),
        (
            "Register at the Commune office [1]. "
            "We recommend St. Joseph Funeral Home for repatriation [2].\n\nLex."
        ),
        (
            "Register at the Commune office [1]. "
            "We recommend Pompes Funebres S.A. for repatriation [2].\n\nLex."
        ),
        (
            "Register at the Commune office [1]. "
            "We recommend these providers: 1. Acme Funeral Home [2].\n\nLex."
        ),
        (
            "Register at **Commune office [1].** "
            "We recommend Acme Funeral Home Inc. for repatriation [2].\n\nLex."
        ),
        (
            "Register at the Commune office [1].\n\n"
            "We recommend the following providers:\n"
            "- Acme Funeral Home [2]\n\n"
            "Lex."
        ),
    ]
    for body in mixed_cases:
        mixed = base.model_copy(
            update={
                "body_markdown": body,
                "sources": [src_gov, src_commercial],
                "contacts": [contact_gov, contact_commercial],
            }
        )
        gen = generation_result_from_response(mixed, source_urls=allowed)
        result = run_model_pipeline(
            FakeLlmAdapter(responses=[gen, gen]),
            system_prompt="prompt",
            runtime_envelope="envelope",
        )
        assert result.response.action == "answer"
        assert "recommend" not in result.response.body_markdown.casefold()
        assert "acme" not in result.response.body_markdown.casefold()
        assert "joseph" not in result.response.body_markdown.casefold()
        assert "for repatriation" not in result.response.body_markdown.casefold()
        assert [s.url for s in result.response.sources] == ["https://guichet.public.lu"]
        assert [c.name for c in result.response.contacts] == ["Commune office"]

    # Legal disclaimer with abbreviation Art. 77 drops cleanly without mangled tail.
    art_case = make_answer_response(
        body_markdown=(
            "Register at the Commune office [1]. "
            "This is not legal advice under Art. 77 of the Civil Code.\n\nLex."
        )
    )
    art_gen = generation_result_from_response(art_case)
    art_res = run_model_pipeline(
        FakeLlmAdapter(responses=[art_gen, art_gen]),
        system_prompt="prompt",
        runtime_envelope="envelope",
    )
    assert "77 of the Civil Code" not in art_res.response.body_markdown
    assert "Commune office" in art_res.response.body_markdown

    # Recommendation-only with abbreviation Inc. fails closed.
    rec_only = generation_result_from_response(
        make_answer_response(
            body_markdown=(
                "We recommend Acme Funeral Home Inc. for repatriation [1].\n\nLex."
            )
        )
    )
    with pytest.raises(ModelPipelineFailure) as exc:
        run_model_pipeline(
            FakeLlmAdapter(responses=[rec_only, rec_only]),
            system_prompt="prompt",
            runtime_envelope="envelope",
        )
    assert exc.value.code == "empty_body"


def test_pipeline_trailing_disclaimer_after_lex_fails_closed_not_blank_email() -> None:
    trailing = generation_result_from_response(
        make_answer_response(
            body_markdown=(
                "We recommend Acme Funeral Home [1].\n\n"
                "Lex.\n\n"
                "This is not legal advice."
            )
        )
    )
    with pytest.raises(ModelPipelineFailure) as exc:
        run_model_pipeline(
            FakeLlmAdapter(responses=[trailing, trailing]),
            system_prompt="prompt",
            runtime_envelope="envelope",
        )
    assert exc.value.code == "empty_body"


def test_pipeline_strips_unclosed_fences_and_preserves_parent_heading() -> None:
    body = (
        "## Main Section\n\n"
        "### Registration\n"
        "Register at the Commune office [1].\n\n"
        "### Code example\n"
        "```json\n"
        '{"internal_debug": true}\n\n'
        "Lex."
    )
    gen = generation_result_from_response(make_answer_response(body_markdown=body))
    result = run_model_pipeline(
        FakeLlmAdapter(responses=[gen, gen]),
        system_prompt="prompt",
        runtime_envelope="envelope",
    )
    out = result.response.body_markdown
    assert "## Main Section" in out
    assert "### Registration" in out
    assert "### Code example" not in out
    assert "internal_debug" not in out
    assert "Commune office" in out


def test_pipeline_language_drift_with_insufficient_stays_consistent() -> None:
    drifted_insuff = generation_result_from_response(
        make_answer_response(
            language="es",
            research_status="insufficient",
            body_markdown=(
                "Debe solicitar el certificado oficial de defunción ante la "
                "oficina consular [1].\n\nLex."
            ),
        )
    )
    result = run_model_pipeline(
        FakeLlmAdapter(responses=[drifted_insuff, drifted_insuff]),
        system_prompt="prompt",
        runtime_envelope="envelope",
        expected_language="en",
    )
    assert result.response.action == "answer"
    assert result.response.research_status == "insufficient"
    assert len(result.response.sources) == 1
