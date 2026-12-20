import { useState } from "react";
import toast from "react-hot-toast";
import { mapFieldErrors } from "../utils/formErrors";
import FormInput from "./FormInput";

const BLANK = {
  full_name: "", phone: "", line1: "", line2: "",
  city: "", state: "", postal_code: "", is_default: false,
};

// onSubmit(payload) must return a promise. Errors it throws are shown here.
export default function AddressForm({ initial, onSubmit, onCancel, submitLabel = "Save address" }) {
  const editing = Boolean(initial);

  const [form, setForm] = useState(() =>
    initial ? { ...BLANK, ...initial, line2: initial.line2 ?? "" } : BLANK
  );
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setSaving(true);

    // Send only the fields the server accepts (it ignores id, country, etc.)
    const { full_name, phone, line1, line2, city, state, postal_code, is_default } = form;
    const payload = { full_name, phone, line1, line2, city, state, postal_code };
    if (!editing) payload.is_default = is_default;

    try {
      await onSubmit(payload);
    } catch (err) {
      if (err.errors) setErrors(mapFieldErrors(err.errors));
      else toast.error(err.message);
      setSaving(false);
    }
    // On success the parent closes the form, so we don't reset `saving` here
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <FormInput label="Full name" id="full_name" autoComplete="name"
        value={form.full_name} onChange={handleChange} error={errors.full_name} />
      <FormInput label="Mobile number" id="phone" type="tel" inputMode="numeric"
        autoComplete="tel-national" maxLength={10}
        value={form.phone} onChange={handleChange} error={errors.phone} />
      <FormInput label="Address line 1" id="line1" autoComplete="address-line1"
        value={form.line1} onChange={handleChange} error={errors.line1} />
      <FormInput label="Address line 2 (optional)" id="line2" autoComplete="address-line2"
        value={form.line2} onChange={handleChange} error={errors.line2} />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormInput label="City" id="city" autoComplete="address-level2"
          value={form.city} onChange={handleChange} error={errors.city} />
        <FormInput label="State" id="state" autoComplete="address-level1"
          value={form.state} onChange={handleChange} error={errors.state} />
      </div>

      <FormInput label="PIN code" id="postal_code" inputMode="numeric"
        autoComplete="postal-code" maxLength={6}
        value={form.postal_code} onChange={handleChange} error={errors.postal_code} />

      {!editing && (
        <label className="flex items-center gap-2 text-sm text-stone-600">
          <input
            type="checkbox"
            checked={form.is_default}
            onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
            className="h-4 w-4 accent-stone-900"
          />
          Make this my default address
        </label>
      )}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="bg-stone-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Saving..." : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="border border-stone-300 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-stone-700 transition hover:border-stone-900 disabled:opacity-50"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}