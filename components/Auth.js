import { useState } from "react";
import { supabase } from "../lib/supabase";

export default function Auth({ onAuth }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignup, setIsSignup] = useState(false);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true); setMsg("");
    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setMsg("Check your email to confirm signup, then log in.");
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        onAuth(data.user);
      }
    } catch (e) { setMsg(e.message); }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px", boxSizing: "border-box" }}>
      <div style={{ maxWidth: "440px", width: "100%" }}>
        <div style={{ background: "#FFFFFF", borderRadius: "24px", padding: "clamp(28px, 6vw, 48px) clamp(20px, 5vw, 40px)", boxShadow: "0 8px 40px rgba(0,0,0,0.1)", boxSizing: "border-box" }}>
          <h2 style={{ fontSize: "clamp(26px, 6vw, 34px)", fontFamily: "'Playfair Display', serif", marginBottom: "8px", textAlign: "center" }}>
            <span style={{ color: "#1a5276" }}>Doc</span>Mate
          </h2>
          <p style={{ fontSize: "clamp(11px, 2.5vw, 13px)", color: "#888", textAlign: "center", marginBottom: "28px", fontFamily: "monospace", letterSpacing: "2px" }}>{isSignup ? "CREATE ACCOUNT" : "LOG IN TO CONTINUE"}</p>
          <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)}
            style={{ width: "100%", padding: "16px 18px", marginBottom: "14px", border: "1.5px solid #EEEEEE", borderRadius: "12px", fontSize: "16px", boxSizing: "border-box", fontFamily: "'Lora', serif", outline: "none" }} />
          <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)}
            style={{ width: "100%", padding: "16px 18px", marginBottom: "20px", border: "1.5px solid #EEEEEE", borderRadius: "12px", fontSize: "16px", boxSizing: "border-box", fontFamily: "'Lora', serif", outline: "none" }} />
          <button onClick={submit} disabled={loading || !email || !password} style={{ width: "100%", background: "#1a5276", color: "#fff", border: "none", borderRadius: "12px", padding: "16px", fontSize: "13px", letterSpacing: "2px", fontFamily: "monospace", cursor: "pointer" }}>
            {loading ? "..." : isSignup ? "SIGN UP" : "LOG IN"}
          </button>
          {msg && <p style={{ fontSize: "13px", color: "#c0392b", marginTop: "14px", textAlign: "center" }}>{msg}</p>}
          <p onClick={() => setIsSignup(!isSignup)} style={{ fontSize: "13px", color: "#1a5276", textAlign: "center", marginTop: "20px", cursor: "pointer" }}>
            {isSignup ? "Already have an account? Log in" : "New here? Create an account"}
          </p>
        </div>
      </div>
    </div>
  );
}