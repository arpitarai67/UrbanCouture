import { Navigate, Outlet, useLocation, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function GuestRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const linking = searchParams.get("link") === "google";

  if (user && !linking) {
    const from = location.state?.from;
    const redirectTo = from ? from.pathname + from.search : "/";
    return <Navigate to={redirectTo} replace />;
  }

  // 1. Still asking the server "who am I?" -> decide nothing yet
  if (loading) return <p>Loading...</p>;

  // 2. Already logged in -> this page isn't for them
  if (user) {
    const from = location.state?.from;
    const redirectTo = from ? from.pathname + from.search : "/";
    return <Navigate to={redirectTo} replace />;
  }

  // 3. Not logged in -> show the login/register page
  return <Outlet />;
}