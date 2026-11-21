"use client";

import { useCallback, useEffect, useState } from "react";

/** Countdown (seconds) for the OTP resend button. */
export function useCountdown(initial: number) {
  const [left, setLeft] = useState(initial);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  const restart = useCallback((n: number) => setLeft(n), []);
  return { left, restart };
}

/** Shown only when the server returned `devOtp` (mock SMS provider outside production). */
export function DevOtpHint({ otp }: { otp?: string }) {
  if (!otp) return null;
  return <p className="caution full" role="note">Dev mode OTP: <b>{otp}</b></p>;
}
