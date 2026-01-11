import React from "react";

export default function VideoBackground({
  src = "/Vidio/vidio.mp4",
  overlayOpacity = 0.32,
  children,
}) {
  return (
    <div className="relative h-[80vh] flex items-center justify-center overflow-hidden">
      <video
        autoPlay
        loop
        muted
        playsInline
        className="absolute w-full h-full object-cover"
        style={{ opacity: overlayOpacity }}
      >
        <source src={src} type="video/mp4" />
        Your browser does not support the video tag.
      </video>
      <div className="relative z-10 text-center px-4">{children}</div>
    </div>
  );
}
