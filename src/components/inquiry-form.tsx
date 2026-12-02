"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ShieldCheck, X } from "lucide-react";
import { useT } from "@/lib/i18n";
import type { InquiryVehicle } from "@/lib/inquiries";
import VehiclePicker from "./vehicle-picker";

export default function InquiryForm({
  initialVehicle = null,
  initialMessage = "",
  locked = false,
  onBusyChange,
}: {
  initialVehicle?: InquiryVehicle | null;
  initialMessage?: string;
  locked?: boolean;
  onBusyChange?: (busy: boolean) => void;
}) {
  const t = useT();
  const [vehicle, setVehicle] = useState(initialVehicle);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const key = useRef("");
  const pending = useRef(false);
  useEffect(() => {
    key.current = crypto.randomUUID();
    setReady(true);
  }, []);
  return (
    <form
      className="inquiry-form inquiry-form-simple"
      data-ready={ready}
      onSubmit={async (e) => {
        e.preventDefault();
        if (pending.current) return;
        pending.current = true;
        setBusy(true);
        onBusyChange?.(true);
        setError("");
        const fields = Object.fromEntries(new FormData(e.currentTarget));
        try {
          const response = await fetch("/api/inquiry", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...fields,
              carId: vehicle?.id || "",
              idempotencyKey: key.current,
            }),
          });
          const result = await response.json();
          if (!response.ok)
            throw Error(result.error || "Unable to send. Please try again.");
          setSuccess(true);
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to send. Please try again.",
          );
        } finally {
          pending.current = false;
          setBusy(false);
          onBusyChange?.(false);
        }
      }}
    >
      {success ? (
        <div className="success-message" role="status">
          <Check size={30} />
          <h3>{t("Inquiry sent")}</h3>
          <p>
            {t(
              "Thank you! Your inquiry has been received. Our team will contact you shortly.",
            )}
          </p>
          {vehicle && (
            <p>
              <strong>{vehicle.title}</strong>
            </p>
          )}
        </div>
      ) : (
        <>
          <fieldset className="inquiry-fields" disabled={busy || !ready}>
            <VehiclePicker
              value={vehicle}
              onChange={setVehicle}
              locked={locked}
            />
          </fieldset>
          <div className="inquiry-form-intro">
            <h3>{t("Your contact details")}</h3>
            <p>
              {t(
                "Leave your email and a short message. We will take it from there.",
              )}
            </p>
          </div>
          <fieldset disabled={busy || !ready} className="inquiry-fields">
            <div className="form-grid">
              <label>
                {t("Your Name")}
                <input name="name" autoComplete="name" maxLength={120} />
              </label>
              <label>
                {t("Email Address *")}
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                />
              </label>
            </div>
            <label>
              {t("WhatsApp")}{" "}
              <span className="field-optional">{t("Optional")}</span>
              <input
                name="whatsapp"
                type="tel"
                autoComplete="tel"
                maxLength={100}
                placeholder="+1 202 555 0123"
              />
            </label>
            <label>
              {t("Your Message *")}
              <textarea
                name="message"
                defaultValue={initialMessage}
                required
                minLength={10}
                maxLength={5000}
                rows={3}
                placeholder={t("Ask about availability, shipping or a quote…")}
              />
              <small>
                {t(
                  "At least 10 characters. Include your destination if you need shipping.",
                )}
              </small>
            </label>
            <details className="inquiry-more">
              <summary>{t("Additional information")}</summary>
              <div className="form-grid">
                <label>
                  {t("Country")}
                  <input
                    name="country"
                    autoComplete="country-name"
                    maxLength={100}
                  />
                </label>
                <label>
                  {t("Phone Number")}
                  <input name="phone" type="tel" maxLength={100} />
                </label>
                <label>
                  {t("Company")}
                  <input
                    name="company"
                    autoComplete="organization"
                    maxLength={150}
                  />
                </label>
                <label>
                  {t("WeChat")}
                  <input name="wechat" maxLength={100} />
                </label>
                <label>
                  {t("Budget")}
                  <input name="budget" maxLength={100} />
                </label>
              </div>
            </details>
            <label className="honeypot" aria-hidden="true">
              Website
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </fieldset>
          {error && (
            <p className="error" role="alert">
              {t(error)}
            </p>
          )}
          <div className="inquiry-submit-row">
            <p>
              <ShieldCheck size={16} />{" "}
              <span>
                {t("By submitting, you agree to our")}{" "}
                <Link href="/privacy">{t("Privacy Policy")}</Link>.
              </span>
            </p>
            <button className="button" disabled={busy || !ready}>
              {t(busy ? "Sending…" : "Send Inquiry")}
              <ArrowRight size={17} />
            </button>
          </div>
        </>
      )}
    </form>
  );
}

export function InquiryDialog({
  vehicle,
  open,
  onClose,
}: {
  vehicle: InquiryVehicle;
  open: boolean;
  onClose: () => void;
}) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    const element = dialog.current!;
    const overflow = document.body.style.overflow;
    element.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      element.close();
      document.body.style.overflow = overflow;
    };
  }, [open]);
  return (
    <dialog
      ref={dialog}
      className="inquiry-dialog"
      aria-labelledby="inquiry-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
    >
      <header>
        <div>
          <span className="eyebrow">{t("Vehicle inquiry")}</span>
          <h2 id="inquiry-dialog-title">{t("Inquire About This Vehicle")}</h2>
        </div>
        <button
          type="button"
          className="icon-button"
          aria-label={t("Close inquiry")}
          disabled={busy}
          onClick={onClose}
        >
          <X size={21} />
        </button>
      </header>
      <InquiryForm initialVehicle={vehicle} locked onBusyChange={setBusy} />
    </dialog>
  );
}
