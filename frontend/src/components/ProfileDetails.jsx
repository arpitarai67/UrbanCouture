import { useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { patchApiData } from "../api/apiservice";
import { apiList } from "../api/apiList";
import { mapFieldErrors } from "../utils/formErrors";
import FormInput from "./FormInput";

export default function ProfileDetails() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user.full_name || "");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const unchanged = name.trim() === (user.full_name || "");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setSaving(true);
    try {
      const res = await patchApiData(apiList.updateProfile, { full_name: name });
      setUser(res.user);
      toast.success("Profile updated");
    } catch (err) {
      if (err.errors) setErrors(mapFieldErrors(err.errors));
      else toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="border border-stone-200 p-6">
      <h2 className="text-xs font-medium uppercase tracking-wider text-stone-600">Account details</h2>
      <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
        <FormInput
          label="Full name"
          id="full_name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.full_name}
        />
        <FormInput label="Email" id="email" value={user.email} disabled readOnly />
        <button
          type="submit"
          disabled={saving || unchanged}
          className="bg-stone-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save changes"}
        </button>
      </form>
    </section>
  );
}