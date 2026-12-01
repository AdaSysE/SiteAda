"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export const CONSENT_KEY = "ada-cookie-consent";
export const CONSENT_EVENT = "ada-cookie-consent-change";

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem(CONSENT_KEY)) {
      setVisible(true);
    }
  }, []);

  function decide(value: "accepted" | "rejected") {
    localStorage.setItem(CONSENT_KEY, value);
    window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: value }));
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="cookie-consent" role="dialog" aria-label="Aviso de cookies">
      <div className="cookie-consent-inner">
        <p className="cookie-consent-text">
          Usamos cookies para medir a audiência do site e melhorar sua experiência. Saiba mais em nossa{" "}
          <Link href="/privacidade">Política de Privacidade</Link>.
        </p>
        <div className="cookie-consent-actions">
          <button type="button" className="cookie-consent-reject" onClick={() => decide("rejected")}>
            Recusar
          </button>
          <button type="button" className="cookie-consent-accept" onClick={() => decide("accepted")}>
            Aceitar
          </button>
        </div>
      </div>
    </div>
  );
}
