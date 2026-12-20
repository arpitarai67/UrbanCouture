import GoogleButton from "./components/GoogleButton";
import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { mapFieldErrors } from "./utils/formErrors";
import AuthLayout from "./components/AuthLayout";
import FormInput from "./components/FormInput";
import toast from "react-hot-toast";
import { useSearchParams } from "react-router-dom";
import { oauthMessages } from "./utils/oauthMessages";

export default function Login() {
  const { user, login } = useAuth();

  const [form, setForm] = useState({ email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const linkIntent = searchParams.get("link") === "google";
  const startedRef = useRef(false);

  useEffect(() => {
    const code = searchParams.get("error");
    if (!code) return;
    toast.error(oauthMessages[code] || "Something went wrong.", { id: "oauth-error" });

    const next = new URLSearchParams(searchParams);
    next.delete("error"); // keep ?link=google
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  // After a successful password login in link mode, continue to Google
  useEffect(() => {
    if (!linkIntent || !user || startedRef.current) return;
    startedRef.current = true;

    const start = async () => {
      try {
        await postApiData(apiList.googleLink); // sets the signed link cookie
        window.location.href = `${import.meta.env.VITE_API_BASE_URL}/auth/google?mode=link`;
      } catch (err) {
        toast.error(err.message);
        startedRef.current = false;
      }
    };
    start();
  }, [linkIntent, user]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setSubmitting(true);

    try {
      const loggedIn = await login(form);
      toast.success(
        linkIntent
          ? "Logged in. Now choose the Google account to connect."
          : `Welcome back, ${loggedIn.full_name.split(" ")[0]}`
      );
    } catch (err) {
      if (err.errors) {
        // Validation problem: show inline under the inputs
        setFieldErrors(mapFieldErrors(err.errors));
      } else {
        // Wrong password, server down, network error: show a toast
        toast.error(err.message);
      }
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      image="/images/auth/loginImage.webp"
      imageAlt="Models wearing the new season's collection"
      title="Welcome back"
      subtitle="Log in to continue shopping."
      footer={
        <div className="mt-2">
          New here?{" "}
          <Link to="/register" className="font-semibold text-stone-900 underline">
            Create an account
          </Link>
        </div>
      }
    >
      {location.state?.registered && (
        <p className="mt-6 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          Account created. You can log in now.
        </p>
      )}

      {linkIntent && (
        <p className="mt-6 bg-stone-100 px-3 py-2 text-sm text-stone-700">
          Log in with your password to connect your Google account.
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
        <FormInput label="Email" id="email" type="email" autoComplete="email"
          value={form.email} onChange={handleChange} error={fieldErrors.email} />
        <FormInput label="Password" id="password" type="password" autoComplete="current-password"
          value={form.password} onChange={handleChange} error={fieldErrors.password} />

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-stone-900 py-3 text-sm font-semibold tracking-wide text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Logging in..." : "Log in"}
        </button>
      </form>

      <div className="my-6 flex items-center gap-4">
        <div className="h-px flex-1 bg-stone-200" />
        <span className="text-xs uppercase tracking-wider text-stone-400">or</span>
        <div className="h-px flex-1 bg-stone-200" />
      </div>
      <GoogleButton />   {/* on Register: <GoogleButton label="Sign up with Google" /> */}
    </AuthLayout>
  );
}