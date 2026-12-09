"use client";

import React, { useState } from "react";
import { Send, CheckCircle2 } from "lucide-react";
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
    const subject = encodeURIComponent(`Inquiry from ${name || "Visitor"}`);
    const body = encodeURIComponent(
      `Hello Ishwar,\n\n${message}\n\n---\n${name}\n${senderEmail}`
    );

    window.location.href = `mailto:${recipient}?subject=${subject}&body=${body}`;
    setSubmitted(true);
  };

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-5 font-ui">
      {submitted && (
        <div className="p-3.5 rounded-xl bg-[#CFEAE0]/10 border border-[#CFEAE0]/30 flex items-center gap-2.5 text-sm text-[#CFEAE0]">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Mail client opened for {portfolioConfig.email}.</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="name" className="text-xs text-[#CFEAE0]/80 font-medium">
            Name
          </label>
          <input
            id="name"
            type="text"
            name="name"
            required
            placeholder="Your name or company"
            className="ocean-input min-h-[46px] w-full px-3.5 py-2.5 text-sm text-[#F0EFE0] placeholder:text-[#CFEAE0]/40 focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="email" className="text-xs text-[#CFEAE0]/80 font-medium">
            Email
          </label>
          <input
            id="email"
            type="email"
            name="SenderEmail"
            required
            placeholder="you@company.com"
            className="ocean-input min-h-[46px] w-full px-3.5 py-2.5 text-sm text-[#F0EFE0] placeholder:text-[#CFEAE0]/40 focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="message" className="text-xs text-[#CFEAE0]/80 font-medium">
          Message
        </label>
        <textarea
          id="message"
          name="message"
          required
          rows={4}
          placeholder="Tell me about the role or project..."
          className="ocean-input resize-none w-full min-h-[120px] px-3.5 py-3 text-sm text-[#F0EFE0] placeholder:text-[#CFEAE0]/40 focus:outline-none"
        />
      </div>

      <button
        type="submit"
        className="ocean-btn-primary min-h-[46px] px-6 py-2.5 font-heading font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
      >
        <span>Send Message</span>
        <Send className="w-4 h-4" />
      </button>
    </form>
  );
};

export default ContactForm;
