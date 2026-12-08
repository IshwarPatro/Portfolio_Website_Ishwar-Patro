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
      className="pixel-box w-full bg-[#060914] border-2 border-[#a855f7]/60 text-slate-100 font-mono-code"
    >
      {/* Console Header */}
      <div className="px-4 sm:px-5 py-3.5 bg-[#0b0f1f] border-b-2 border-[#a855f7]/40 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Radio className="w-4 h-4 text-[#a855f7]" />
          <h3 className="font-pixel text-[11px] sm:text-xs text-white tracking-wider">
            DIRECT TRANSMISSION CONSOLE
          </h3>
        </div>
        <span className="text-[10px] px-2 py-0.5 bg-[#39ff14]/15 border border-[#39ff14]/50 text-[#39ff14] font-bold">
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
              className="min-h-[44px] w-full bg-[#04060d] border-2 border-white/20 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#00f0ff] focus:outline-none transition-colors"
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
              className="min-h-[44px] w-full bg-[#04060d] border-2 border-white/20 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#00f0ff] focus:outline-none transition-colors"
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
            className="resize-none w-full min-h-[110px] bg-[#04060d] border-2 border-white/20 px-3 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-[#00f0ff] focus:outline-none transition-colors"
          />
        </div>
      </div>

      {/* Console Footer */}
      <div className="px-4 sm:px-6 py-4 bg-[#080c18] border-t-2 border-white/10 flex flex-wrap items-center justify-between gap-3">
        <span className="text-[10px] text-slate-400">
          LAT 12.9716° N / LON 77.5946° E · BANGALORE, INDIA
        </span>
        <button
          type="submit"
          className="min-h-[44px] px-5 py-2.5 bg-[#ffb000] hover:bg-[#ffc933] border-2 border-[#fff7ed] text-black font-pixel text-[10px] inline-flex items-center justify-center gap-2 shadow-[4px_4px_0px_#000] active:translate-y-0.5 transition-transform cursor-pointer w-full sm:w-auto"
        >
          <Send className="w-3.5 h-3.5" />
          <span>TRANSMIT MESSAGE</span>
        </button>
      </div>
    </form>
  );
};

export default ContactForm;
