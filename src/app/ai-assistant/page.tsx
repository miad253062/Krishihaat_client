"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Send, Sparkles } from "lucide-react";

import { inputClass } from "@/components/formStyles";

// Same-origin: next.config.ts rewrites /api/v1/* to the API server.
const API_BASE_URL = "";

const QUICK_PROMPTS = [
  "Which fresh crops are available right now?",
  "I need 10 kg of mango",
  "What are the best deals today?",
  "How do I place a pre-order?",
];

const sendButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60";

const chipClass =
  "rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm text-zinc-600 transition-colors hover:border-green-600 hover:text-green-700 disabled:cursor-not-allowed disabled:opacity-60";

type ChatMessage = {
  role: "user" | "assistant";
  text: string;
};

// Asks the server's harvest assistant and returns its reply text.
async function askAssistant(message: string): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/api/v1/ai/harvest-assistant`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });

  const body = await response.json().catch(() => null);
  const reply =
    body?.reply ?? body?.data?.reply ?? body?.message ?? body?.data?.message;

  if (!response.ok || !reply) {
    throw new Error(
      body?.message || "The assistant is unavailable right now. Please try again."
    );
  }

  return reply;
}

export default function AiAssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Keep the newest message visible as the conversation grows.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, loading]);

  const sendQuestion = async (text: string) => {
    const message = text.trim();
    if (!message || loading) return;

    setQuestion("");
    setError(null);
    setMessages((prev) => [...prev, { role: "user", text: message }]);
    setLoading(true);

    try {
      const reply = await askAssistant(message);
      setMessages((prev) => [...prev, { role: "assistant", text: reply }]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendQuestion(question);
  };

  return (
    <section className="bg-zinc-50 px-4 py-10 sm:py-14">
      <div className="mx-auto w-full max-w-3xl">
        <header className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-green-700">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            AI Assistant
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
            Ask your harvest assistant
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-500">
            Questions about fresh crops, prices, pre-orders, or delivery — ask
            away and get an instant answer.
          </p>
        </header>

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => void sendQuestion(prompt)}
              disabled={loading}
              className={chipClass}
            >
              {prompt}
            </button>
          ))}
        </div>

        <div className="mt-6 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
          <div
            ref={listRef}
            className="flex min-h-72 max-h-[60vh] flex-col gap-4 overflow-y-auto p-4 sm:p-6"
          >
            {messages.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <Sparkles className="h-8 w-8 text-green-600" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-zinc-800">
                  Ask me anything about harvests
                </p>
                <p className="mt-1 text-sm text-zinc-500">
                  Pick a suggestion above or type your own question.
                </p>
              </div>
            ) : (
              messages.map((message, index) => (
                <div
                  key={index}
                  className={
                    message.role === "user" ? "flex justify-end" : "flex justify-start"
                  }
                >
                  <div
                    className={
                      message.role === "user"
                        ? "max-w-[85%] rounded-2xl rounded-br-sm bg-green-600 px-4 py-2.5 text-sm leading-relaxed text-white"
                        : "max-w-[85%] whitespace-pre-line rounded-2xl rounded-bl-sm border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm leading-relaxed text-zinc-800"
                    }
                  >
                    {message.text}
                  </div>
                </div>
              ))
            )}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm text-zinc-500">
                  <span className="animate-pulse">Thinking…</span>
                </div>
              </div>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="border-t border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600 sm:px-6"
            >
              {error}
            </p>
          )}

          <form
            onSubmit={handleSubmit}
            className="border-t border-zinc-100 p-4 sm:p-6"
          >
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="e.g. Which fresh crops are available right now?"
                aria-label="Your question"
                className={inputClass}
              />
              <button
                type="submit"
                disabled={loading || !question.trim()}
                className={sendButtonClass}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {loading ? "Asking…" : "Send"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
