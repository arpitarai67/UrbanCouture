import GoogleButton from "./components/GoogleButton";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { postApiData } from "./api/apiservice";
import { apiList } from "./api/apiList";
import AuthLayout from "./components/AuthLayout";
import FormInput from "./components/FormInput";
import { mapFieldErrors } from "./utils/formErrors";
import toast from "react-hot-toast";

export default function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({ full_name: "", email: "", password: "", confirmPassword: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.password !== form.confirmPassword) {
      setFieldErrors({ confirmPassword: "Passwords do not match" });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const { full_name, email, password } = form;
      await postApiData(apiList.register, { full_name, email, password });
      toast.success("Account created. Please log in.");
      navigate("/login", { replace: true });
    } catch (err) {
      if (err.errors) {
        // Validation problem: show inline under the inputs
        setFieldErrors(mapFieldErrors(err.errors));
      } else {
        // "Email already registered", server down, network error
        toast.error(err.message);
      }
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      image="/images/auth/loginImage.webp"
      imageAlt="Two friends walking and laughing in colorful outfits"
      title="Create your account"
      subtitle="Join us and start your style journey."
      footer={
        <div className="mt-2">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-stone-900 underline">
            Log in
          </Link>
        </div>
      }
    >

      <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
        <FormInput label="Full name" id="full_name" autoComplete="name"
          value={form.full_name} onChange={handleChange} error={fieldErrors.full_name} />
        <FormInput label="Email" id="email" type="email" autoComplete="email"
          value={form.email} onChange={handleChange} error={fieldErrors.email} />
        <FormInput label="Password" id="password" type="password" autoComplete="new-password"
          value={form.password} onChange={handleChange} error={fieldErrors.password} />
        <FormInput label="Confirm password" id="confirmPassword" type="password" autoComplete="new-password"
          value={form.confirmPassword} onChange={handleChange} error={fieldErrors.confirmPassword} />

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-stone-900 py-3 text-sm font-semibold tracking-wide text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Creating account..." : "Create account"}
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