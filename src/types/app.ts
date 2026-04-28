// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Stammdaten {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kunden_csv?: string;
    ansprechpartner_csv?: string;
    artikel_csv?: string;
    bezeichnung?: string;
    stand_datum?: string; // Format: YYYY-MM-DD oder ISO String
    bemerkung?: string;
  };
}

export interface Angebote {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    anfrage_pdf?: string;
    stammdaten_ref?: string; // applookup -> URL zu 'Stammdaten' Record
    vorgangsnummer?: string;
    anfrage_datum?: string; // Format: YYYY-MM-DD oder ISO String
    kunde_bezeichnung?: string;
    kunde_kd_id?: string;
    ansprechpartner_nachname?: string;
    ansprechpartner_vorname?: string;
    ansprechpartner_kv_id?: string;
    ergebnis_json?: string;
    notizen?: string;
  };
}

export const APP_IDS = {
  STAMMDATEN: '69f08d90baa2c0231075b37a',
  ANGEBOTE: '69f08d9483ddc35b8f2228a1',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'stammdaten': {
    'kunden_csv': 'string/textarea',
    'ansprechpartner_csv': 'string/textarea',
    'artikel_csv': 'string/textarea',
    'bezeichnung': 'string/text',
    'stand_datum': 'date/date',
    'bemerkung': 'string/textarea',
  },
  'angebote': {
    'anfrage_pdf': 'file',
    'stammdaten_ref': 'applookup/select',
    'vorgangsnummer': 'string/text',
    'anfrage_datum': 'date/date',
    'kunde_bezeichnung': 'string/text',
    'kunde_kd_id': 'string/text',
    'ansprechpartner_nachname': 'string/text',
    'ansprechpartner_vorname': 'string/text',
    'ansprechpartner_kv_id': 'string/text',
    'ergebnis_json': 'string/textarea',
    'notizen': 'string/textarea',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateStammdaten = StripLookup<Stammdaten['fields']>;
export type CreateAngebote = StripLookup<Angebote['fields']>;