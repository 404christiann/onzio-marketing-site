const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// The 30 here is the phone's maxLength below.
const PHONE = /^[+()\d.\-\s]{7,30}$/;
const MAX = { name: 80, email: 254, phone: 30 } as const;

/** What the contact form accepts, for the inputs in the browser and for /api/contact. */
export const contactFields = {
  name: {
    maxLength: MAX.name,
    isValid: (value: string) => {
      const name = value.trim();
      return name.length >= 2 && name.length <= MAX.name;
    },
  },
  email: {
    maxLength: MAX.email,
    isValid: (value: string) => {
      // The server keeps the address lowercased, so it measures the length that way too.
      const email = value.trim().toLowerCase();
      return EMAIL.test(email) && email.length <= MAX.email;
    },
  },
  phone: {
    maxLength: MAX.phone,
    isValid: (value: string) => {
      const phone = value.trim();
      return PHONE.test(phone) && phone.replace(/\D/g, "").length >= 7;
    },
  },
} as const;

export type ContactField = keyof typeof contactFields;

export const isContactField = (name: string): name is ContactField => Object.hasOwn(contactFields, name);
