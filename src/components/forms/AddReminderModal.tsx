"use client";

import { useState } from "react";
import { BellPlus, X } from "lucide-react";
import type { MaintenanceReminder, ServiceCategory } from "@/types/buildlink";
import { ModalShell } from "@/components/ui/ModalShell";

interface AddReminderModalProps {
  services: ServiceCategory[];
  onClose: () => void;
  onSubmit: (reminder: Omit<MaintenanceReminder, "id" | "completed">) => void;
}

export function AddReminderModal({
  services,
  onClose,
  onSubmit,
}: AddReminderModalProps) {
  const [title, setTitle] = useState("");
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [season, setSeason] = useState("Pre-Monsoon (April / October)");
  const [urgency, setUrgency] = useState<MaintenanceReminder["urgency"]>("medium");
  const [tip, setTip] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit({
      title: title.trim(),
      serviceId,
      season: season.trim() || "Seasonal",
      urgency,
      tip:
        tip.trim() ||
        "Inspect rainwater outlets, parapet joints, and membrane seals before heavy rain.",
    });
  };

  return (
    <ModalShell
      ariaLabel="Add Maintenance Reminder"
      onClose={onClose}
      maxWidthClass="sm:max-w-md"
    >
      <div>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <BellPlus className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                Preventive Care
              </p>
              <h2 className="text-base font-extrabold text-slate-900">
                Add Maintenance Reminder
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reminder modal"
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="space-y-1">
            <label htmlFor="rem-title" className="block text-xs font-bold text-slate-700">
              Reminder Title
            </label>
            <input
              id="rem-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Inspect rooftop drainage & parapet flashing"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="rem-service" className="block text-xs font-bold text-slate-700">
                Related Service
              </label>
              <select
                id="rem-service"
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="rem-urgency" className="block text-xs font-bold text-slate-700">
                Priority
              </label>
              <select
                id="rem-urgency"
                value={urgency}
                onChange={(e) =>
                  setUrgency(e.target.value as MaintenanceReminder["urgency"])
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                <option value="high">High (Urgent)</option>
                <option value="medium">Medium</option>
                <option value="low">Low (Routine)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="rem-season" className="block text-xs font-bold text-slate-700">
              Schedule / Season
            </label>
            <input
              id="rem-season"
              type="text"
              required
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              placeholder="e.g., Pre-Monsoon (April)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="rem-tip" className="block text-xs font-bold text-slate-700">
              Inspection Checklist / Note
            </label>
            <textarea
              id="rem-tip"
              rows={3}
              value={tip}
              onChange={(e) => setTip(e.target.value)}
              placeholder="Clear leaves from roof outlets, check silicone around solar brackets..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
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
              className="inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800 cursor-pointer"
            >
              <BellPlus className="h-3.5 w-3.5" />
              Save Reminder
            </button>
          </div>
        </form>
      </div>
    </ModalShell>
  );
}
