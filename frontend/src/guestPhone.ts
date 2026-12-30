const COUNTRY_CODE = "+996";
const LONGEST_LOCAL_NUMBER = 10;
const NOT_DIGITS = /\D/g;
const LEADING_ZEROS = /^0+/;
const WHATSAPP_CHAT = "https://wa.me/";

/**
 * Digits of a full international number. Numbers of Kyrgyzstan, Russia and Kazakhstan have a fixed length.
 * No country has the code 87 or 89: these are Russian and Kazakh numbers written with 8 instead of +7.
 */
const FULL_NUMBER = /^(996[1-9]\d{8}|7\d{10}|(?!996|7|87|89)[1-9]\d{7,14})$/;

/** Adds the country code to a local number: 502... and 0502... become +996 502... */
export function completePhone(phone: string, previousPhone: string): string {
  const isLastDigitErased = phone.trim() === COUNTRY_CODE && phone.length < previousPhone.length;
  if (isLastDigitErased) return "";

  const digits = phone.replace(NOT_DIGITS, "");
  if (digits === "" || phone.includes("+")) return phone;

  // A pasted number that is too long for a local one already has its country code.
  return digits.length > LONGEST_LOCAL_NUMBER
    ? `+${phone.trim()}`
    : `${COUNTRY_CODE} ${phone.trim().replace(/^0/, "")}`;
}

/** The address of the chat with the guest, or nothing when the number is not a full one. */
export function whatsAppChatOf(phone: string): string | undefined {
  const number = completePhone(phone, "").replace(NOT_DIGITS, "").replace(LEADING_ZEROS, "");
  return FULL_NUMBER.test(number) ? `${WHATSAPP_CHAT}${number}` : undefined;
}
