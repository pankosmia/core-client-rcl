export const COPYRIGHT_OPTIONS = [
  "unspecified",
  "public-domain",
  "free",
  "builder",
];

export const COPYRIGHT_OPTION_LABELS = {
  unspecified: "unspecified",
  "public-domain": "public_domain",
  free: "free",
  builder: "copyright_builder",
};

export const COPYRIGHT_LICENSES = [
  { value: "CC BY", versioned: true },
  { value: "CC BY-SA", versioned: true },
  { value: "CC BY-NC", versioned: true },
  { value: "CC BY-NC-SA", versioned: true },
  { value: "CC BY-ND", versioned: true },
  { value: "CC BY-NC-ND", versioned: true },
  {
    value: "all_rights_reserved",
    versioned: false,
    i18n: true,
  },
];

export const COPYRIGHT_VERSIONS = ["4.0", "3.0", "2.5", "2.0", "1.0"];

export const EMPTY_COPYRIGHT = {
  free_text: "",
  author_name: "",
  year: "",
  license: "",
  version: "4.0",
  order: "holder_first",
};

export const YEAR_REGEX = /^\d{4}(-\d{4})?$/;

/* ---------- Fixed texts (i18n) ---------- */

// i18n key -> canonical English value (the one that gets saved)
export const COPYRIGHT_FIXED_TEXTS = {
  unspecified: "Unspecified",
  public_domain: "Public Domain",
  all_rights_reserved: "All Rights Reserved",
};

// With a translator -> localized text (display)
// Without a translator -> canonical English (storage)
const fixedText = (key, t) => (t ? t(key) : COPYRIGHT_FIXED_TEXTS[key]);

/* ---------- State -> string ---------- */

export function buildCopyrightString(option, c, t) {
  switch (option) {
    case "unspecified":
      return fixedText("unspecified", t);

    case "public-domain":
      return fixedText("public_domain", t);

    case "free": {
      const text = c?.free_text?.trim();
      return text ? `© ${text}` : "";
    }

    case "builder": {
      const holder = c.author_name.trim();
      const year = c.year.trim();

      if (!holder || !YEAR_REGEX.test(year)) return "";

      const license = COPYRIGHT_LICENSES.find((l) => l.value === c.license);

      if (license?.versioned && !c.version) return "";

      const licenseName = license?.i18nKey ? t(license.value) : license?.value;
      const licenseText = license
        ? license.i18n
          ? fixedText(license.value, t)
          : license.versioned
            ? `${license.value} ${c.version}`
            : license.value
        : "";

      const who =
        c.order === "year_first" ? `${year} ${holder}` : `${holder} ${year}`;

      return `© ${who}${licenseText ? `, ${licenseText}` : ""}`;
    }

    default:
      return "";
  }
}

// Validity doesn't depend on language, so no translator here
export const isCopyrightValid = (option, c) =>
  buildCopyrightString(option, c) !== "";

/* ---------- string -> state ---------- */

export function parseCopyright(raw) {
  const text = (raw ?? "").trim();
  const base = { ...EMPTY_COPYRIGHT };

  if (
    !text ||
    text === "?" ||
    /^unspecified$/i.test(text) ||
    /^%%.*%%$/.test(text)
  ) {
    return {
      optionCopyright: "unspecified",
      copyright: base,
    };
  }

  if (/public domain|cc0/i.test(text)) {
    return {
      optionCopyright: "public-domain",
      copyright: base,
    };
  }

  const free_text = text.replace(/^(copyright\s*)?©\s*/i, "").trim();

  if (!free_text) {
    return {
      optionCopyright: "unspecified",
      copyright: base,
    };
  }

  return {
    optionCopyright: "free",
    copyright: { ...base, free_text },
  };
}
