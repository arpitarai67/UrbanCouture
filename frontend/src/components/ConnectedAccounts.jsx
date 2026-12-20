import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { deleteApiData, postApiData } from "../api/apiservice";
import { apiList } from "../api/apiList";
import { oauthMessages } from "../utils/oauthMessages";

export default function ConnectedAccounts() {
    const { user, setUser } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const [busy, setBusy] = useState(false);

    const disconnect = async () => {
        if (!window.confirm("Disconnect Google? You'll log in with your password instead.")) return;
        setBusy(true);
        try {
            const res = await deleteApiData(apiList.disconnectGoogle);
            setUser(res.user);
            toast.success("Google disconnected");
        } catch (err) {
            toast.error(err.message); // the 409 lockout message
        } finally {
            setBusy(false);
        }
    };

    // Result of the round trip to Google
    useEffect(() => {
        const error = searchParams.get("error");
        const linked = searchParams.get("linked");
        if (!error && !linked) return;

        if (linked) toast.success("Google account connected", { id: "oauth-result" });
        else toast.error(oauthMessages[error] || "Something went wrong.", { id: "oauth-result" });

        setSearchParams({}, { replace: true });
    }, [searchParams, setSearchParams]);

    const googleLinked = user.providers?.includes("google");

    const connect = async () => {
        setBusy(true);
        try {
            await postApiData(apiList.googleLink); // sets the signed link cookie
            window.location.href = `${import.meta.env.VITE_API_BASE_URL}/auth/google?mode=link`;
        } catch (err) {
            toast.error(err.message);
            setBusy(false);
        }
    };

    return (
        <section className="border border-stone-200 p-6">
            <h2 className="text-xs font-medium uppercase tracking-wider text-stone-600">
                Connected accounts
            </h2>
            <div className="mt-4 flex items-center justify-between">
                <div>
                    <p className="text-sm text-stone-900">Google</p>
                    <p className="text-xs text-stone-500">
                        {googleLinked ? "Connected. You can log in with Google." : "Log in faster with your Google account."}
                    </p>
                </div>
                {googleLinked ? (
                    <div className="text-right">
                        <span className="block text-xs uppercase tracking-wider text-green-700">Connected</span>
                        <button
                            onClick={disconnect}
                            disabled={busy || !user.has_password}
                            className="mt-1 text-xs text-stone-500 underline hover:text-stone-900 disabled:cursor-not-allowed disabled:no-underline disabled:opacity-50"
                        >
                            Disconnect
                        </button>
                        {!user.has_password && (
                            <p className="mt-1 text-[11px] text-stone-400">Set a password first</p>
                        )}
                    </div>
                ) : (
                    <button onClick={connect} disabled={busy} className="...existing classes...">
                        {busy ? "Redirecting..." : "Connect"}
                    </button>
                )}
            </div>
        </section>
    );
}