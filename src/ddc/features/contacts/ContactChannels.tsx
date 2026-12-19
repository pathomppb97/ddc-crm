import { Mail, MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useText } from "../fulfillment/presentation";
import {
  contactEmails,
  contactPhones,
  lineHref,
  type ContactLike,
} from "./contactView";

/**
 * Call / LINE / e-mail buttons of a contact. Every target is a real link
 * (tel:, LINE, mailto:) so a phone opens the dialler directly.
 */
export function ContactChannels({
  contact,
  limit,
  showEmail = false,
}: {
  contact: ContactLike;
  /** Maximum number of phone buttons (list rows show fewer). */
  limit?: number;
  showEmail?: boolean;
}) {
  const t = useText();
  const phones = contactPhones(contact, t).slice(0, limit);
  const line = lineHref(contact.line_id);
  const emails = showEmail ? contactEmails(contact, t) : [];
  if (!phones.length && !line && !emails.length)
    return (
      <span className="text-sm text-muted-foreground">
        {t("ยังไม่มีเบอร์โทร", "No phone number")}
      </span>
    );
  return (
    <div className="flex flex-wrap gap-2">
      {phones.map((phone) => (
        <Button
          key={phone.href}
          variant="outline"
          className="min-h-11 gap-2"
          nativeButton={false}
          render={
            <a
              href={phone.href}
              aria-label={t(
                `โทร ${phone.label} (${phone.kind})`,
                `Call ${phone.label} (${phone.kind})`,
              )}
            />
          }
        >
          <Phone aria-hidden="true" />
          <span className="tabular-nums">{phone.label}</span>
        </Button>
      ))}
      {line ? (
        <Button
          variant="outline"
          className="min-h-11 max-w-full gap-2"
          nativeButton={false}
          render={<a href={line} target="_blank" rel="noopener noreferrer" />}
        >
          <MessageCircle aria-hidden="true" />
          <span className="truncate">
            LINE {String(contact.line_id).trim()}
          </span>
        </Button>
      ) : null}
      {emails.map((email) => (
        <Button
          key={email.href}
          variant="outline"
          className="min-h-11 max-w-full min-w-0 gap-2"
          nativeButton={false}
          render={<a href={email.href} />}
        >
          <Mail aria-hidden="true" />
          <span className="truncate">{email.label}</span>
        </Button>
      ))}
    </div>
  );
}
