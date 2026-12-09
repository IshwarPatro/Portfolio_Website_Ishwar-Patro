"use client";

import React, { useState } from "react";
import { Send, CheckCircle2, Radio } from "lucide-react";
import { portfolioConfig } from "@/config/portfolio.config";

const ContactForm = () => {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const senderEmail = formData.get("SenderEmail") as string;
    const message = formData.get("message") as string;

    const recipient = portfolioConfig.email || "ishwarpatro000@gmail.com";
    const subject = encodeURIComponent(`Portfolio Inquiry from ${name || "Visitor"}`);
    const body = encodeURIComponent(
      `Hello Ishwar,\n\n${message}\n\n---\nSender: ${name}\nEmail: ${senderEmail}`
    );

    window.location.href = `mailto:${recipient}?subject=${subject}&body=${body}`;
    setSubmitted(true);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="skeuo-chassis w-full text-slate-100 font-mono-code"
    >
      {/* Console Header */}
      <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-b from-[#1f283d] to-[#111726] border-b-2 border-black/80 flex flex-wrap items-center justify-between gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
        <div className="flex items-center gap-2.5">
          <span className="skeuo-led skeuo-led-green w-3 h-3" />
          <Radio className="w-4 h-4 text-[#a855f7]" />
          <h3 className="font-pixel text-[11px] sm:text-xs text-white tracking-wider">
            DIRECT TRANSMISSION CONSOLE
          </h3>
        </div>
        <span className="skeuo-screen text-[10px] px-2.5 py-1 text-[#39ff14] font-bold tracking-wider">
          CHANNEL OPEN
        </span>
      </div>

      {/* Form Body */}
      <div className="p-4 sm:p-6 space-y-4">
        <p className="text-xs text-slate-300 leading-relaxed">
          Send a hiring inquiry, freelance brief, or engineering collaboration packet directly to{" "}
          <span className="text-[#00f0ff] font-semibold">{portfolioConfig.email}</span>.
        </p>

        {submitted && (
          <div className="p-3 bg-[#061812] border-2 border-[#39ff14]/70 flex items-center gap-2.5 text-xs text-[#39ff14]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              TRANSMISSION INITIATED // Mail client opened for {portfolioConfig.email}.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="name" className="text-[11px] uppercase tracking-wider text-slate-300 font-bold">
              YOUR NAME / ORGANIZATION *
            </label>
            <input
              id="name"
              type="text"
              name="name"
              required
              placeholder="e.g. Hiring Manager / Engineering Lead"
              className="skeuo-input min-h-[44px] w-full px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-[11px] uppercase tracking-wider text-slate-300 font-bold">
              YOUR EMAIL ADDRESS *
            </label>
            <input
              id="email"
              type="email"
              name="SenderEmail"
              required
              placeholder="name@company.com"
              className="skeuo-input min-h-[44px] w-full px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="message" className="text-[11px] uppercase tracking-wider text-slate-300 font-bold">
            TRANSMISSION MESSAGE *
          </label>
          <textarea
            id="message"
            placeholder="Share role details, project requirements, or collaboration ideas..."
            name="message"
            required
            rows={4}
            className="skeuo-input resize-none w-full min-h-[110px] px-3 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Console Footer */}
      <div className="px-4 sm:px-6 py-4 bg-gradient-to-b from-[#121827] to-[#0a0e18] border-t-2 border-black/80 flex flex-wrap items-center justify-between gap-3">
        <span className="text-[10px] text-slate-400">
          LAT 12.9716° N / LON 77.5946° E · BANGALORE, INDIA
        </span>
        <button
          type="submit"
          className="skeuo-btn skeuo-btn-amber min-h-[44px] px-5 py-2.5 font-pixel text-[10px] inline-flex items-center justify-center gap-2 cursor-pointer w-full sm:w-auto"
        >
          <Send className="w-3.5 h-3.5" />
          <span>TRANSMIT MESSAGE</span>
        </button>
      </div>
    </form>
  );
};

export default ContactForm;
