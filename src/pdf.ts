import type { Report } from './model';
export type ReportHead = { operator: string; position: string; hospital: string; period: string; made: string };
/** The installed iPhone build has no page to draw on yet. */
export const canReport = false;
export async function makePdf(_head: ReportHead, _report: Report, _withList: boolean): Promise<{ file: Blob; pages: number }> { throw new Error('not available'); }
