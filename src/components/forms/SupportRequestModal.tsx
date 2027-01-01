"use client";

import { useState } from "react";
import { CheckCircle2, LifeBuoy, Send, ShieldCheck, X } from "lucide-react";
import { ModalShell } from "@/components/ui/ModalShell";

type SupportCategory =
  | "general_support"
  | "cida_verification"
  | "warranty_claim"
  | "report_listing";

export interface SupportSubmissionPayload {
  ticketId: string;
  category: SupportCategory;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  licenseNumber?: string;
}

interface SupportRequestModalProps {
  defaultName?: string;
  defaultEmail?: string;
  defaultPhone?: string;
  defaultCategory?: SupportCategory;
  onClose: () => void;
  onSubmitted?: (payload: SupportSubmissionPayload) => void;
  onOpenSupportChat?: () => void;
}

export function SupportRequestModal({
  defaultName = "",
  defaultEmail = "",
  defaultPhone = "+94 77 ",
  defaultCategory = "general_support",
  onClose,
  onSubmitted,
  onOpenSupportChat,
}: SupportRequestModalProps) {
  const [category, setCategory] = useState<SupportCategory>(defaultCategory);
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [phone, setPhone] = useState(defaultPhone);
  const [licenseNumber, setLicenseNumber] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [ticketId, setTicketId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    const generated = `SM-${Math.floor(100000 + Math.random() * 900000)}`;
    setTicketId(generated);
    onSubmitted?.({
      ticketId: generated,
      category,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      subject:
        category === "cida_verification"
          ? `CIDA Verification (${licenseNumber.trim() || "Pending"})`
          : subject.trim() || "General Support Request",
      message: message.trim(),
      licenseNumber: licenseNumber.trim() || undefined,
    });
  };

  return (
    <ModalShell
      ariaLabel="SealMate Support and CIDA Verification"
      onClose={onClose}
      maxWidthClass="sm:max-w-lg"
    >
      <div>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0c2d5c] text-amber-400">
              {category === "cida_verification" ? (
                <ShieldCheck className="h-4 w-4" />
              ) : (
                <LifeBuoy className="h-4 w-4" />
              )}
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                SealMate Trust &amp; Support
              </p>
              <h2 className="text-base font-extrabold text-slate-900">
                Contact Support / CIDA Verification
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close support modal"
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {ticketId ? (
          <div className="p-6 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Request Submitted
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Your reference ticket is{" "}
                <strong className="font-mono text-[#0c2d5c]">{ticketId}</strong>.
                Our Sri Lanka support team typically responds within 4 business hours.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {onOpenSupportChat && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSupportChat();
                  }}
                  className="rounded-full bg-teal-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-800 cursor-pointer"
                >
                  Open Support Chat
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-[#0c2d5c] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#092246] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5 p-5">
            <div className="space-y-1">
              <label htmlFor="sup-cat" className="block text-xs font-bold text-slate-700">
                Request Type
              </label>
              <select
                id="sup-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as SupportCategory)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                <option value="general_support">General Support &amp; Help</option>
                <option value="cida_verification">
                  CIDA Contractor License Verification
                </option>
                <option value="warranty_claim">Warranty / Dispute Assistance</option>
                <option value="report_listing">Report Suspicious Listing</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="sup-name" className="block text-xs font-bold text-slate-700">
                  Full Name / Company
                </label>
                <input
                  id="sup-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="sup-email" className="block text-xs font-bold text-slate-700">
                  Email Address
                </label>
                <input
                  id="sup-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="sup-phone" className="block text-xs font-bold text-slate-700">
                  Phone / WhatsApp
                </label>
                <input
                  id="sup-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              </div>

              {category === "cida_verification" ? (
                <div className="space-y-1">
                  <label htmlFor="sup-cida" className="block text-xs font-bold text-slate-700">
                    CIDA Registration No.
                  </label>
                  <input
                    id="sup-cida"
                    type="text"
                    required
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    placeholder="Enter CIDA registration number"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                </div>
              ) : (
                <div className="space-y-1">
                  <label htmlFor="sup-subj" className="block text-xs font-bold text-slate-700">
                    Subject
                  </label>
                  <input
                    id="sup-subj"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="How can we help?"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="sup-msg" className="block text-xs font-bold text-slate-700">
                Details
              </label>
              <textarea
                id="sup-msg"
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  category === "cida_verification"
                    ? "Include your CIDA grade, business registration number, and insurance policy details for audit."
                    : "Share project ID, quote reference, or details of your request..."
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0c2d5c] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#092246] cursor-pointer"
              >
                <Send className="h-3.5 w-3.5 text-amber-400" />
                Submit Request
              </button>
            </div>
          </form>
        )}
      </div>
    </ModalShell>
  );
}
