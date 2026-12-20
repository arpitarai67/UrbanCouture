import { useAuth } from "./context/AuthContext";
import ProfileDetails from "./components/ProfileDetails";
import PasswordForm from "./components/PasswordForm";
import ConnectedAccounts from "./components/ConnectedAccounts";
import AddressBook from "./components/AddressBook";

export default function Profile() {
  const { user, logout } = useAuth();

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 lg:px-8">
      <h1 className="font-display text-4xl text-stone-900">
        Hi, {user.full_name?.split(" ")[0]}
      </h1>
      <p className="mt-1 text-sm text-stone-500">{user.email}</p>

      <div className="mt-10 space-y-6">
        <ProfileDetails />
        <AddressBook />
        <PasswordForm />
        <ConnectedAccounts />
      </div>

      <button
        onClick={logout}
        className="mt-10 text-sm uppercase tracking-wider text-stone-500 underline hover:text-stone-900"
      >
        Log out
      </button>
    </div>
  );
}