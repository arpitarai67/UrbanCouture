import { useEffect } from "react";

export default function LoginPromptModal({ message, onLogin, onCancel }) {
  // Escape closes the modal
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onCancel();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4"
      onClick={onCancel} // clicking the dark backdrop cancels
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-prompt-title"
        onClick={(e) => e.stopPropagation()} // clicks inside the box don't reach the backdrop
        className="w-full max-w-sm bg-white p-8 shadow-xl"
      >
        <h2 id="login-prompt-title" className="font-display text-2xl text-stone-900">
          Log in required
        </h2>
        <p className="mt-2 text-sm text-stone-600">{message}</p>

        <div className="mt-8 flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 border border-stone-300 py-3 text-sm font-semibold uppercase tracking-wider text-stone-700 transition hover:border-stone-900"
          >
            Cancel
          </button>
          <button
            autoFocus
            onClick={onLogin}
            className="flex-1 bg-stone-900 py-3 text-sm font-semibold uppercase tracking-wider text-white transition hover:bg-stone-700"
          >
            Log in
          </button>
        </div>
      </div>
    </div>
  );
}