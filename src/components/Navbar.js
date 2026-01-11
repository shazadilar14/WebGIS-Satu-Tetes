import React from "react";

export default function Navbar({ isLoggedIn, onLogin, onLogout }) {
  return (
    <nav className="fixed top-0 w-full z-[3000] flex justify-between items-center px-6 md:px-10 py-4 backdrop-blur-xl bg-black/20 border-b border-white/10">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 bg-cyan-500 rounded-full flex items-center justify-center font-black text-black">
          ST
        </div>
        <h1 className="text-xl md:text-2xl font-black text-cyan-400 italic tracking-tighter">
          SATU TETES
        </h1>
      </div>

      <div className="flex items-center gap-4">
        <button className="hidden md:inline-block text-sm text-gray-300 hover:text-white transition">
          Tentang
        </button>
        <button className="hidden md:inline-block text-sm text-gray-300 hover:text-white transition">
          Cek Lokasi
        </button>
        {!isLoggedIn ? (
          <button
            onClick={onLogin}
            className="bg-white text-black px-4 py-2 rounded-full font-bold hover:bg-cyan-400 transition transform active:scale-95 shadow-lg"
          >
            Login
          </button>
        ) : (
          <button
            onClick={onLogout}
            className="text-red-400 border border-red-400/30 px-4 py-1 rounded-full text-xs hover:bg-red-400/10 transition"
          >
            Logout
          </button>
        )}
      </div>
    </nav>
  );
}
