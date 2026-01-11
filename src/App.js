import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  LayersControl,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { supabase } from "./lib/supabaseClient";

/* ======================================================
   CONFIG (SESUIKAN)
====================================================== */
const TABLE_MITRA = "mitra_satu_tetes";
const BUCKET_FOTO = "Foto Mitra Satu Tetes"; // bucket PUBLIC

const CONTACT = {
  brand: "SATU TETES",
  address: "Bandung, Jawa Barat",
  email: "satuteteskontak@email.com",
  whatsappNumber: "6281234567890", // 62xxxx (tanpa +)
  instagramUrl: "https://www.instagram.com/satutetes.id/",
};

/* ======================================================
   UTIL
====================================================== */
const toNumber = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
};

const formatLiters = (val) => {
  const n = Number(val);
  if (!Number.isFinite(n)) return "0";
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(n);
};

const getSupabaseUrl = () => {
  const raw = process.env.REACT_APP_SUPABASE_URL || "";
  return raw.replace(/\/$/, "");
};

const encodePath = (p) =>
  String(p)
    .split("/")
    .map((s) => encodeURIComponent(s))
    .join("/");

const publicStorageUrl = (bucket, path) => {
  const base = getSupabaseUrl();
  if (!base || !bucket || !path) return null;
  return `${base}/storage/v1/object/public/${encodePath(bucket)}/${encodePath(
    path
  )}`;
};

const guessPhotoCandidatesFromName = (name) => {
  const base = (name || "").trim();
  if (!base) return [];
  return [`${base}.jpeg`, `${base}.jpg`, `${base}.png`, `${base}.webp`];
};

const buildGmapsLink = (lat, lng) => {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return "#";
  return `https://www.google.com/maps?q=${lat},${lng}`;
};

const buildWhatsappLink = (number, message) => {
  const n = String(number || "").replace(/[^\d]/g, "");
  const text = encodeURIComponent(message || "");
  return `https://wa.me/${n}?text=${text}`;
};

const buildMailto = ({ to, subject, body }) => {
  const s = encodeURIComponent(subject || "");
  const b = encodeURIComponent(body || "");
  return `mailto:${to}?subject=${s}&body=${b}`;
};

/* ======================================================
   ICON LEAFLET
====================================================== */
const customLogoIcon = new L.Icon({
  iconUrl: "/images/Logo.jpg",
  iconSize: [34, 34],
  iconAnchor: [17, 34],
  popupAnchor: [0, -34],
  className: "rounded-full border-2 border-emerald-500 shadow-lg",
});

