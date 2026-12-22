/**
 * Whether the stored PDFs can be served.
 *
 * On 7 Dec 2026 the Vercel Blob store that holds every PDF was suspended for
 * exceeding the Hobby plan's monthly allowance, after two full rebuilds in one
 * day, and every PDF URL answered 403. While this is false, the download links
 * offer Markdown only and the PDF routes send readers to the Markdown file
 * instead of a dead link. Set it back to true once the store is active again
 * (Vercel → Storage → stro-blob), and rebuild the collection PDFs, which were
 * refused mid-run.
 */
export const PDFS_AVAILABLE = false
