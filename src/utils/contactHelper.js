/**
 * Contact list integration & Stranger-Number detection helpers.
 * Uses the native Android Chrome Contact Picker API (navigator.contacts)
 * with a universal .vcf (vCard) file import fallback for iOS/Desktop.
 */

export function normalizePhone(phone) {
  const digits = (phone || '').replace(/\D/g, '');
  if (digits.length >= 10) {
    return digits.slice(-10);
  }
  return digits;
}

export function findMatchingContact(callerNumber, contacts) {
  const target = normalizePhone(callerNumber);
  if (!target || target.length < 6) return null;

  return (
    contacts.find((c) => {
      const saved = normalizePhone(c.phone);
      return saved && saved === target;
    }) || null
  );
}

export function isContactPickerSupported() {
  return (
    typeof navigator !== 'undefined' &&
    'contacts' in navigator &&
    'ContactsManager' in window
  );
}

export async function pickPhoneContacts() {
  if (!isContactPickerSupported()) {
    throw new Error(
      'Direct Contact Picker is supported on Chrome for Android (HTTPS). Use "Import .vcf" or add manually on this device.'
    );
  }

  const props = ['name', 'tel'];
  const selected = await navigator.contacts.select(props, { multiple: true });

  return selected
    .map((c, idx) => {
      const name = (c.name && c.name[0]) || 'Saved Contact';
      const phone = (c.tel && c.tel[0]) || '';
      if (!phone && !name) return null;
      return {
        id: `imp-${Date.now()}-${idx}`,
        name,
        relation: 'Phone Contact',
        phone,
        safeWord: '',
        backupQuestion: '',
      };
    })
    .filter(Boolean);
}

export function parseVcfContacts(vcfText) {
  const cards = vcfText.split(/BEGIN:VCARD/i).slice(1);
  const parsed = [];

  cards.forEach((card, idx) => {
    const fnMatch = card.match(/^FN[^:]*:(.*)$/im);
    const telMatch = card.match(/^TEL[^:]*:(.*)$/im);
    const name = fnMatch?.[1]?.trim();
    const phone = telMatch?.[1]?.trim();
    if (name || phone) {
      parsed.push({
        id: `vcf-${Date.now()}-${idx}`,
        name: name || 'Imported Contact',
        relation: 'Phone Contact',
        phone: phone || '',
        safeWord: '',
        backupQuestion: '',
      });
    }
  });

  return parsed;
}
