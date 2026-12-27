import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import socket from "../socket";

const scripts = new Map();
function load(url) {
  if (!scripts.has(url)) scripts.set(url, new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url;
    script.async = true;
    script.onload = resolve;
    script.onerror = () => { scripts.delete(url); script.remove(); reject(new Error("Provider unavailable")); };
    document.head.appendChild(script);
  }));
  return scripts.get(url);
}

export default function SocialLogin({ onEmailStatus }) {
  const google = useRef(null);
  const navigate = useNavigate();
  const [apple, setApple] = useState(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const target = google.current;
    const failed = () => { if (active) setError("Sign-in unavailable. Retry or use email."); };
    const start = async () => {
      const {data:{clients, nonce, emailSignup}} = await api.get("/auth/social", { signal: controller.signal });
      if (!active) return;
      onEmailStatus?.(emailSignup);
      async function finish(provider, token) {
        if (!active) return;
        setBusy(true);
        try {
          const {data} = await api.post("/auth/social", {provider, token, nonce});
          localStorage.setItem("accessToken", data.accessToken);
          localStorage.setItem("user", JSON.stringify(data.user));
          socket.auth = { token: data.accessToken };
          socket.connect();
          navigate("/chat", {replace:true});
        } catch (err) {
          setError(err.response?.data?.message || "Sign-in failed. Please retry.");
        } finally { setBusy(false); }
      }
      if (clients.google) load("https://accounts.google.com/gsi/client").then(() => {
        if (!active) return;
        const id = window.google.accounts.id;
        id.initialize({client_id: clients.google, nonce, callback: result => finish("google", result.credential)});
        setReady(true);
        id.renderButton(target, {theme:"outline", size:"large", text:"continue_with", width: Math.min(320, target.parentElement.clientWidth)});
      }).catch(failed);
      if (clients.apple) load("https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js").then(() => {
        if (!active) return;
        const state = crypto.randomUUID();
        const auth = window.AppleID.auth;
        auth.init({clientId: clients.apple, scope:"email", redirectURI: location.origin + "/login", state, nonce, usePopup:true});
        setApple(() => async () => {
          setBusy(true);
          try {
            const {authorization} = await auth.signIn();
            if (authorization.state !== state) throw Error("Invalid response");
            await finish("apple", authorization.id_token);
          } catch {
            setError("Apple sign-in was cancelled or could not finish.");
          } finally { setBusy(false); }
        });
      }).catch(failed);
    };
    start().catch(() => { if (active) { onEmailStatus?.(false); failed(); } });
    return () => { active = false; controller.abort(); target.replaceChildren(); };
  }, [navigate, retry, onEmailStatus]);

  return <div className={ready || apple || error ? "mb-5 space-y-3" : ""}>
    <div ref={google} className="flex justify-center" />
    {apple && <button type="button" disabled={busy} onClick={apple}
      className="w-full rounded-lg bg-black text-white py-2.5 font-medium">Sign in with Apple</button>}
    {busy && <p role="status">Signing in…</p>}
    {error && <p role="alert" className="text-sm text-red-700">{error}{" "}
      <button className="underline" type="button" onClick={() => {
        setReady(false); setApple(null); setError(""); setRetry(n => n+1);
      }}>Retry</button></p>}
    {!onEmailStatus && (ready || apple) && <p className="text-center text-sm text-gray-500">or use email</p>}
  </div>;
}
