import { ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { isSafeHttpUrl, type Contact, type LocaleCode } from "@shared/index";
import { FallbackBadge } from "./CitizenGuideHelpers";
import { pickLocalized, resolveContactMapsHref } from "./citizenGuideUtils";

interface CitizenContactsSectionProps {
  contacts: Contact[];
  locale: LocaleCode;
  contactsTitle: string;
  openOfficial: string;
  openInMaps: string;
  enFallback: string;
}

export function CitizenContactsSection({
  contacts,
  locale,
  contactsTitle,
  openOfficial,
  openInMaps,
  enFallback,
}: CitizenContactsSectionProps) {
  if (contacts.length === 0) return null;

  return (
    <section className="space-y-2.5 pt-1">
      <h2 className="px-0.5 text-[16px] font-semibold text-[var(--cz-text-primary)]">
        {contactsTitle}
      </h2>
      <div className="space-y-3">
        {contacts.map((ct) => {
          const lbl = pickLocalized(ct.label, locale);
          const addr = pickLocalized(ct.address, locale);
          const mapsHref = resolveContactMapsHref(ct, addr.text);
          const isPhone =
            ct.type === "phone" ||
            ct.type === "hotline" ||
            ct.type === "whatsapp";
          const isEmail = ct.type === "email";
          const isWeb = ct.type === "website" && isSafeHttpUrl(ct.value);
          return (
            <div
              key={ct.id}
              className="space-y-2 rounded-[24px] border border-[var(--cz-border-subtle)] bg-[var(--cz-bg-surface)] p-4"
            >
              <div className="text-[15px] font-semibold text-[var(--cz-text-primary)]">
                {lbl.text}
                <FallbackBadge show={lbl.isFallback} label={enFallback} />
              </div>
              {ct.hours && (
                <div className="text-[13.5px] text-[var(--cz-text-body)]">
                  {ct.hours}
                </div>
              )}
              {addr.text && (
                <div className="flex items-start gap-1.5 text-[13.5px] text-[var(--cz-text-body)]">
                  <MapPin
                    size={14}
                    strokeWidth={1.9}
                    className="mt-0.5 shrink-0 text-[var(--cz-text-muted)]"
                  />
                  <span>{addr.text}</span>
                </div>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                {isPhone && (
                  <a
                    href={`tel:${ct.value.replace(/\s+/g, "")}`}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--cz-bg-field)] px-4 py-1.5 text-[13px] font-semibold tabular-nums text-[var(--cz-text-link)]"
                  >
                    <Phone size={14} strokeWidth={2} />
                    <span>{ct.value}</span>
                  </a>
                )}
                {isEmail && (
                  <a
                    href={`mailto:${ct.value}`}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--cz-bg-field)] px-4 py-1.5 text-[13px] font-semibold text-[var(--cz-text-link)]"
                  >
                    <Mail size={14} strokeWidth={2} />
                    <span>{ct.value}</span>
                  </a>
                )}
                {isWeb && (
                  <a
                    href={ct.value}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--cz-bg-field)] px-4 py-1.5 text-[13px] font-semibold text-[var(--cz-text-link)]"
                  >
                    <ExternalLink size={14} strokeWidth={2} />
                    <span>{openOfficial}</span>
                  </a>
                )}
                {mapsHref && (
                  <a
                    href={mapsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--cz-bg-field)] px-4 py-1.5 text-[13px] font-semibold text-[var(--cz-text-link)]"
                  >
                    <MapPin size={14} strokeWidth={2} />
                    <span>{openInMaps}</span>
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
