import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

const TABLE = "mitra_satu_tetes";
const BUCKET = "Foto Mitra Satu Tetes";

function formatID(num) {
  if (num === null || num === undefined || num === "") return "-";
  const n = Number(num);
  if (!Number.isFinite(n)) return String(num);
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(n);
}

function encodePath(p) {
  return String(p)
    .split("/")
    .map((s) => encodeURIComponent(s))
    .join("/");
}

function publicStorageUrl(bucket, path) {
  const base = process.env.REACT_APP_SUPABASE_URL;
  if (!base || !path) return "";
  return `${base}/storage/v1/object/public/${encodePath(bucket)}/${encodePath(
    path
  )}`;
}

export default function AdminDashboard() {
  const nav = useNavigate();

  const [session, setSession] = useState(null);
  const [loadingSession, setLoadingSession] = useState(true);

  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const [mode, setMode] = useState("list"); // list | form
  const [editing, setEditing] = useState(null);

  const [form, setForm] = useState({
    mitra: "",
    alamat: "",
    kuantitas_l: "",
    latitude: "",
    longitude: "",
    foto_path: "",
  });

  const [file, setFile] = useState(null);
  const [filePreview, setFilePreview] = useState("");

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter((x) =>
      `${x.mitra || ""} ${x.alamat || ""}`.toLowerCase().includes(s)
    );
  }, [items, q]);

  const totalLiter = useMemo(() => {
    return items.reduce((sum, x) => sum + (Number(x.kuantitas_l) || 0), 0);
  }, [items]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      setSession(data?.session || null);
      setLoadingSession(false);

      supabase.auth.onAuthStateChange((_event, s) => {
        setSession(s);
      });
    })();
  }, []);

  useEffect(() => {
    if (!loadingSession && !session) {
      nav("/admin/login", { replace: true });
    }
  }, [loadingSession, session, nav]);

  const loadData = async () => {
    setErr("");
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from(TABLE)
        .select(
          "id, mitra, alamat, kuantitas_l, latitude, longitude, foto_path, created_at, updated_at"
        )
        .order("id", { ascending: false });

      if (error) throw error;
      setItems(data || []);
    } catch (e) {
      setErr(e?.message || "Gagal load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session) loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const resetForm = () => {
    setEditing(null);
    setForm({
      mitra: "",
      alamat: "",
      kuantitas_l: "",
      latitude: "",
      longitude: "",
      foto_path: "",
    });
    setFile(null);
    setFilePreview("");
  };

  const openAdd = () => {
    resetForm();
    setMode("form");
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      mitra: row.mitra || "",
      alamat: row.alamat || "",
      kuantitas_l: row.kuantitas_l ?? "",
      latitude: row.latitude ?? "",
      longitude: row.longitude ?? "",
      foto_path: row.foto_path || "",
    });
    setFile(null);
    setFilePreview("");
    setMode("form");
  };

  const onPickFile = (f) => {
    setFile(f || null);
    if (!f) {
      setFilePreview("");
      return;
    }
    const url = URL.createObjectURL(f);
    setFilePreview(url);
  };

  const uploadPhoto = async (id) => {
    if (!file) return null;

    const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
    const safeExt = ["jpg", "jpeg", "png", "webp"].includes(ext) ? ext : "jpg";

    // Path rapih + konsisten (overwrite kalau update)
    const path = `mitra/${id}.${safeExt}`;

    const { error: upErr } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, {
        upsert: true,
        contentType: file.type || "image/jpeg",
      });

    if (upErr) throw upErr;

    return path;
  };

  const save = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);

    try {
      const payload = {
        mitra: form.mitra.trim(),
        alamat: form.alamat.trim(),
        kuantitas_l: form.kuantitas_l === "" ? null : Number(form.kuantitas_l),
        latitude: form.latitude === "" ? null : Number(form.latitude),
        longitude: form.longitude === "" ? null : Number(form.longitude),
      };

      if (!payload.mitra) throw new Error("Nama Mitra wajib diisi.");
      if (!Number.isFinite(payload.latitude) || !Number.isFinite(payload.longitude)) {
        throw new Error("Latitude & Longitude harus angka valid.");
      }

      let id = editing?.id;

      // Insert / Update data dulu
      if (!id) {
        const { data, error } = await supabase
          .from(TABLE)
          .insert(payload)
          .select("id")
          .single();
        if (error) throw error;
        id = data.id;
      } else {
        const { error } = await supabase.from(TABLE).update(payload).eq("id", id);
        if (error) throw error;
      }

      // Upload foto jika ada file
      if (file) {
        const fotoPath = await uploadPhoto(id);
        const { error } = await supabase
          .from(TABLE)
          .update({ foto_path: fotoPath })
          .eq("id", id);
        if (error) throw error;
      }

      await loadData();
      setMode("list");
      resetForm();
    } catch (e2) {
      setErr(e2?.message || "Gagal menyimpan");
    } finally {
      setLoading(false);
    }
  };

  const delRow = async (row) => {
    const ok = window.confirm(`Hapus data mitra: ${row.mitra}?`);
    if (!ok) return;

    setErr("");
    setLoading(true);
    try {
      const { error } = await supabase.from(TABLE).delete().eq("id", row.id);
      if (error) throw error;
      await loadData();
    } catch (e) {
      setErr(e?.message || "Gagal hapus");
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    nav("/admin/login", { replace: true });
  };

  if (loadingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        Memuat sesi...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/images/Logo.jpg"
              className="w-10 h-10 rounded-full border border-emerald-500 object-cover"
              alt="logo"
            />
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-slate-400 font-black">
                Satu Tetes
              </p>
              <h1 className="text-xl font-black tracking-tight italic text-slate-900">
                Admin Dashboard
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="hidden md:inline-flex px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 font-black text-xs uppercase tracking-widest"
            >
              Buka Website
            </Link>
            <button
              onClick={logout}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase tracking-widest"
            >
              Keluar
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 py-10">
        {err ? (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 rounded-2xl px-4 py-3 text-sm">
            {err}
          </div>
        ) : null}

        {/* Summary cards */}
        <div className="grid md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
            <p className="text-xs uppercase tracking-[0.25em] text-slate-400 font-black">
              Total Mitra
            </p>
            <p className="text-3xl font-black tracking-tight mt-2">
              {items.length}
            </p>
          </div>
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
            <p className="text-xs uppercase tracking-[0.25em] text-slate-400 font-black">
              Total Volume
            </p>
            <p className="text-3xl font-black tracking-tight mt-2 text-emerald-700">
              {formatID(totalLiter)} L
            </p>
          </div>
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-slate-400 font-black">
                Aksi
              </p>
              <p className="text-sm text-slate-600 mt-2 font-bold">
                Tambah / Edit data mitra
              </p>
            </div>
            <button
              onClick={openAdd}
              className="px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-widest shadow"
            >
              + Tambah
            </button>
          </div>
        </div>

        {/* LIST */}
        {mode === "list" ? (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black tracking-tight">
                  Data Mitra
                </h2>
                <p className="text-sm text-slate-500 font-bold">
                  Kelola volume, koordinat, dan foto.
                </p>
              </div>

              <div className="flex gap-3">
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Cari mitra / alamat..."
                  className="w-full md:w-72 px-4 py-3 rounded-2xl border border-slate-200 outline-none focus:border-emerald-400"
                />
                <button
                  onClick={loadData}
                  className="px-4 py-3 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 font-black text-xs uppercase tracking-widest"
                >
                  {loading ? "..." : "Refresh"}
                </button>
              </div>
            </div>

            <div className="overflow-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-widest font-black">
                  <tr>
                    <th className="p-4">Foto</th>
                    <th className="p-4">Mitra</th>
                    <th className="p-4">Volume</th>
                    <th className="p-4">Koordinat</th>
                    <th className="p-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((row) => {
                    const photo = row.foto_path
                      ? publicStorageUrl(BUCKET, row.foto_path)
                      : "";
                    return (
                      <tr key={row.id} className="hover:bg-slate-50/60">
                        <td className="p-4">
                          <div className="w-16 h-12 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center">
                            {photo ? (
                              <img
                                src={photo}
                                alt="foto"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-[10px] font-black text-slate-400 uppercase">
                                no foto
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-4">
                          <p className="font-black text-slate-900">
                            {row.mitra}
                          </p>
                          <p className="text-sm text-slate-500 font-bold">
                            {row.alamat || "-"}
                          </p>
                        </td>
                        <td className="p-4">
                          <p className="font-black text-emerald-700">
                            {formatID(row.kuantitas_l)} L
                          </p>
                        </td>
                        <td className="p-4 text-sm font-mono text-slate-700">
                          {row.latitude}, {row.longitude}
                        </td>
                        <td className="p-4 text-right">
                          <div className="inline-flex gap-2">
                            <button
                              onClick={() => openEdit(row)}
                              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase tracking-widest"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => delRow(row)}
                              className="px-3 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-xs uppercase tracking-widest"
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {!filtered.length ? (
                    <tr>
                      <td className="p-8 text-center text-slate-500 font-bold" colSpan={5}>
                        Data kosong / tidak ditemukan.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* FORM */
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-black tracking-tight">
                  {editing ? "Edit Mitra" : "Tambah Mitra"}
                </h2>
                <p className="text-sm text-slate-500 font-bold">
                  Isi data dengan benar. Foto akan diupload ke Storage.
                </p>
              </div>
              <button
                onClick={() => {
                  setMode("list");
                  resetForm();
                }}
                className="px-4 py-3 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 font-black text-xs uppercase tracking-widest"
              >
                Tutup
              </button>
            </div>

            <form onSubmit={save} className="p-6 grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-black uppercase tracking-[0.25em] text-slate-400">
                    Nama Mitra
                  </label>
                  <input
                    value={form.mitra}
                    onChange={(e) => setForm({ ...form, mitra: e.target.value })}
                    className="mt-2 w-full px-4 py-3 rounded-2xl border border-slate-200 outline-none focus:border-emerald-400"
                    placeholder="Contoh: SMPN 72 Bandung"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-black uppercase tracking-[0.25em] text-slate-400">
                    Alamat
                  </label>
                  <input
                    value={form.alamat}
                    onChange={(e) =>
                      setForm({ ...form, alamat: e.target.value })
                    }
                    className="mt-2 w-full px-4 py-3 rounded-2xl border border-slate-200 outline-none focus:border-emerald-400"
                    placeholder="Alamat penjemputan / lokasi"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-black uppercase tracking-[0.25em] text-slate-400">
                      Volume (Liter)
                    </label>
                    <input
                      value={form.kuantitas_l}
                      onChange={(e) =>
                        setForm({ ...form, kuantitas_l: e.target.value })
                      }
                      className="mt-2 w-full px-4 py-3 rounded-2xl border border-slate-200 outline-none focus:border-emerald-400 font-mono"
                      type="number"
                      step="any"
                      placeholder="105"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-black uppercase tracking-[0.25em] text-slate-400">
                      Foto (Upload)
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      className="mt-2 w-full text-sm"
                      onChange={(e) => onPickFile(e.target.files?.[0])}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-black uppercase tracking-[0.25em] text-slate-400">
                      Latitude
                    </label>
                    <input
                      value={form.latitude}
                      onChange={(e) =>
                        setForm({ ...form, latitude: e.target.value })
                      }
                      className="mt-2 w-full px-4 py-3 rounded-2xl border border-slate-200 outline-none focus:border-emerald-400 font-mono"
                      type="number"
                      step="any"
                      placeholder="-6.9147"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase tracking-[0.25em] text-slate-400">
                      Longitude
                    </label>
                    <input
                      value={form.longitude}
                      onChange={(e) =>
                        setForm({ ...form, longitude: e.target.value })
                      }
                      className="mt-2 w-full px-4 py-3 rounded-2xl border border-slate-200 outline-none focus:border-emerald-400 font-mono"
                      type="number"
                      step="any"
                      placeholder="107.6098"
                      required
                    />
                  </div>
                </div>

                <button
                  disabled={loading}
                  type="submit"
                  className={`w-full mt-2 px-6 py-4 rounded-2xl font-black uppercase tracking-[0.25em] shadow-xl transition active:scale-[0.99]
                  ${
                    loading
                      ? "bg-emerald-700/60 text-white cursor-not-allowed"
                      : "bg-emerald-600 hover:bg-emerald-500 text-white"
                  }`}
                >
                  {loading ? "Menyimpan..." : "Simpan"}
                </button>

                <p className="text-xs text-slate-500 font-bold">
                  Foto akan disimpan sebagai: <span className="font-mono">mitra/ID.ext</span> di bucket <b>{BUCKET}</b>.
                </p>
              </div>

              {/* Preview Panel */}
              <div className="bg-slate-50 rounded-3xl border border-slate-200 p-6">
                <p className="text-xs font-black uppercase tracking-[0.25em] text-slate-400">
                  Preview
                </p>

                <div className="mt-4 rounded-3xl overflow-hidden border border-slate-200 bg-white">
                  {filePreview ? (
                    <img
                      src={filePreview}
                      alt="preview"
                      className="w-full h-64 object-cover"
                    />
                  ) : editing?.foto_path ? (
                    <img
                      src={publicStorageUrl(BUCKET, editing.foto_path)}
                      alt="current"
                      className="w-full h-64 object-cover"
                    />
                  ) : (
                    <div className="h-64 flex items-center justify-center text-slate-400 font-black uppercase text-xs tracking-widest">
                      Belum ada foto
                    </div>
                  )}
                </div>

                <div className="mt-4 bg-white rounded-2xl border border-slate-200 p-4">
                  <p className="text-sm font-black text-slate-900">
                    {form.mitra || "Nama Mitra"}
                  </p>
                  <p className="text-sm text-slate-500 font-bold">
                    {form.alamat || "Alamat belum diisi"}
                  </p>
                  <p className="mt-3 text-2xl font-black text-emerald-700 italic">
                    {formatID(form.kuantitas_l)} L
                  </p>
                  <p className="mt-2 text-xs font-mono text-slate-600">
                    {form.latitude || "-"}, {form.longitude || "-"}
                  </p>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