/* ======================================================
   SVG ICONS (Footer + Contact)
====================================================== */
function IconPin({ className = "w-5 h-5" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 22s7-5.2 7-12a7 7 0 1 0-14 0c0 6.8 7 12 7 12Z"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  );
}
function IconMail({ className = "w-5 h-5" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 6h16v12H4V6Z" stroke="currentColor" strokeWidth="2" />
      <path d="m4 7 8 6 8-6" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
function IconWhatsapp({ className = "w-5 h-5" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M20 11.5a8 8 0 1 1-14.9 4.2L4 20l4.5-1.1A8 8 0 0 1 20 11.5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M9.3 9.4c.2-.5.4-.6.8-.6h.6c.2 0 .5.1.6.4l.7 1.7c.1.2.1.5 0 .7l-.4.5c-.1.2-.2.4 0 .6.5.9 1.3 1.6 2.2 2.1.2.1.4.1.6 0l.6-.4c.2-.1.5-.1.7 0l1.7.7c.3.1.4.4.4.6v.6c0 .4-.1.6-.6.8-.8.3-2.3.3-4.5-1-2.1-1.2-3.6-3.3-3.9-4.1-.3-.8-.3-1.4 0-2.2Z"
        fill="currentColor"
        opacity="0.85"
      />
    </svg>
  );
}
function IconInstagram({ className = "w-5 h-5" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Z"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M17.5 6.5h.01"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
function IconMenu({ className = "w-6 h-6" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 7h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M4 12h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/* ======================================================
   FOTO (Supabase Storage PUBLIC)
====================================================== */
function MitraPhoto({ mitraName, photoPath, className }) {
  const [idx, setIdx] = useState(0);

  const candidates = useMemo(() => {
    if (photoPath) return [photoPath];
    return guessPhotoCandidatesFromName(mitraName);
  }, [mitraName, photoPath]);

  const current = candidates[idx];
  const src = current ? publicStorageUrl(BUCKET_FOTO, current) : null;

  if (!src || idx >= candidates.length) {
    return (
      <div className={`${className} flex items-center justify-center bg-slate-100 text-slate-400 text-xs font-black`}>
        Foto belum tersedia
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`foto ${mitraName || "mitra"}`}
      className={className}
      loading="lazy"
      onError={() => setIdx((v) => v + 1)}
    />
  );
}

/* ======================================================
   POPUP RINGKAS (marker)
====================================================== */
function MiniMarkerPopup({ p, onDetail }) {
  const lat = toNumber(p.lat);
  const lng = toNumber(p.lng);

  return (
    <div className="p-3 w-[260px]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-black uppercase tracking-widest text-emerald-600">Mitra</p>
          <h4 className="font-black text-slate-800 leading-tight mt-1 truncate">{p.name}</h4>
        </div>
        <div className="shrink-0 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-black text-[11px]">
          {formatLiters(p.amount)} L
        </div>
      </div>

      <div className="mt-3 text-[11px] text-slate-500">
        <div className="flex justify-between">
          <span className="font-bold">Koordinat</span>
          <span className="font-mono">
            {Number.isFinite(lat) && Number.isFinite(lng) ? `${lat.toFixed(6)}, ${lng.toFixed(6)}` : "-"}
          </span>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDetail?.();
          }}
          className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] uppercase tracking-widest transition active:scale-[0.99]"
          type="button"
        >
          Lihat Detail
        </button>

        <a
          href={buildGmapsLink(lat, lng)}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-black text-[11px] uppercase tracking-widest transition text-center"
        >
          Rute
        </a>
      </div>
    </div>
  );
}

/* ======================================================
   ADMIN LOGIN MODAL
====================================================== */
function AdminLoginModal({ open, onClose, onSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  if (!open) return null;

  const doLogin = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      onSuccess?.(data);
      onClose?.();
    } catch (ex) {
      setErr(ex?.message || "Login gagal");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[99999] bg-black/50 backdrop-blur-sm flex items-center justify-center px-4">
      <div className="w-full max-w-lg rounded-[2rem] bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="p-6 bg-gradient-to-b from-emerald-50 to-white border-b border-slate-100">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-black uppercase tracking-widest text-emerald-700">Admin Area</p>
              <h3 className="text-2xl font-black text-slate-900 mt-1">Login Admin</h3>
              <p className="text-slate-500 text-sm mt-2">Masuk menggunakan Supabase Auth.</p>
            </div>
            <button
              onClick={onClose}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-black"
              type="button"
              title="Tutup"
            >
              ✕
            </button>
          </div>
        </div>

        <form onSubmit={doLogin} className="p-6 grid gap-4">
          {err && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold">
              {err}
            </div>
          )}

          <div>
            <label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Email</label>
            <input
              className="mt-2 w-full p-4 rounded-2xl border border-slate-200 bg-white outline-none focus:ring-4 focus:ring-emerald-100 font-bold"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@email.com"
              type="email"
              required
            />
          </div>

          <div>
            <label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Password</label>
            <input
              className="mt-2 w-full p-4 rounded-2xl border border-slate-200 bg-white outline-none focus:ring-4 focus:ring-emerald-100 font-bold"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              type="password"
              required
            />
          </div>

          <button
            disabled={loading}
            className="mt-2 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-widest transition disabled:opacity-60"
            type="submit"
          >
            {loading ? "Memproses..." : "Masuk"}
          </button>
        </form>
      </div>
    </div>
  );
}

/* ======================================================
   ADMIN PANEL
====================================================== */
function AdminPanel({ onBack, onRefreshViewer }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [form, setForm] = useState({
    mitra: "",
    kuantitas_l: "",
    latitude: "",
    longitude: "",
    alamat: "",
  });
  const [photoFile, setPhotoFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const safeSelect = async () => {
    const first = await supabase.from(TABLE_MITRA).select("*").order("no", { ascending: true });
    if (!first.error) return first;

    const m = String(first.error?.message || "").toLowerCase();
    if (m.includes("column") && m.includes("no")) {
      return await supabase.from(TABLE_MITRA).select("*");
    }
    return first;
  };

  const load = async () => {
    setErr("");
    setMsg("");
    setLoading(true);
    try {
      const { data, error } = await safeSelect();
      if (error) throw error;

      const mapped = (data || []).map((r) => ({
        id: r.id,
        no: r.no,
        mitra: r.mitra ?? r.nama ?? r.name,
        kuantitas_l: r.kuantitas_l ?? r.amount ?? r.volume,
        latitude: r.latitude ?? r.lat,
        longitude: r.longitude ?? r.lng,
        alamat: r.alamat ?? r.address ?? "",
        foto_path: r.foto_path ?? r.photo_path ?? null,
      }));

      setRows(mapped);
    } catch (ex) {
      setErr(ex?.message || "Gagal memuat data admin");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const uploadPhotoIfAny = async (mitraName) => {
    if (!photoFile) return { foto_path: null };

    const ext = (photoFile.name.split(".").pop() || "jpeg").toLowerCase();
    const cleanName = (mitraName || "mitra").trim();
    const fileName = `${cleanName}.${ext}`;

    const { error: upErr } = await supabase.storage
      .from(BUCKET_FOTO)
      .upload(fileName, photoFile, { upsert: true, contentType: photoFile.type });

    if (upErr) throw upErr;
    return { foto_path: fileName };
  };

  const save = async (e) => {
    e.preventDefault();
    setErr("");
    setMsg("");
    setSaving(true);

    try {
      const mitraName = form.mitra.trim();
      if (!mitraName) throw new Error("Nama mitra wajib diisi.");

      const payloadBase = {
        mitra: mitraName,
        kuantitas_l: Number(form.kuantitas_l),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        alamat: form.alamat?.trim() || null,
      };

      if (!Number.isFinite(payloadBase.kuantitas_l) || !Number.isFinite(payloadBase.latitude) || !Number.isFinite(payloadBase.longitude)) {
        throw new Error("Kuantitas/Latitude/Longitude harus angka valid.");
      }

      const up = await uploadPhotoIfAny(mitraName);

      let insertPayload = { ...payloadBase, ...up };
      let insertRes = await supabase.from(TABLE_MITRA).insert([insertPayload]).select("*");

      if (insertRes.error) {
        insertPayload = payloadBase;
        insertRes = await supabase.from(TABLE_MITRA).insert([insertPayload]).select("*");
        if (insertRes.error) throw insertRes.error;
      }

      setMsg("✅ Data berhasil ditambahkan.");
      setForm({ mitra: "", kuantitas_l: "", latitude: "", longitude: "", alamat: "" });
      setPhotoFile(null);

      await load();
      onRefreshViewer?.();
    } catch (ex) {
      setErr(ex?.message || "Gagal menyimpan data");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="pt-28 pb-20 px-6 max-w-7xl mx-auto min-h-screen">
      <div className="flex items-start justify-between gap-6 flex-col md:flex-row">
        <div>
          <p className="text-[11px] font-black uppercase tracking-widest text-emerald-700">Admin Panel</p>
          <h2 className="text-4xl font-black text-slate-900 mt-2 tracking-tighter">Kelola Data Mitra</h2>
          <p className="text-slate-500 mt-2 max-w-2xl">Tambah titik mitra (lat/lng), kuantitas, alamat, dan upload foto.</p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={load}
            className="px-5 py-3 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 font-black uppercase tracking-widest text-[11px]"
            type="button"
          >
            Refresh
          </button>
          <button
            onClick={onBack}
            className="px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-widest text-[11px]"
            type="button"
          >
            Kembali
          </button>
        </div>
      </div>

      <div className="mt-10 grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2">
          <div className="rounded-[2rem] bg-white border border-slate-200 shadow-xl overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-gradient-to-b from-emerald-50 to-white">
              <h3 className="text-xl font-black text-slate-900">Tambah Mitra</h3>
              <p className="text-slate-500 text-sm mt-2">Foto akan disimpan sebagai <b>Nama Mitra.ext</b></p>
            </div>

            <form onSubmit={save} className="p-6 grid gap-4">
              {err && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold">
                  {err}
                </div>
              )}
              {msg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold">
                  {msg}
                </div>
              )}

              <div>
                <label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Nama Mitra</label>
                <input
                  className="mt-2 w-full p-4 rounded-2xl border border-slate-200 outline-none focus:ring-4 focus:ring-emerald-100 font-bold"
                  value={form.mitra}
                  onChange={(e) => setForm((s) => ({ ...s, mitra: e.target.value }))}
                  placeholder="Contoh: Universitas Widyatama"
                  required
                />
              </div>

              <div>
                <label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Alamat Penjemputan (opsional)</label>
                <input
                  className="mt-2 w-full p-4 rounded-2xl border border-slate-200 outline-none focus:ring-4 focus:ring-emerald-100 font-bold"
                  value={form.alamat}
                  onChange={(e) => setForm((s) => ({ ...s, alamat: e.target.value }))}
                  placeholder="Jl. Contoh No. 12, Bandung"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Kuantitas (L)</label>
                  <input
                    className="mt-2 w-full p-4 rounded-2xl border border-slate-200 outline-none focus:ring-4 focus:ring-emerald-100 font-bold"
                    value={form.kuantitas_l}
                    onChange={(e) => setForm((s) => ({ ...s, kuantitas_l: e.target.value }))}
                    placeholder="105"
                    type="number"
                    step="any"
                    required
                  />
                </div>

                <div>
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Foto (opsional)</label>
                  <input
                    className="mt-2 w-full p-3 rounded-2xl border border-slate-200 bg-white outline-none font-bold text-sm"
                    type="file"
                    accept="image/*"
                    onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Latitude</label>
                  <input
                    className="mt-2 w-full p-4 rounded-2xl border border-slate-200 outline-none focus:ring-4 focus:ring-emerald-100 font-mono font-bold"
                    value={form.latitude}
                    onChange={(e) => setForm((s) => ({ ...s, latitude: e.target.value }))}
                    placeholder="-6.9132"
                    type="number"
                    step="any"
                    required
                  />
                </div>
                <div>
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Longitude</label>
                  <input
                    className="mt-2 w-full p-4 rounded-2xl border border-slate-200 outline-none focus:ring-4 focus:ring-emerald-100 font-mono font-bold"
                    value={form.longitude}
                    onChange={(e) => setForm((s) => ({ ...s, longitude: e.target.value }))}
                    placeholder="107.6098"
                    type="number"
                    step="any"
                    required
                  />
                </div>
              </div>

              <button
                disabled={saving}
                className="mt-2 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-widest transition disabled:opacity-60"
                type="submit"
              >
                {saving ? "Menyimpan..." : "Simpan Data"}
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-3">
          <div className="rounded-[2rem] bg-white border border-slate-200 shadow-xl overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white">
              <h3 className="text-xl font-black text-slate-900">Data Mitra</h3>
              <p className="text-slate-500 text-sm mt-1">Total: <b>{rows.length}</b> titik</p>
            </div>

            <div className="overflow-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-900 text-white uppercase text-[10px] font-black tracking-widest">
                  <tr>
                    <th className="p-4">No</th>
                    <th className="p-4">Mitra</th>
                    <th className="p-4 text-right">Liter</th>
                    <th className="p-4">Lat</th>
                    <th className="p-4">Lng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm font-bold">
                  {loading ? (
                    <tr>
                      <td className="p-6 text-slate-500" colSpan={5}>Memuat...</td>
                    </tr>
                  ) : rows.length ? (
                    rows.map((r) => (
                      <tr key={r.id} className="hover:bg-emerald-50/40 transition">
                        <td className="p-4 text-slate-500 font-black">{r.no ?? "-"}</td>
                        <td className="p-4">{r.mitra}</td>
                        <td className="p-4 text-right font-black text-emerald-700">{formatLiters(r.kuantitas_l)}</td>
                        <td className="p-4 font-mono text-[12px]">
                          {Number.isFinite(Number(r.latitude)) ? Number(r.latitude).toFixed(6) : r.latitude}
                        </td>
                        <td className="p-4 font-mono text-[12px]">
                          {Number.isFinite(Number(r.longitude)) ? Number(r.longitude).toFixed(6) : r.longitude}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="p-6 text-slate-500" colSpan={5}>Belum ada data.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {err && (
              <div className="p-4 text-red-700 bg-red-50 border-t border-red-200 font-bold">
                {err}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ======================================================
   MAIN APP
====================================================== */
export default function App() {
  const [view, setView] = useState("main"); // main | stats | detail | admin
  const [adminModal, setAdminModal] = useState(false);
  const [adminSession, setAdminSession] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [mitraPoints, setMitraPoints] = useState([]);
  const [mitraLoading, setMitraLoading] = useState(true);
  const [mitraErr, setMitraErr] = useState("");

  const [selectedMitra, setSelectedMitra] = useState(null);

  const articleSliderRef = useRef(null);

  const projects = [
    {
      title: "Minyak Jelantah Bikin anak anak bahagia",
      desc: "Kisah di balik sukses nya satu tetes.",
      tags: ["HTML", "CSS", "Javascript", "AOS"],
      img: "/images/proyek1.jpg",
    },
    {
      title: "Company Profile",
      desc: "Website profesional untuk perusahaan logistik dengan tampilan responsif.",
      tags: ["HTML", "CSS", "Javascript", "AOS", "Swiper"],
      img: "/images/proyek2.jpg",
    },
    {
      title: "Web Pernikahan 2.0",
      desc: "Undangan digital interaktif dengan fitur konfirmasi kehadiran (RSVP).",
      tags: ["Vite", "ReactJS", "TailwindCSS", "AOS"],
      img: "/images/proyek3.jpg",
    },
    {
      title: "Minyak Jelantah Bikin anak anak bahagia",
      desc: "Kisah di balik sukses nya satu tetes.",
      tags: ["HTML", "CSS", "Javascript", "AOS"],
      img: "/images/proyek1.jpg",
    },
    {
      title: "Web Pernikahan 2.0",
      desc: "Undangan digital interaktif dengan fitur konfirmasi kehadiran (RSVP).",
      tags: ["Vite", "ReactJS", "TailwindCSS", "AOS"],
      img: "/images/proyek3.jpg",
    },
    {
      title: "Company Profile",
      desc: "Website profesional untuk perusahaan logistik dengan tampilan responsif.",
      tags: ["HTML", "CSS", "Javascript", "AOS", "Swiper"],
      img: "/images/proyek2.jpg",
    },
  ];

  const slideLeft = () => articleSliderRef.current?.scrollBy({ left: -350, behavior: "smooth" });
  const slideRight = () => articleSliderRef.current?.scrollBy({ left: 350, behavior: "smooth" });

  useEffect(() => {
    const slider = articleSliderRef.current;
    if (!slider) return;

    const interval = setInterval(() => {
      if (slider.scrollLeft + slider.clientWidth >= slider.scrollWidth - 10) {
        slider.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        slider.scrollBy({ left: 350, behavior: "smooth" });
      }
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const GlobalStyles = () => (
    <style>{`
      .leaflet-container { cursor: grab; }
      .leaflet-dragging .leaflet-container { cursor: grabbing; }

      .leaflet-popup.st-popup .leaflet-popup-content-wrapper{
        border-radius:18px;
        padding:0;
        overflow:hidden;
        box-shadow:0 18px 50px rgba(0,0,0,.25);
      }
      .leaflet-popup.st-popup .leaflet-popup-content{ margin:0; }
      .leaflet-popup.st-popup .leaflet-popup-tip{
        box-shadow:0 18px 40px rgba(0,0,0,.18);
      }
      .leaflet-control-layers{
        border-radius:16px !important;
        overflow:hidden;
      }
    `}</style>
  );

  /* =========================
     HELPER NAV (biar klik menu bisa pindah section walau view beda)
  ========================= */
  const goToSection = (id) => {
    setMobileOpen(false);
    if (view !== "main") {
      setView("main");
      setTimeout(() => {
        const el = document.querySelector(id);
        el?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }, 80);
    } else {
      const el = document.querySelector(id);
      el?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    }
  };

  /* =========================
     ADMIN SESSION
  ========================= */
  useEffect(() => {
    let mounted = true;

    (async () => {
      const { data } = await supabase.auth.getSession();
      if (mounted) setAdminSession(data?.session || null);
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setAdminSession(session || null);
    });

    return () => {
      mounted = false;
      sub?.subscription?.unsubscribe?.();
    };
  }, []);

  /* =========================
     LOAD MITRA POINTS (SUPABASE)
  ========================= */
  const safeSelectViewer = async () => {
    const first = await supabase.from(TABLE_MITRA).select("*").order("no", { ascending: true });
    if (!first.error) return first;

    const m = String(first.error?.message || "").toLowerCase();
    if (m.includes("column") && m.includes("no")) return await supabase.from(TABLE_MITRA).select("*");
    return first;
  };

  const loadViewerPoints = async () => {
    setMitraErr("");
    setMitraLoading(true);
    try {
      const { data, error } = await safeSelectViewer();
      if (error) throw error;

      const mapped = (data || [])
        .map((r) => {
          const lat = toNumber(r.latitude ?? r.lat);
          const lng = toNumber(r.longitude ?? r.lng);
          return {
            id: r.id ?? r.no ?? `${r.mitra}-${lat}-${lng}`,
            name: r.mitra ?? r.nama ?? r.name ?? "-",
            amount: r.kuantitas_l ?? r.volume ?? r.amount ?? 0,
            lat,
            lng,
            alamat: r.alamat ?? r.address ?? r.lokasi ?? "",
            photoPath: r.foto_path ?? r.photo_path ?? null,
          };
        })
        .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));

      setMitraPoints(mapped);
    } catch (ex) {
      console.error(ex);
      setMitraErr(ex?.message || "Gagal mengambil data titik dari Supabase");
    } finally {
      setMitraLoading(false);
    }
  };

  useEffect(() => {
    loadViewerPoints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mapCenter = useMemo(() => {
    if (!mitraPoints.length) return [-6.9147, 107.6098];
    const avgLat = mitraPoints.reduce((s, p) => s + p.lat, 0) / mitraPoints.length;
    const avgLng = mitraPoints.reduce((s, p) => s + p.lng, 0) / mitraPoints.length;
    return [avgLat, avgLng];
  }, [mitraPoints]);

  /* =========================
     STATS
  ========================= */
  const leaderboardData = useMemo(() => {
    return [...mitraPoints]
      .sort((a, b) => Number(b.amount) - Number(a.amount))
      .filter((p) => Number(p.amount) >= 0);
  }, [mitraPoints]);

  const topAmount = leaderboardData[0]?.amount ? Number(leaderboardData[0].amount) : 0;

  const totalLiters = useMemo(() => {
    return mitraPoints.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  }, [mitraPoints]);

  const openDetail = (p) => {
    setSelectedMitra(p);
    setView("detail");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /* =========================
     ADMIN NAV
  ========================= */
  const openAdmin = () => {
    if (adminSession) setView("admin");
    else setAdminModal(true);
  };

  const logoutAdmin = async () => {
    await supabase.auth.signOut();
    setView("main");
  };

  /* ======================================================
     DETAIL FULL SCREEN
  ======================================================= */
  const DetailFullScreen = ({ p }) => {
    if (!p) return null;

    const lat = toNumber(p.lat);
    const lng = toNumber(p.lng);

    return (
      <section className="pt-28 pb-20 px-6 min-h-screen bg-slate-50">
        <div className="max-w-6xl mx-auto">
          <button
            onClick={() => setView("stats")}
            className="text-emerald-700 font-black uppercase tracking-widest text-xs hover:opacity-80"
            type="button"
          >
            ← Kembali
          </button>

          <div className="mt-8 bg-white rounded-[2.5rem] shadow-2xl border border-slate-200 overflow-hidden">
            <div className="grid md:grid-cols-2">
              <div className="p-6 md:p-8">
                <MitraPhoto
                  mitraName={p.name}
                  photoPath={p.photoPath || null}
                  className="w-full h-[420px] md:h-[520px] object-cover rounded-[2rem] border border-slate-200"
                />
              </div>

              <div className="p-6 md:p-10 flex flex-col justify-center">
                <p className="text-[11px] font-black uppercase tracking-widest text-emerald-700">
                  Informasi Kontributor
                </p>

                <h2 className="mt-4 text-4xl md:text-5xl font-black text-slate-900 uppercase leading-[1.05]">
                  {p.name}
                </h2>

                <div className="mt-8">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Alamat Penjemputan
                  </p>
                  <p className="mt-2 font-bold text-slate-700">
                    {p.alamat || "Belum ada alamat detail di database."}
                  </p>
                </div>

                <div className="mt-8">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Volume Terkumpul
                  </p>
                  <div className="mt-2 flex items-end gap-3">
                    <p className="text-6xl font-black text-emerald-700 leading-none">
                      {formatLiters(p.amount)}
                    </p>
                    <p className="text-sm font-black text-emerald-700 pb-2">
                      LITER
                    </p>
                  </div>
                </div>

                <div className="mt-6 text-xs text-slate-500 font-bold">
                  Koordinat:{" "}
                  <span className="font-mono">
                    {Number.isFinite(lat) && Number.isFinite(lng)
                      ? `${lat.toFixed(6)}, ${lng.toFixed(6)}`
                      : "-"}
                  </span>
                </div>

                <div className="mt-10 grid grid-cols-2 gap-3">
                  <a
                    href={buildGmapsLink(lat, lng)}
                    target="_blank"
                    rel="noreferrer"
                    className="py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-widest transition text-center"
                  >
                    Rute Google Maps
                  </a>

                  <a
                    href={buildWhatsappLink(
                      CONTACT.whatsappNumber,
                      `Halo Satu Tetes, saya ingin info detail terkait mitra: ${p.name} (Volume: ${formatLiters(
                        p.amount
                      )} L).`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="py-4 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-900 font-black text-xs uppercase tracking-widest transition text-center"
                  >
                    Hubungi WA
                  </a>
                </div>
              </div>
            </div>
          </div>

          <p className="mt-6 text-xs text-slate-500 italic">
            Foto otomatis dari Supabase Storage (bucket: <b>{BUCKET_FOTO}</b>).
          </p>
        </div>
      </section>
    );
  };

  /* ======================================================
     STATS PAGE
  ======================================================= */
  const StatsPage = () => {
    return (
      <section className="pt-28 pb-20 px-6 min-h-screen bg-slate-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-5xl md:text-6xl font-black text-emerald-900 text-center italic tracking-tighter">
            STATISTIK KONTRIBUTOR
          </h2>

          <div className="mt-10 grid md:grid-cols-3 gap-4">
            <div className="rounded-3xl bg-white border border-slate-200 shadow-sm p-6">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Total Volume
              </p>
              <p className="mt-2 text-3xl font-black text-emerald-700">
                {formatLiters(totalLiters)} <span className="text-base">L</span>
              </p>
            </div>
            <div className="rounded-3xl bg-white border border-slate-200 shadow-sm p-6">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Jumlah Mitra
              </p>
              <p className="mt-2 text-3xl font-black text-slate-900">
                {mitraPoints.length}
              </p>
            </div>
            <div className="rounded-3xl bg-white border border-slate-200 shadow-sm p-6">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Top Kontributor
              </p>
              <p className="mt-2 text-lg font-black text-slate-900 truncate">
                {leaderboardData[0]?.name || "-"}
              </p>
              <p className="mt-1 text-emerald-700 font-black">
                {formatLiters(leaderboardData[0]?.amount || 0)} L
              </p>
            </div>
          </div>

          <div className="mt-10 bg-white rounded-[2.5rem] shadow-2xl border border-slate-200 p-8 md:p-10">
            <div className="text-center">
              <p className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                Grafik Volume (L)
              </p>
            </div>

            <div className="mt-10 grid gap-7">
              {leaderboardData.map((p) => {
                const amt = Number(p.amount) || 0;
                const width = topAmount > 0 ? (amt / topAmount) * 100 : 0;

                return (
                  <button
                    key={p.id}
                    onClick={() => openDetail(p)}
                    className="text-left group"
                    type="button"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <p className="font-black text-slate-800 uppercase tracking-wide">
                        {p.name}
                      </p>
                      <p className="font-black text-slate-700 font-mono">
                        {formatLiters(amt)} L
                      </p>
                    </div>

                    <div className="mt-3 h-4 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${width}%` }}
                      />
                    </div>

                    <div className="mt-2 text-xs text-slate-500 opacity-0 group-hover:opacity-100 transition">
                      Klik untuk lihat detail
                    </div>
                  </button>
                );
              })}

              {!leaderboardData.length && (
                <div className="text-center text-slate-500 font-bold py-10">
                  Belum ada data kontributor.
                </div>
              )}
            </div>

            <div className="mt-10 flex justify-center">
              <button
                onClick={() => setView("main")}
                className="px-8 py-3 rounded-full bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-black uppercase tracking-widest text-xs transition"
                type="button"
              >
                ← Kembali ke Beranda
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  };

  /* ======================================================
     MAP SECTION
  ======================================================= */
  const MapSection = () => {
    return (
      <section id="peta" className="py-24 px-6 max-w-7xl mx-auto">
        <div className="mb-10 text-center md:text-left">
          <span className="text-emerald-700 font-black tracking-widest text-sm uppercase italic">
            GIS Satu Tetes
          </span>
          <h3 className="text-4xl font-black text-slate-800 tracking-tighter mt-2">
            VISUALISASI SEBARAN DONASI
          </h3>
          <p className="mt-3 text-slate-500 max-w-3xl">
            Klik marker untuk ringkasan. Tekan <b>Lihat Detail</b> untuk membuka halaman detail full layar.
          </p>
        </div>

        <div className="relative">
          {mitraErr && (
            <div className="absolute top-4 left-4 z-[9999] bg-red-50 text-red-700 border border-red-200 px-4 py-2 rounded-xl shadow font-bold">
              {mitraErr}
            </div>
          )}
          {mitraLoading && (
            <div className="absolute top-4 left-4 z-[9999] bg-white/90 border border-slate-200 px-4 py-2 rounded-xl shadow font-bold">
              Memuat data titik...
            </div>
          )}

          <div className="h-[640px] w-full rounded-[2.5rem] overflow-hidden border border-slate-200 shadow-2xl bg-white">
            <MapContainer
              key={`${mapCenter[0]}-${mapCenter[1]}`}
              center={mapCenter}
              zoom={11}
              style={{ height: "100%", width: "100%" }}
              scrollWheelZoom={false}
              preferCanvas={true}
              tap={false}
            >
              <LayersControl position="topright">
                <LayersControl.BaseLayer name="OpenStreetMap">
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                </LayersControl.BaseLayer>

                <LayersControl.BaseLayer checked name="Mode Gelap">
                  <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
                </LayersControl.BaseLayer>

                <LayersControl.BaseLayer name="Satellite">
                  <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" />
                </LayersControl.BaseLayer>
              </LayersControl>

              {mitraPoints.map((p) => (
                <Marker key={p.id} position={[p.lat, p.lng]} icon={customLogoIcon}>
                  <Popup maxWidth={280} closeButton={false} className="st-popup">
                    <MiniMarkerPopup p={p} onDetail={() => openDetail(p)} />
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        </div>
      </section>
    );
  };

  /* ======================================================
     REPORT FORM SECTION (kirim ke email Satu Tetes via mailto)
  ======================================================= */
  const ReportFormSection = () => {
    const [nama, setNama] = useState("");
    const [email, setEmail] = useState("");
    const [liter, setLiter] = useState("");
    const [pesan, setPesan] = useState("");
    const [sending, setSending] = useState(false);
    const [toast, setToast] = useState("");

    const submit = async (e) => {
      e.preventDefault();
      setToast("");

      const qty = Number(liter);
      if (!nama.trim()) return setToast("Nama wajib diisi.");
      if (!email.trim()) return setToast("Email wajib diisi.");
      if (!Number.isFinite(qty) || qty <= 0) return setToast("Kuantitas liter harus angka > 0.");

      setSending(true);
      try {
        // Optional: kalau kamu punya table laporan_kontribusi, ini akan tersimpan.
        // Jika tidak ada, error akan diabaikan (tetap lanjut ke email).
        try {
          await supabase.from("laporan_kontribusi").insert([
            {
              nama: nama.trim(),
              email: email.trim(),
              kuantitas_l: qty,
              pesan: pesan?.trim() || null,
              created_at: new Date().toISOString(),
            },
          ]);
        } catch (_) {}

        const now = new Date();
        const body = [
          "LAPORAN DONASI MINYAK JELANTAH - SATU TETES",
          "----------------------------------------",
          `Tanggal: ${now.toLocaleString("id-ID")}`,
          "",
          `Nama Lengkap: ${nama.trim()}`,
          `Email Terdaftar: ${email.trim()}`,
          `Berapa Liter (Kuantitas): ${qty} L`,
          "",
          "Pesan untuk Admin / Detail Lokasi:",
          `${(pesan || "-").trim()}`,
          "",
          "Terima kasih 🙏",
        ].join("\n");

        const mailto = buildMailto({
          to: CONTACT.email,
          subject: `Laporan Kontribusi Minyak Jelantah - ${nama.trim()}`,
          body,
        });

        // buka email client user
        window.location.href = mailto;

        setToast("Email siap dikirim. Silakan tekan Send di aplikasi email.");
        setNama("");
        setEmail("");
        setLiter("");
        setPesan("");
      } finally {
        setSending(false);
      }
    };

    return (
      <section id="laporan" className="py-24 bg-[#0b5a48]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center text-white">
            <h2 className="text-4xl md:text-5xl font-black italic tracking-tighter uppercase">
              Jadilah Pahlawan Bumi
            </h2>
            <p className="mt-4 text-white/80 font-medium">
              Input laporan donasi minyak jelantah Anda melalui form resmi di bawah ini.
            </p>
          </div>

          <div className="mt-12 flex justify-center">
            <div className="w-full max-w-3xl rounded-[2.5rem] bg-white/10 border border-white/10 shadow-2xl backdrop-blur p-8 md:p-10">
              {toast && (
                <div className="mb-5 rounded-2xl bg-white/15 border border-white/15 text-white px-4 py-3 font-bold">
                  {toast}
                </div>
              )}

              <form onSubmit={submit} className="grid gap-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <input
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Nama Lengkap"
                    className="w-full rounded-2xl bg-white/15 border border-white/15 text-white placeholder:text-white/60 px-5 py-4 outline-none focus:ring-4 focus:ring-white/20 font-bold"
                    required
                  />
                  <input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Terdaftar"
                    type="email"
                    className="w-full rounded-2xl bg-white/15 border border-white/15 text-white placeholder:text-white/60 px-5 py-4 outline-none focus:ring-4 focus:ring-white/20 font-bold"
                    required
                  />
                </div>

                <input
                  value={liter}
                  onChange={(e) => setLiter(e.target.value)}
                  placeholder="Berapa Liter? (Kuantitas)"
                  type="number"
                  step="any"
                  className="w-full rounded-2xl bg-white/15 border border-white/15 text-white placeholder:text-white/60 px-5 py-4 outline-none focus:ring-4 focus:ring-white/20 font-bold"
                  required
                />

                <textarea
                  value={pesan}
                  onChange={(e) => setPesan(e.target.value)}
                  placeholder="Pesan untuk Admin / Detail Lokasi"
                  rows={4}
                  className="w-full rounded-2xl bg-white/15 border border-white/15 text-white placeholder:text-white/60 px-5 py-4 outline-none focus:ring-4 focus:ring-white/20 font-bold resize-none"
                />

                <button
                  disabled={sending}
                  className="mt-2 w-full py-4 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-black uppercase tracking-widest transition disabled:opacity-60"
                  type="submit"
                >
                  {sending ? "Memproses..." : "Kirim Laporan Kontribusi"}
                </button>

                <p className="text-white/70 text-xs font-bold text-center mt-2">
                  Setelah klik kirim, email akan terbuka otomatis dan siap dikirim ke <b>{CONTACT.email}</b>.
                </p>
              </form>
            </div>
          </div>
        </div>
      </section>
    );
  };

  /* ======================================================
     FOOTER
  ======================================================= */
  const Footer = () => {
    const waLink = buildWhatsappLink(CONTACT.whatsappNumber, "Halo Satu Tetes 👋 Saya ingin bertanya/kolaborasi.");

    return (
      <footer id="kontak" className="bg-[#062f2a] text-white pt-16">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-12">
          <div>
            <p className="text-[11px] uppercase tracking-widest font-black text-white/60">Menu</p>
            <ul className="mt-6 space-y-4 font-black tracking-wide">
              <li className="opacity-80 hover:opacity-100">
                <button onClick={() => goToSection("#beranda")} type="button">Beranda</button>
              </li>
              <li className="opacity-80 hover:opacity-100">
                <button onClick={() => goToSection("#tentang")} type="button">Tentang Kami</button>
              </li>
              <li className="opacity-80 hover:opacity-100">
                <button onClick={() => goToSection("#proyek")} type="button">Artikel</button>
              </li>
              <li className="opacity-80 hover:opacity-100">
                <button onClick={() => goToSection("#peta")} type="button">Peta</button>
              </li>
              <li className="opacity-80 hover:opacity-100">
                <button onClick={() => setView("stats")} type="button">Kontributor</button>
              </li>
              <li className="opacity-80 hover:opacity-100">
                <button onClick={() => goToSection("#laporan")} type="button">Laporan</button>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-widest font-black text-white/60">Kontak</p>

            <div className="mt-6 grid gap-4">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center">
                  <IconPin className="w-5 h-5 text-white/90" />
                </div>
                <div>
                  <p className="font-black">Alamat</p>
                  <p className="text-white/75 font-bold">{CONTACT.address}</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center">
                  <IconMail className="w-5 h-5 text-white/90" />
                </div>
                <div>
                  <p className="font-black">Email</p>
                  <a href={`mailto:${CONTACT.email}`} className="text-white/75 font-bold hover:text-white">
                    {CONTACT.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center">
                  <IconWhatsapp className="w-5 h-5 text-white/90" />
                </div>
                <div>
                  <p className="font-black">WhatsApp</p>
                  <a href={waLink} target="_blank" rel="noreferrer" className="text-white/75 font-bold hover:text-white">
                    Chat WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="flex md:justify-end">
            <div className="flex items-center gap-4">
              <img
                src="/images/Logo.jpg"
                alt={CONTACT.brand}
                className="w-16 h-16 rounded-full object-cover border border-emerald-400/60"
              />
              <div>
                <p className="text-[11px] uppercase tracking-widest font-black text-white/60">Brand</p>
                <p className="mt-2 text-2xl font-black tracking-widest">{CONTACT.brand}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-14 border-t border-white/10">
          <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <a
                href={CONTACT.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="w-11 h-11 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center hover:bg-white/15 transition"
                title="Instagram"
              >
                <IconInstagram className="w-5 h-5 text-white/90" />
              </a>
              <a
                href={waLink}
                target="_blank"
                rel="noreferrer"
                className="w-11 h-11 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center hover:bg-white/15 transition"
                title="WhatsApp"
              >
                <IconWhatsapp className="w-5 h-5 text-white/90" />
              </a>
            </div>

            <p className="text-xs text-white/60 font-bold text-center md:text-right">
              Copyright © {new Date().getFullYear()} – All Rights Reserved Satu Tetes
            </p>
          </div>
        </div>
      </footer>
    );
  };

  /* ======================================================
     NAVBAR + MOBILE HAMBURGER
  ======================================================= */
  const Navbar = () => {
    return (
      <>
        <nav className="fixed top-0 w-full z-[4000] flex justify-between items-center px-6 md:px-12 py-4 backdrop-blur-md bg-white/90 border-b border-emerald-100 shadow-sm">
          <div
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => {
              setView("main");
              setMobileOpen(false);
              setTimeout(() => goToSection("#beranda"), 60);
            }}
          >
            <img
              src="/images/Logo.jpg"
              alt="Logo"
              className="w-10 h-10 rounded-full object-cover border border-emerald-500"
            />
            <h1 className="text-xl font-black text-emerald-800 tracking-tighter uppercase italic">
              SATU TETES
            </h1>
          </div>

          <ul className="hidden md:flex gap-6 text-xs font-black uppercase tracking-widest text-emerald-900">
            <li className="hover:text-emerald-500 cursor-pointer">
              <button onClick={() => goToSection("#beranda")} type="button">Beranda</button>
            </li>
            <li className="hover:text-emerald-500 cursor-pointer">
              <button onClick={() => goToSection("#tentang")} type="button">Tentang Kami</button>
            </li>
            <li className="hover:text-emerald-500 cursor-pointer">
              <button onClick={() => goToSection("#proyek")} type="button">Artikel</button>
            </li>
            <li className="hover:text-emerald-500 cursor-pointer">
              <button onClick={() => goToSection("#peta")} type="button">Peta</button>
            </li>
            <li className={`cursor-pointer ${view === "stats" ? "text-emerald-600 underline" : ""}`}>
              <button onClick={() => { setView("stats"); }} type="button">Kontributor</button>
            </li>
            <li className="hover:text-emerald-500 cursor-pointer">
              <button onClick={() => goToSection("#laporan")} type="button">Laporan</button>
            </li>
            <li className="hover:text-emerald-500 cursor-pointer">
              <button onClick={() => goToSection("#kontak")} type="button">Kontak</button>
            </li>
          </ul>

          <div className="flex items-center gap-2">
            {/* hamburger mobile */}
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-900"
              type="button"
              title="Menu"
            >
              <IconMenu />
            </button>

            {adminSession ? (
              <>
                <button
                  onClick={() => setView("admin")}
                  className="hidden md:inline-flex bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 px-5 py-2 rounded-full font-black transition text-xs uppercase tracking-widest"
                  type="button"
                >
                  Admin Panel
                </button>
                <button
                  onClick={logoutAdmin}
                  className="hidden md:inline-flex bg-emerald-700 hover:bg-emerald-600 text-white px-6 py-2 rounded-full font-black transition shadow-lg text-xs uppercase tracking-widest"
                  type="button"
                >
                  Keluar
                </button>
              </>
            ) : (
              <button
                onClick={openAdmin}
                className="hidden md:inline-flex bg-emerald-700 hover:bg-emerald-600 text-white px-6 py-2 rounded-full font-black transition shadow-lg text-xs uppercase tracking-widest"
                type="button"
              >
                Login Admin
              </button>
            )}
          </div>
        </nav>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-[99998]">
            <div
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <div className="absolute top-0 right-0 h-full w-[86%] max-w-sm bg-white shadow-2xl border-l border-slate-200 p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src="/images/Logo.jpg"
                    alt="Logo"
                    className="w-10 h-10 rounded-full object-cover border border-emerald-500"
                  />
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      Menu
                    </p>
                    <p className="font-black text-emerald-800">SATU TETES</p>
                  </div>
                </div>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="w-11 h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 font-black"
                  type="button"
                >
                  ✕
                </button>
              </div>

              <div className="mt-8 grid gap-2">
                <button
                  onClick={() => goToSection("#beranda")}
                  className="w-full text-left px-4 py-3 rounded-2xl hover:bg-emerald-50 font-black text-emerald-900"
                  type="button"
                >
                  Beranda
                </button>
                <button
                  onClick={() => goToSection("#tentang")}
                  className="w-full text-left px-4 py-3 rounded-2xl hover:bg-emerald-50 font-black text-emerald-900"
                  type="button"
                >
                  Tentang Kami
                </button>
                <button
                  onClick={() => goToSection("#proyek")}
                  className="w-full text-left px-4 py-3 rounded-2xl hover:bg-emerald-50 font-black text-emerald-900"
                  type="button"
                >
                  Artikel
                </button>
                <button
                  onClick={() => goToSection("#peta")}
                  className="w-full text-left px-4 py-3 rounded-2xl hover:bg-emerald-50 font-black text-emerald-900"
                  type="button"
                >
                  Peta
                </button>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    setView("stats");
                  }}
                  className="w-full text-left px-4 py-3 rounded-2xl hover:bg-emerald-50 font-black text-emerald-900"
                  type="button"
                >
                  Kontributor
                </button>
                <button
                  onClick={() => goToSection("#laporan")}
                  className="w-full text-left px-4 py-3 rounded-2xl hover:bg-emerald-50 font-black text-emerald-900"
                  type="button"
                >
                  Laporan
                </button>
                <button
                  onClick={() => goToSection("#kontak")}
                  className="w-full text-left px-4 py-3 rounded-2xl hover:bg-emerald-50 font-black text-emerald-900"
                  type="button"
                >
                  Kontak
                </button>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-200 grid gap-2">
                {adminSession ? (
                  <>
                    <button
                      onClick={() => {
                        setMobileOpen(false);
                        setView("admin");
                      }}
                      className="w-full py-3 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 font-black uppercase tracking-widest text-xs"
                      type="button"
                    >
                      Admin Panel
                    </button>
                    <button
                      onClick={async () => {
                        setMobileOpen(false);
                        await logoutAdmin();
                      }}
                      className="w-full py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-600 text-white font-black uppercase tracking-widest text-xs"
                      type="button"
                    >
                      Keluar
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => {
                      setMobileOpen(false);
                      openAdmin();
                    }}
                    className="w-full py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-600 text-white font-black uppercase tracking-widest text-xs"
                    type="button"
                  >
                    Login Admin
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </>
    );
  };

  /* ======================================================
     RENDER
  ======================================================= */
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans scroll-smooth">
      <GlobalStyles />

      <AdminLoginModal
        open={adminModal}
        onClose={() => setAdminModal(false)}
        onSuccess={() => {
          setAdminModal(false);
          setView("admin");
        }}
      />

      <Navbar />

      {view === "admin" ? (
        <AdminPanel
          onBack={() => setView("main")}
          onRefreshViewer={() => loadViewerPoints()}
        />
      ) : view === "stats" ? (
        <StatsPage />
      ) : view === "detail" ? (
        <DetailFullScreen p={selectedMitra} />
      ) : (
        <>
          {/* HERO */}
          <header id="beranda" className="relative h-screen flex items-center justify-center overflow-hidden">
            <video autoPlay loop muted playsInline className="absolute w-full h-full object-cover">
              <source src="/vidio/vidio.mp4" type="video/mp4" />
            </video>
            <div className="absolute inset-0 bg-emerald-900/60 backdrop-brightness-75"></div>
            <div className="relative z-10 text-center text-white px-4">
              <h2 className="text-5xl md:text-8xl font-black mb-6 drop-shadow-2xl italic tracking-tighter uppercase">
                SATU TETES
              </h2>
              <p className="text-lg md:text-2xl font-light opacity-90 max-w-3xl mx-auto italic tracking-wide">
                Karena dari satu tetes, bisa lahir beribu kebaikan!
              </p>
            </div>
          </header>

          {/* TENTANG */}
          <section id="tentang" className="py-24 bg-white px-6">
            <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center gap-16">
              <div className="md:w-1/2">
                <div className="relative">
                  <img
                    src="/images/Logo.jpg"
                    alt="Tentang Kami"
                    className="rounded-[2rem] shadow-2xl border-8 border-emerald-50 w-full object-cover h-[400px]"
                  />
                  <div className="absolute -bottom-6 -right-6 bg-emerald-600 text-white p-8 rounded-2xl shadow-xl hidden lg:block">
                    <p className="text-4xl font-black">100%</p>
                    <p className="text-xs uppercase font-bold tracking-widest">
                      Ramah Lingkungan
                    </p>
                  </div>
                </div>
              </div>
              <div className="md:w-1/2">
                <span className="text-emerald-600 font-black uppercase tracking-[0.3em] text-sm">
                  Siapa Kami?
                </span>
                <h2 className="text-4xl md:text-5xl font-black text-slate-800 mt-4 mb-6 italic tracking-tighter">
                  MISI KECIL UNTUK <br /> DAMPAK BESAR.
                </h2>
                <p className="text-slate-600 leading-relaxed mb-6 text-lg">
                  <strong>Satu Tetes</strong> adalah gerakan kolektif yang berfokus pada pengelolaan limbah minyak jelantah rumah tangga.
                  Kami percaya bahwa setiap tetes minyak yang tidak dibuang ke saluran air adalah kemenangan bagi ekosistem kita.
                </p>
                <div className="grid grid-cols-2 gap-6">
                  <div className="p-4 bg-emerald-50 rounded-xl border-l-4 border-emerald-500">
                    <h4 className="font-bold text-emerald-800">Visi</h4>
                    <p className="text-xs text-slate-500">
                      Bikin bumi lebih bersih dan berdampak lewat pengolaan jelantah yang bijak.
                    </p>
                  </div>
                  <div className="p-4 bg-emerald-50 rounded-xl border-l-4 border-emerald-500">
                    <h4 className="font-bold text-emerald-800">Misi</h4>
                    <p className="text-xs text-slate-500">
                      Edukasi soal bahaya minyak jelantah. Buka akses setor minyak jelantah. Ubah jadi aksi sosial. Bangun kolaborasi berkelanjutan.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ARTIKEL */}
          <section id="proyek" className="py-24 bg-slate-900 text-white px-6">
            <div className="max-w-7xl mx-auto text-center mb-16">
              <h2 className="text-5xl font-black mb-4 tracking-tighter">ARTIKEL</h2>
              <p className="text-slate-400 max-w-2xl mx-auto font-medium">
                Berikut ini beberapa proyek yang telah Satu Tetes kerjakan dalam upaya pelestarian lingkungan.
              </p>
            </div>

            <div className="relative max-w-7xl mx-auto">
              <button
                onClick={slideLeft}
                className="absolute -left-6 top-1/2 -translate-y-1/2 z-20 bg-emerald-600 hover:bg-emerald-500 text-white p-4 rounded-full shadow-xl"
                type="button"
              >
                ‹
              </button>

              <button
                onClick={slideRight}
                className="absolute -right-6 top-1/2 -translate-y-1/2 z-20 bg-emerald-600 hover:bg-emerald-500 text-white p-4 rounded-full shadow-xl"
                type="button"
              >
                ›
              </button>

              <div
                ref={articleSliderRef}
                className="flex gap-8 overflow-x-auto scroll-smooth px-4"
                style={{ scrollbarWidth: "none" }}
              >
                {projects.map((item, index) => (
                  <div
                    key={index}
                    className="min-w-[320px] max-w-[320px] bg-zinc-800/50 rounded-2xl overflow-hidden border border-zinc-700 hover:border-emerald-500 transition-all group"
                  >
                    <img
                      src={item.img}
                      alt={item.title}
                      className="w-full h-48 object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
                    />
                    <div className="p-6">
                      <h3 className="text-2xl font-bold mb-3">{item.title}</h3>
                      <p className="text-slate-400 text-sm mb-6 leading-relaxed">{item.desc}</p>
                      <div className="flex flex-wrap gap-2 mb-6">
                        {item.tags.map((tag, i) => (
                          <span
                            key={i}
                            className="text-[10px] bg-zinc-700 px-3 py-1 rounded font-bold uppercase tracking-widest"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      <button
                        className="w-full py-3 bg-zinc-700 hover:bg-emerald-600 text-white font-bold rounded-lg transition-colors text-sm uppercase tracking-widest active:scale-[0.99]"
                        type="button"
                      >
                        Informasi Selengkapnya
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* MAP */}
          <MapSection />

          {/* REPORT FORM (baru) */}
          <ReportFormSection />

          {/* FOOTER */}
          <Footer />
        </>
      )}
    </div>
  );
}
