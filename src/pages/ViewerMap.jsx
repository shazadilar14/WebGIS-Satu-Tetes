import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup, LayersControl } from "react-leaflet";
import L from "leaflet";
import { supabase, BUCKET } from "../lib/supabaseClient";

const customLogoIcon = new L.Icon({
  iconUrl: "/images/Logo.jpg",
  iconSize: [35, 35],
  iconAnchor: [17, 35],
  popupAnchor: [0, -35],
  className: "rounded-full border-2 border-emerald-500 shadow-lg",
});

const formatNumber = (num) => {
  if (num === null || num === undefined) return "0";
  const n = Number(num);
  if (Number.isNaN(n)) return String(num);
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};

function getPublicPhotoUrl(path) {
  if (!path) return null;
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data?.publicUrl || null;
}

export default function ViewerHome() {
  const [isContributorLoggedIn, setIsContributorLoggedIn] = useState(false);
  const [view, setView] = useState("main"); // main | contributor | detail
  const [selectedMitra, setSelectedMitra] = useState(null);

  const [rows, setRows] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [errMsg, setErrMsg] = useState("");

  // ambil data mitra dari Supabase
  useEffect(() => {
    let mounted = true;

    const load = async () => {
      setLoadingData(true);
      setErrMsg("");

      const { data, error } = await supabase
        .from("mitra_satu_tetes")
        .select("*")
        .order("no", { ascending: true });

      if (!mounted) return;

      if (error) {
        setErrMsg(error.message || "Gagal mengambil data dari Supabase.");
        setRows([]);
      } else {
        setRows(Array.isArray(data) ? data : []);
      }
      setLoadingData(false);
    };

    load();
    return () => {
      mounted = false;
    };
  }, []);

  const approvedData = useMemo(() => {
    return rows.filter((r) => (r.status || "approved") === "approved");
  }, [rows]);

  const leaderboardData = useMemo(() => {
    return [...approvedData].sort((a, b) => Number(b.kuantitas_l || 0) - Number(a.kuantitas_l || 0));
  }, [approvedData]);

  const openDetail = (mitra) => {
    setSelectedMitra(mitra);
    setView("detail");
    window.scrollTo(0, 0);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans scroll-smooth text-[16px]">
      {/* NAVBAR */}
      <nav className="fixed top-0 w-full z-[5000] flex justify-between items-center px-6 md:px-12 py-5 backdrop-blur-md bg-white/90 border-b border-emerald-100 shadow-sm">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setView("main")}>
          <img src="/images/Logo.jpg" alt="Logo" className="w-12 h-12 rounded-full object-cover border border-emerald-500 shadow-sm" />
          <h1 className="text-2xl font-bold text-emerald-800 tracking-tighter uppercase italic">SATU TETES</h1>
        </div>

        <ul className="hidden md:flex gap-8 text-sm font-bold uppercase tracking-widest text-emerald-900">
          <li className="hover:text-emerald-500 cursor-pointer transition">
            <a href="#beranda" onClick={() => setView("main")}>Beranda</a>
          </li>
          <li className="hover:text-emerald-500 cursor-pointer transition">
            <a href="#peta" onClick={() => setView("main")}>Peta</a>
          </li>
          <li
            className={`cursor-pointer transition ${view === "contributor" ? "text-emerald-500 underline underline-offset-8" : ""}`}
            onClick={() => setView("contributor")}
          >
            Kontributor
          </li>
        </ul>

        <div className="flex items-center gap-3">
          {/* LOGIN ADMIN (FIX: pasti bisa klik) */}
          <Link
            to="/admin/login"
            className="bg-emerald-900 hover:bg-emerald-800 text-white px-6 py-2.5 rounded-full font-black text-xs md:text-sm transition uppercase shadow-lg"
          >
            Login Admin
          </Link>

          {/* Login contributor (opsional) */}
          <button
            onClick={() => setIsContributorLoggedIn((v) => !v)}
            className="bg-emerald-700 hover:bg-emerald-600 text-white px-6 py-2.5 rounded-full font-bold text-xs md:text-sm transition uppercase shadow-lg"
          >
            {isContributorLoggedIn ? "Keluar" : "Masuk"}
          </button>
        </div>
      </nav>

      {/* VIEW: DETAIL */}
      {view === "detail" && selectedMitra ? (
        <section className="pt-32 pb-20 px-6 max-w-6xl mx-auto min-h-screen">
          <button onClick={() => setView("main")} className="mb-8 text-emerald-700 font-bold flex items-center gap-2 transition hover:gap-3 text-lg">
            ← Kembali ke Peta
          </button>

          <div className="bg-white rounded-[3rem] shadow-2xl overflow-hidden flex flex-col md:flex-row border border-emerald-50">
            <div className="md:w-1/2 h-[500px] md:h-auto bg-slate-100">
              {getPublicPhotoUrl(selectedMitra.foto_path) ? (
                <img
                  src={getPublicPhotoUrl(selectedMitra.foto_path)}
                  className="w-full h-full object-cover"
                  alt="Foto Mitra"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-500 font-bold">
                  Belum ada foto.
                </div>
              )}
            </div>

            <div className="md:w-1/2 p-10 md:p-16 flex flex-col justify-center bg-white">
              <span className="text-emerald-600 font-black tracking-[0.3em] text-sm uppercase mb-6 italic">
                Informasi Kontributor
              </span>

              <h2 className="text-4xl md:text-5xl font-black text-slate-800 mb-8 leading-tight tracking-tighter uppercase italic">
                {selectedMitra.mitra}
              </h2>

              <div className="space-y-8">
                <div>
                  <p className="text-slate-400 text-xs font-black uppercase tracking-[0.2em] mb-2">Alamat</p>
                  <p className="text-xl font-bold text-slate-700 leading-relaxed">
                    {selectedMitra.alamat || "-"}
                  </p>
                </div>

                <div>
                  <p className="text-slate-400 text-xs font-black uppercase tracking-[0.2em] mb-2">Volume (Liter)</p>
                  <p className="text-6xl md:text-7xl font-black text-emerald-600 italic tracking-tighter">
                    {formatNumber(selectedMitra.kuantitas_l)} <span className="text-2xl italic font-bold">LITER</span>
                  </p>
                </div>

                <div className="text-sm text-slate-500 font-bold">
                  Koordinat: {selectedMitra.latitude}, {selectedMitra.longitude}
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : view === "contributor" ? (
        /* VIEW: KONTRIBUTOR */
        <section className="pt-32 pb-20 px-6 max-w-6xl mx-auto min-h-screen">
          <h2 className="text-5xl md:text-6xl font-black text-emerald-900 mb-10 italic uppercase text-center tracking-tighter">
            Statistik Kontributor
          </h2>

          <div className="bg-white rounded-[2.5rem] shadow-xl overflow-hidden border border-emerald-100">
            <table className="w-full text-left">
              <thead className="bg-emerald-700 text-white uppercase text-xs font-black tracking-widest">
                <tr>
                  <th className="p-8">Peringkat</th>
                  <th className="p-8">Mitra</th>
                  <th className="p-8 text-right">Volume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50 font-medium text-lg">
                {leaderboardData.map((p, i) => (
                  <tr key={p.id} className="hover:bg-emerald-50 transition cursor-pointer" onClick={() => openDetail(p)}>
                    <td className="p-8 font-black text-emerald-700 italic text-2xl">#{String(i + 1).padStart(2, "0")}</td>
                    <td className="p-8 uppercase font-black text-slate-700">{p.mitra}</td>
                    <td className="p-8 text-right font-black text-emerald-700 text-2xl italic tracking-tighter">
                      {formatNumber(p.kuantitas_l)} L
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            onClick={() => setView("main")}
            className="mt-12 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 px-10 py-4 rounded-full font-black uppercase text-sm tracking-widest shadow-md transition"
          >
            ← Kembali
          </button>
        </section>
      ) : (
        /* VIEW: MAIN */
        <>
          {/* HERO */}
          <header id="beranda" className="relative h-screen flex items-center justify-center overflow-hidden">
            <video autoPlay loop muted playsInline className="absolute w-full h-full object-cover">
              <source src="/vidio/vidio.mp4" type="video/mp4" />
            </video>
            <div className="absolute inset-0 bg-emerald-900/60 backdrop-brightness-75"></div>
            <div className="relative z-10 text-center text-white px-4">
              <h2 className="text-6xl md:text-9xl font-black mb-8 italic tracking-tighter uppercase drop-shadow-2xl">
                SATU TETES<br />KEBAIKAN
              </h2>
              <p className="text-xl md:text-3xl italic tracking-[0.2em] opacity-90 font-light">
                Setiap tetes minyak jelantah adalah napas baru bagi bumi.
              </p>
            </div>
          </header>

          {/* WEBGIS */}
          <section id="peta" className="py-32 px-6 max-w-7xl mx-auto">
            <div className="mb-16">
              <span className="text-emerald-700 font-black tracking-widest text-sm uppercase italic mb-2 block">
                GIS Satu Tetes
              </span>
              <h2 className="text-5xl font-black tracking-tighter text-slate-800 uppercase italic">
                Visualisasi Sebaran Donasi
              </h2>
              {errMsg ? (
                <div className="mt-4 p-4 rounded-2xl bg-red-50 border border-red-100 text-red-700 font-bold">
                  {errMsg}
                </div>
              ) : null}
            </div>

            <div className="h-[750px] rounded-[4rem] overflow-hidden border-[18px] border-white shadow-2xl relative z-10">
              <MapContainer center={[-6.9147, 107.6098]} zoom={11} style={{ height: "100%", width: "100%" }}>
                <LayersControl position="topright">
                  <LayersControl.BaseLayer name="OpenStreetMap">
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  </LayersControl.BaseLayer>
                  <LayersControl.BaseLayer checked name="Mode Gelap">
                    <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
                  </LayersControl.BaseLayer>
                  <LayersControl.BaseLayer name="Satelit">
                    <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" />
                  </LayersControl.BaseLayer>
                </LayersControl>

                {loadingData ? null : approvedData.map((p) => {
                  const lat = Number(p.latitude);
                  const lng = Number(p.longitude);

                  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;

                  const photoUrl = getPublicPhotoUrl(p.foto_path);

                  return (
                    <Marker key={p.id} position={[lat, lng]} icon={customLogoIcon}>
                      <Popup maxWidth={350}>
                        <div className="p-3 font-sans">
                          {photoUrl ? (
                            <img
                              src={photoUrl}
                              alt="Foto Mitra"
                              className="w-full h-44 object-cover rounded-3xl mb-5 shadow-lg border-2 border-emerald-50"
                            />
                          ) : (
                            <div className="w-full h-44 rounded-3xl mb-5 bg-slate-100 flex items-center justify-center text-slate-500 font-bold border-2 border-emerald-50">
                              Belum ada foto.
                            </div>
                          )}

                          <h4 className="font-black text-emerald-800 text-lg uppercase italic border-b-2 border-emerald-100 pb-3 mb-4 tracking-tighter">
                            {p.mitra}
                          </h4>

                          <div className="space-y-3 text-sm font-bold text-slate-600 mb-6 uppercase tracking-wider">
                            <p className="flex justify-between border-b pb-2">
                              <span>🛢️ Volume:</span>
                              <span className="text-emerald-700 font-black italic text-lg">
                                {formatNumber(p.kuantitas_l)} LITER
                              </span>
                            </p>
                            <p className="flex justify-between border-b pb-2">
                              <span>📍 Alamat:</span>
                              <span className="text-right ml-6">{p.alamat || "-"}</span>
                            </p>
                          </div>

                          <button
                            onClick={() => openDetail(p)}
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-4 rounded-2xl font-black uppercase tracking-widest transition shadow-lg text-[10px]"
                          >
                            Informasi Selengkapnya
                          </button>
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}
              </MapContainer>
            </div>
          </section>

          <footer className="py-20 text-center bg-white border-t border-slate-100 font-bold uppercase tracking-widest text-xs text-slate-300 italic">
            <p className="text-slate-400">© 2026 Satu Tetes Indonesia</p>
          </footer>
        </>
      )}
    </div>
  );
}
