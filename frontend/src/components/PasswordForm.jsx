import { useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { postApiData } from "../api/apiservice";
import { apiList } from "../api/apiList";
import { mapFieldErrors } from "../utils/formErrors";
import FormInput from "./FormInput";

const EMPTY = { current_password: "", new_password: "", confirm: "" };

export default function PasswordForm() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const hasPassword = user.has_password;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.new_password !== form.confirm) {
      setErrors({ confirm: "Passwords do not match" });
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      const payload = { new_password: form.new_password };
      if (hasPassword) payload.current_password = form.current_password;

      const res = await postApiData(apiList.password, payload);
      setUser(res.user); // has_password becomes true for Google-only users
      setForm(EMPTY);
      toast.success(hasPassword ? "Password changed" : "Password set");
    } catch (err) {
      if (err.errors) setErrors(mapFieldErrors(err.errors));
      else toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="border border-stone-200 p-6">
      <h2 className="text-xs font-medium uppercase tracking-wider text-stone-600">
        {hasPassword ? "Change password" : "Set a password"}
      </h2>
      {!hasPassword && (
        <p className="mt-2 text-xs text-stone-500">
          You signed up with Google. Add a password to also log in with your email.
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
        {hasPassword && (
          <FormInput
            label="Current password"
            id="current_password"
            type="password"
            autoComplete="current-password"
            value={form.current_password}
            onChange={handleChange}
            error={errors.current_password}
          />
        )}
        <FormInput
          label="New password"
          id="new_password"
          type="password"
          autoComplete="new-password"
          value={form.new_password}
          onChange={handleChange}
          error={errors.new_password}
        />
        <FormInput
          label="Confirm new password"
          id="confirm"
          type="password"
          autoComplete="new-password"
          value={form.confirm}
          onChange={handleChange}
          error={errors.confirm}
        />
        <button
          type="submit"
          disabled={saving}
          className="bg-stone-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Saving..." : hasPassword ? "Change password" : "Set password"}
        </button>
      </form>
    </section>
  );
}