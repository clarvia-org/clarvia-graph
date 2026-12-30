"""Channel-agnostic runtime envelope for the model (blueprint section 15)."""

from __future__ import annotations

from collections.abc import Sequence
from datetime import datetime

from app.domain.models import ConversationMessage, ConversationRole, ParsedMessage
from app.llm.language import normalize_language_code
from app.llm.redact import redact_sensitive_text


def _format_history_message(
    message: ConversationMessage,
    *,
    message_date: datetime | None = None,
) -> str:
    role_label = "USER" if message.role is ConversationRole.USER else "LEX"
    date_attr = ""
    if message_date is not None:
        date_attr = f' date="{message_date.date().isoformat()}"'
    sanitised = redact_sensitive_text(message.text)
    return f'<message role="{role_label}"{date_attr}>\n{sanitised}\n</message>'


def build_runtime_envelope(
    *,
    parsed: ParsedMessage,
    conversation_history: Sequence[ConversationMessage],
    current_date_utc: datetime,
    prompt_version: str,
    delivery_channel: str = "email",
    service_timezone: str = "Europe/Luxembourg",
    expected_language: str | None = None,
) -> str:
    """Build the neutral request envelope supplied to the model."""
    subject = redact_sensitive_text(parsed.subject.strip())
    body = redact_sensitive_text(parsed.body_text.strip())
    normalized_expected = normalize_language_code(expected_language)
    expected_line = (
        f"expected_reply_language: {normalized_expected}\n"
        if normalized_expected is not None
        else ""
    )

    history_lines = [
        _format_history_message(msg, message_date=current_date_utc)
        for msg in conversation_history
    ]
    history_block = "\n\n".join(history_lines)

    return (
        "<SYSTEM_CONTROLLED_CONTEXT>\n"
        f"current_date_utc: {current_date_utc.strftime('%Y-%m-%d')}\n"
        f"service_timezone: {service_timezone}\n"
        f"delivery_channel: {delivery_channel}\n"
        f"prompt_version: {prompt_version}\n"
        f"conversation_id: {parsed.thread_id}\n"
        f"latest_message_id: {parsed.message_id}\n"
        "reply_language: Write the entire body_markdown AND set language to match "
        "the latest user message, even when official sources or websites you read "
        "are in another language. If the user explicitly asked to be replied in a "
        "specific language, use that language instead.\n"
        f"{expected_line}"
        "</SYSTEM_CONTROLLED_CONTEXT>\n\n"
        "<LATEST_USER_MESSAGE>\n"
        "<subject>\n"
        f"{subject}\n"
        "</subject>\n\n"
        "<body>\n"
        f"{body}\n"
        "</body>\n"
        "</LATEST_USER_MESSAGE>\n\n"
        "<CONVERSATION_HISTORY>\n"
        f"{history_block}\n"
        "</CONVERSATION_HISTORY>"
    )


_VALIDATION_RETRY_GUIDANCE: dict[str, str] = {
    "provider_not_neutral": (
        "Previous attempt used non-neutral recommendation or endorsement wording. "
        "Rewrite using strictly neutral, factual phrasing: never recommend, "
        "endorse, rank, or call any provider best, top-rated, or preferred. "
        "Preserve verified steps and citations, and if listing example "
        "organisations state that Clarvia does not endorse, recommend, or rank them."
    ),
    "answer_research_not_adequate": (
        "Previous attempt marked research_status as 'insufficient' for an answer. "
        "Run targeted web search to verify the remaining gap if official guidance "
        "exists. If only part of the question can be verified, keep only "
        "supported, cited guidance, state clearly what remains unconfirmed and "
        "which responsible authority can confirm it, and remove unsupported claims. "
        "Use action 'clarify' only if missing user facts prevent reliable guidance."
    ),
    "raw_html": (
        "Previous attempt included raw HTML in body_markdown. Rewrite using plain "
        "prose, short paragraphs, and simple bullets only, with no HTML tags."
    ),
    "code_fence": (
        "Previous attempt included a Markdown code fence in body_markdown. Rewrite "
        "using plain prose and simple bullets only, with no code fences."
    ),
    "continuation_in_body": (
        "Previous attempt included continuation text inside body_markdown. Remove "
        "it (the host adds it) and keep only the guidance ending with 'Lex.'."
    ),
    "footer_in_body": (
        "Previous attempt included footer text inside body_markdown. Remove it "
        "(the host adds it) and keep only the guidance ending with 'Lex.'."
    ),
    "donation_in_body": (
        "Previous attempt included a donation appeal inside body_markdown. Remove "
        "it (the host adds it) and keep only the guidance ending with 'Lex.'."
    ),
    "disclaimer_in_body": (
        "Previous attempt included a disclaimer inside body_markdown. Remove it "
        "(the host adds it) and keep only the guidance ending with 'Lex.'."
    ),
    "answer_without_search": (
        "Previous attempt answered without completing web search. Run web search "
        "for the relevant jurisdiction and cite exact retrieved official URLs."
    ),
    "answer_without_source": (
        "Previous attempt answered without verified sources. Run web search, "
        "include retrieved official sources, and cite them as [1], [2], etc."
    ),
    "unsupported_source_url": (
        "Previous attempt included a source URL not returned by web search. "
        "Include only exact URLs retrieved in this turn's web search and remove "
        "any claim that lacks search-backed support."
    ),
    "unsupported_contact_website": (
        "Previous attempt included a contact website not returned by web search. "
        "Use only exact websites retrieved in this turn's web search."
    ),
}

_DEFAULT_VALIDATION_RETRY_GUIDANCE = (
    "Previous attempt failed schema or citation validation. Use contiguous "
    "source and contact IDs starting at 1, cite every source as [id], name "
    "every contact verbatim in body_markdown, and end with 'Lex.' on its own line."
)


def _insert_context_instruction(runtime_envelope: str, instruction: str) -> str:
    marker = "</SYSTEM_CONTROLLED_CONTEXT>"
    if marker in runtime_envelope:
        return runtime_envelope.replace(marker, f"{instruction}{marker}", 1)
    separator = "" if not runtime_envelope or runtime_envelope.endswith("\n") else "\n"
    return f"{runtime_envelope}{separator}{instruction}"


def append_language_retry_instruction(
    runtime_envelope: str,
    *,
    expected_language: str,
    observed_language: str,
) -> str:
    """Return a retry envelope reminding the model of the required reply language."""
    expected = normalize_language_code(expected_language) or expected_language.strip()
    observed = normalize_language_code(observed_language) or observed_language.strip()
    instruction = (
        "language_correction_required: Previous attempt used "
        f"'{observed}' instead of '{expected}'. Write the entire body_markdown and "
        f"set language strictly to '{expected}', translating facts from any "
        f"foreign-language sources into '{expected}'.\n"
    )
    return _insert_context_instruction(runtime_envelope, instruction)


def append_validation_retry_instruction(
    runtime_envelope: str,
    *,
    error_code: str,
) -> str:
    """Return a retry envelope explaining the validation failure to correct."""
    guidance = _VALIDATION_RETRY_GUIDANCE.get(
        error_code, _DEFAULT_VALIDATION_RETRY_GUIDANCE
    )
    instruction = f"validation_correction_required: {guidance}\n"
    return _insert_context_instruction(runtime_envelope, instruction)


__all__ = [
    "append_language_retry_instruction",
    "append_validation_retry_instruction",
    "build_runtime_envelope",
]
