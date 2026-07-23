declare module 'xlsx' {
  interface WorkBook {
    SheetNames: string[];
    Sheets: { [key: string]: WorkSheet };
    Props: {
      title?: string;
      subject?: string;
      creator?: string;
    };
  }

  interface WorkSheet {
    [key: string]: CellObject | undefined;
    '!ref'?: string;
    '!cols'?: ColInfo[];
    '!rows'?: RowInfo[];
    '!merges'?: Range[];
  }

  interface CellObject {
    v: string | number | boolean | Date | null;
    t?: 's' | 'n' | 'b' | 'd' | 'e' | 'z';
    f?: string;
    r?: string;
    h?: string;
    w?: string;
    z?: string;
    s?: { numFmt?: string };
  }

  interface ColInfo {
    wch?: number;
    wpx?: number;
    width?: number;
    hidden?: boolean;
  }

  interface RowInfo {
    hpx?: number;
    hpt?: number;
    hidden?: boolean;
  }

  interface Range {
    s: { r: number; c: number };
    e: { r: number; c: number };
  }

  export const utils: {
  json_to_sheet<T>(data: T[], opts?: { header?: string[] }): WorkSheet;
  book_new(): WorkBook;
  book_append_sheet(wb: WorkBook, ws: WorkSheet, name: string): void;
  decode_range(range: string): Range;
  encode_cell(cell: { r: number; c: number }): string;
  sheet_to_json<T>(ws: WorkSheet, opts?: { header?: string[] | number }): T[];
  sheet_to_csv(ws: WorkSheet, opts?: { FS?: string; RS?: string }): string;
};

  export function writeFile(wb: WorkBook, filename: string, opts?: { bookType?: string }): void;
  export function readFile(filename: string, opts?: { type?: string }): WorkBook;
  export function read(data: string | ArrayBuffer, opts?: { type?: string }): WorkBook;
}
