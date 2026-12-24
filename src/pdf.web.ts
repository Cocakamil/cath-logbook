/**
 * The report is drawn page by page on a canvas and wrapped in a PDF. Drawing lets the phone's own fonts write
 * Arabic names correctly, which a plain PDF font cannot.
 */
import { MARK } from './Mark';
import { ROLES, type Report, type RoleRow } from './model';
import type { ReportHead } from './pdf';
import { BRAND, SERIF } from './theme';

export const canReport = true;
const W = 595, H = 842, M = 48, SCALE = 1654 / W, FOOT = H - 44;
const SANS = 'system-ui, -apple-system, sans-serif', GREY = '#6A605A', LINE = '#E5D8C3';
type Ctx = CanvasRenderingContext2D;

export async function makePdf(head: ReportHead, r: Report, withList: boolean): Promise<{ file: Blob; pages: number }> {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * SCALE); canvas.height = Math.round(H * SCALE);
  const ctx = canvas.getContext('2d')!;
  const font = (size: number, weight = 400, serif = false) => `${weight} ${size}px ${serif ? SERIF : SANS}`;
  const pages: ((c: Ctx) => void)[][] = [[]];
  let y = M;
  const draw = (f: (c: Ctx) => void) => { pages[pages.length - 1].push(f); };
  const text = (s: string, x: number, at: number, f: string, color: string = BRAND.charcoal, align: CanvasTextAlign = 'left') =>
    draw((c) => { c.font = f; c.fillStyle = color; c.textAlign = align; c.direction = 'ltr'; c.fillText(s, x, at); });
  const line = (at: number, x1 = M, x2 = W - M, color = LINE, w = 0.75) => draw((c) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(x1, at); c.lineTo(x2, at); c.stroke(); });
  const wrap = (s: string, f: string, width: number): string[] => {
    ctx.font = f;
    const out: string[] = [];
    let row = '';
    for (const word of s.split(' ')) {
      const next = row ? `${row} ${word}` : word;
      if (row && ctx.measureText(next).width > width) { out.push(row); row = word; } else row = next;
    }
    return [...out, row];
  };
  /** Starts a new page when `need` points do not fit. */
  const room = (need: number, again?: () => void) => { if (y + need > FOOT - 12) { pages.push([]); y = M; again?.(); } };
  const title = (s: string, keep: number) => { room(34 + keep); y += 26; text(s, M, y, font(14, 700, true)); y += 8; };

  // head
  const k = 46 / MARK.box[3];
  draw((c) => {
    c.save(); c.translate(W - M - MARK.box[2] * k, M - 6); c.scale(k, k); c.translate(-MARK.box[0], -MARK.box[1]);
    c.fillStyle = BRAND.charcoal; c.fill(new Path2D(MARK.letter)); c.fillStyle = BRAND.oxblood; c.fill(new Path2D(MARK.beat)); c.restore();
  });
  y += 16; text('Interventional cardiology logbook', M, y, font(21, 700, true));
  for (const s of [head.operator, head.position, head.hospital].filter(Boolean)) for (const part of wrap(s, font(11), W - 2 * M - 70)) { y += 17; text(part, M, y, font(11)); }
  y += 17; text(head.period, M, y, font(11), GREY);
  y += 16; line(y, M, W - M, BRAND.oxblood, 1.5);

  // main numbers
  const boxes: [string, number][] = [['Cases', r.total.total], ...ROLES.map((x, i): [string, number] => [x, r.total.counts[i]])];
  boxes.forEach(([name, n], i) => { const x = M + (i * (W - 2 * M)) / 4; text(String(n), x, y + 34, font(24, 700, true), i ? BRAND.charcoal : BRAND.oxblood); text(name, x, y + 50, font(9.5), GREY); });
  y += 58;
  const small = [r.supervision.length ? `Supervision: ${r.supervision.map(([n, v]) => `${n.toLowerCase()} ${v}`).join(', ')}.` : '', r.incomplete ? `${r.incomplete} ${r.incomplete === 1 ? 'case still has' : 'cases still have'} details to complete.` : ''].filter(Boolean).join(' ');
  if (small) { y += 12; text(small, M, y, font(9.5), GREY); }

  const cols = [W - M - 190, W - M - 118, W - M - 52, W - M];
  const roleTable = (name: string, rows: RoleRow[], note: string) => {
    if (!rows.length) return;
    const header = () => { y += 12; ['Primary', 'Second', 'Observer', 'Total'].forEach((h, i) => text(h, cols[i], y, font(9), GREY, 'right')); y += 5; line(y); };
    title(name, 50); header();
    for (const x of rows) {
      room(17, header); y += 12.5;
      text(x.name, M, y, font(10)); [...x.counts, x.total].forEach((n, i) => text(String(n), cols[i], y, font(10, i === 3 ? 700 : 400), BRAND.charcoal, 'right'));
      y += 4.5; line(y);
    }
    y += 12; text(note, M, y, font(8.5), GREY);
  };
  roleTable('Procedures', r.procedures, 'A case with several procedures counts once in each.');
  roleTable('Training categories', r.categories, 'One case can count in several categories.');
  title('Quality', 40); line(y);
  for (const [a, b] of r.quality) {
    const parts = wrap(b, font(10), 230);
    room(4.5 + 12.5 * parts.length); y += 12.5; text(a, M + (a.startsWith(' ') ? 12 : 0), y, font(10), a.startsWith(' ') ? GREY : BRAND.charcoal);
    parts.forEach((s, i) => { if (i) y += 12.5; text(s, W - M, y, font(10), BRAND.charcoal, 'right'); });
    y += 4.5; line(y);
  }
  y += 12; text('Percentages and medians use only cases where the item was recorded.', M, y, font(8.5), GREY);

  // signatures
  title('Signatures', 120);
  const half = (W - 2 * M - 28) / 2;
  [['Operator', head.operator], ['Supervisor', '']].forEach(([who, name], i) => {
    const x = M + i * (half + 28);
    text(who, x, y + 14, font(10, 600));
    [['Name', name], ['Signature', ''], ['Date', '']].forEach(([label, v], j) => { const at = y + 40 + j * 27; text(label, x, at, font(9), GREY); if (v) text(wrap(v, font(10), half - 56)[0], x + 52, at, font(10)); line(at + 4, x + 50, x + half, GREY, 0.5); });
  });
  y += 108;

  if (withList && r.list.length) {
    pages.push([]); y = M - 14;
    const at = { number: M, date: M + 34, procedures: M + 108, role: W - M - 164, supervision: W - M };
    const header = () => { y += 12; text('No.', at.number, y, font(9), GREY); text('Date', at.date, y, font(9), GREY); text('Procedures', at.procedures, y, font(9), GREY); text('Role', at.role, y, font(9), GREY); text('Supervision', at.supervision, y, font(9), GREY, 'right'); y += 5; line(y); };
    title('Cases', 40); header();
    for (const c of r.list) {
      const parts = wrap(c.procedures, font(9.5), at.role - at.procedures - 12);
      room(4.5 + 12 * parts.length, header); y += 12;
      text(c.number || '–', at.number, y, font(9.5)); text(c.date, at.date, y, font(9.5)); text(c.role, at.role, y, font(9.5)); text(c.supervision, at.supervision, y, font(9.5), BRAND.charcoal, 'right');
      parts.forEach((s, i) => { if (i) y += 12; text(s, at.procedures, y, font(9.5)); });
      y += 4.5; line(y);
    }
  }

  const images: Blob[] = [];
  for (const [i, ops] of pages.entries()) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ops.forEach((f) => f(ctx));
    ctx.font = font(8.5); ctx.fillStyle = GREY; ctx.direction = 'ltr';
    ctx.textAlign = 'left'; ctx.fillText(`Made on ${head.made}`, M, FOOT + 14);
    ctx.textAlign = 'right'; ctx.fillText(`Page ${i + 1} of ${pages.length}`, W - M, FOOT + 14);
    const b = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.92));
    if (!b) throw new Error('page not drawn');
    images.push(b);
  }
  const file = await wrapPages(images, canvas.width, canvas.height);
  canvas.width = 0;
  return { file, pages: pages.length };
}

/** A PDF whose pages are one JPEG each. */
async function wrapPages(images: Blob[], w: number, h: number): Promise<Blob> {
  const parts: BlobPart[] = [];
  const offsets: number[] = [];
  let size = 0;
  const add = (x: string | Blob) => { const b = typeof x === 'string' ? new TextEncoder().encode(x) : x; parts.push(b); size += b instanceof Blob ? b.size : b.length; };
  const object = (n: number, body: string) => { offsets[n] = size; add(`${n} 0 obj\n${body}\nendobj\n`); };
  add('%PDF-1.4\n%\u00e2\u00e3\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, `<< /Type /Pages /Count ${images.length} /Kids [${images.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
  images.forEach((b, i) => {
    const n = 3 + i * 3, content = `q ${W} 0 0 ${H} 0 0 cm /I Do Q`;
    object(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /I ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>`);
    offsets[n + 1] = size;
    add(`${n + 1} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${b.size} >>\nstream\n`); add(b); add('\nendstream\nendobj\n');
    object(n + 2, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  });
  const start = size, count = 3 + images.length * 3;
  add(`xref\n0 ${count}\n0000000000 65535 f \n${Array.from({ length: count - 1 }, (_, i) => `${String(offsets[i + 1]).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
