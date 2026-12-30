import { whatsAppChatOf } from "./guestPhone";
import { TEXTS } from "./texts";

interface WhatsAppLinkProps {
  phone: string;
}

export function WhatsAppLink({ phone }: WhatsAppLinkProps) {
  const chatAddress = whatsAppChatOf(phone);

  if (!chatAddress) {
    return (
      <div className="whatsapp">
        <button type="button" disabled>
          {TEXTS.writeToWhatsApp}
        </button>
        <p className="hint">{phone.trim() === "" ? TEXTS.whatsAppNeedsPhone : TEXTS.whatsAppNeedsFullPhone}</p>
      </div>
    );
  }

  return (
    <div className="whatsapp">
      <a href={chatAddress} target="_blank" rel="noreferrer">
        {TEXTS.writeToWhatsApp}
      </a>
    </div>
  );
}
