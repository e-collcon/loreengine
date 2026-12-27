/** Only hosted QA receives a browser-local pack. The standalone capture
 * harness still serves its private fixtures at the original URLs. */
export function proofInput(path: string): Promise<Response> {
  if (!path.startsWith('/calibration/') || !document.querySelector('meta[name="qa-revision"]')) return fetch(path);
  const host = window.frameElement?.ownerDocument.defaultView as
    (Window & { qaImage?: (path: string) => Uint8Array | undefined }) | undefined;
  const data = host?.qaImage?.(path.slice('/calibration/'.length));
  if (!data) throw Error('Open QA home and choose the private White Noon pack first.');
  return Promise.resolve(new Response(data.slice(), { headers: { 'Content-Type': 'image/png' } }));
}
