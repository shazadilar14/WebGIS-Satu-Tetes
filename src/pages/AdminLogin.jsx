import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

export default function AdminLogin() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (data?.session) nav("/admin", { replace: true });
    })();
  }, [nav]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      if (data?.session) nav("/admin", { replace: true });
    } catch (e2) {
      setErr(e2?.message || "Gagal login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-6">
      <div className="w-full max-w-md">
        <div className="bg-white/5 border border-white/10 rounded-3xl p-10 shadow-2xl backdrop-blur">
          <div className="flex items-center gap-3 mb-8">
            <img
              src="/images/Logo.jpg"
              alt="Logo"
              className="w-12 h-12 rounded-full border border-emerald-400 object-cover"
            />
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-white/60 font-black">
                Satu Tetes
              </p>
              <h1 className="text-2xl font-black tracking-tight italic">
                Admin Panel
              </h1>
            </div>
          </div>

          <h2 className="text-3xl font-black tracking-tighter uppercase italic mb-2">
            Login Admin
          </h2>
          <p className="text-white/60 text-sm mb-8">
            Masuk untuk kelola data mitra, volume, koordinat, dan foto.
          </p>

          {err ? (
            <div className="mb-6 bg-red-500/10 border border-red-500/30 text-red-200 rounded-2xl px-4 py-3 text-sm">
              {err}
            </div>
          ) : null}

          <form onSubmit={onSubmit} className="space-y-5">
            <div>
              <label className="text-xs font-black uppercase tracking-[0.25em] text-white/50">
                Email
              </label>
              <input
                className="mt-2 w-full rounded-2xl bg-white/10 border border-white/10 px-4 py-3 outline-none focus:border-emerald-400"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                placeholder="admin@satutetes.com"
                required
              />
            </div>

            <div>
              <label className="text-xs font-black uppercase tracking-[0.25em] text-white/50">
                Password
              </label>
              <input
                className="mt-2 w-full rounded-2xl bg-white/10 border border-white/10 px-4 py-3 outline-none focus:border-emerald-400"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                placeholder="••••••••"
                required
              />
            </div>

            <button
              disabled={loading}
              className={`w-full rounded-2xl py-4 font-black uppercase tracking-[0.25em] shadow-xl transition active:scale-[0.99]
              ${
                loading
                  ? "bg-emerald-700/60 cursor-not-allowed"
                  : "bg-emerald-600 hover:bg-emerald-500"
              }`}
              type="submit"
            >
              {loading ? "Memproses..." : "Masuk"}
            </button>
          </form>

          <div className="mt-8 text-center text-xs text-white/50">
            <Link to="/" className="hover:text-white underline underline-offset-4">
              ← Kembali ke website
            </Link>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-white/30">
          Pastikan user admin dibuat di Supabase Auth → Users.
        </p>
      </div>
    </div>
  );
}
