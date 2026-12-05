"use client";

import { useState, useCallback } from "react";

export function useForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const submit = useCallback(
    async (
      url: string,
      data: Record<string, string>,
      onSuccess?: () => void,
      onError?: () => void,
    ) => {
      setStatus("sending");
      setErrorMsg("");
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        if (!res.ok) {
          const r = (await res.json().catch(() => ({}))) as { error?: unknown };
          const msg =
            typeof r.error === "string" && r.error.trim().length > 0
              ? r.error
              : "Something went wrong";
          throw new Error(msg);
        }
        setStatus("sent");
        if (onSuccess) onSuccess();
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : "Something went wrong");
        setStatus("error");
        if (onError) onError();
      }
    },
    [],
  );

  return { status, errorMsg, submit, reset: () => setStatus("idle") };
}
