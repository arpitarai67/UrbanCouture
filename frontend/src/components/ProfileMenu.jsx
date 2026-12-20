import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

export default function ProfileMenu() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Close the dropdown when clicking anywhere outside it
  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    toast.success("User Logged out");
    navigate("/");
  };

  // Reserve the space so the navbar doesn't jump while /auth/me is loading
  if (loading) return <div className="h-9 w-9" />;

  // Guest: icon is just a link to login
  if (!user) {
    return (
      <Link to="/login" aria-label="Log in" className="rounded-full p-2 hover:bg-stone-100">
        <User size={22} strokeWidth={1.5} />
      </Link>
    );
  }

  // Logged in: icon opens a dropdown
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-label="Account menu"
        aria-expanded={open}
        className="rounded-full p-2 hover:bg-stone-100"
      >
        <User size={22} strokeWidth={1.5} />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-48 border border-stone-200 bg-white py-2 shadow-lg">
          <p className="truncate px-4 py-2 text-sm font-semibold text-stone-900">
            Hi, {user.full_name.split(" ")[0]}
          </p>
          {user.role === "admin" && (
            <Link to="/admin" onClick={() => setOpen(false)}
              className="block px-4 py-2 text-sm text-stone-600 hover:bg-stone-50">Admin dashboard</Link>
          )}
          <Link
            to="/profile"
            onClick={() => setOpen(false)}
            className="block px-4 py-2 text-sm text-stone-600 hover:bg-stone-50"
          >
            My profile
          </Link>
          <button
            onClick={handleLogout}
            className="block w-full px-4 py-2 text-left text-sm text-stone-600 hover:bg-stone-50"
          >
            Log out
          </button>
        </div>
      )}
    </div>
  );
}