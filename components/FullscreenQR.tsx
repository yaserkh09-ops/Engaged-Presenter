"use client";

import { useEffect } from "react";
import { QRCodeSVG } from "qrcode.react";

/**
 * Full-screen QR for projecting. Always maximum-contrast black-on-white,
 * regardless of the page's theme — QR codes only scan reliably as dark
 * modules on a light field.
 */
export default function FullscreenQR({
  url,
  title,
  onClose,
}: {
  url: string;
  title?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center gap-7 bg-white"
    >
      <QRCodeSVG
        value={url}
        size={1024}
        fgColor="#000000"
        bgColor="#ffffff"
        style={{ width: "min(62vw, 62vh)", height: "auto" }}
      />
      {title && (
        <h2 className="max-w-[80vw] truncate text-3xl font-bold text-black">
          {title}
        </h2>
      )}
      <p className="max-w-[90vw] truncate font-mono text-lg text-stone-600">
        {url}
      </p>
      <p className="text-sm text-stone-400">
        Click anywhere or press Esc to close
      </p>
    </div>
  );
}
