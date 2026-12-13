import { describe, expect, it } from 'vitest';
import { DEFAULT_TOGGLES, downloadHref, newResourceDraft, withDefaults } from '../src/lib/resource';
import { resourceInputSchema } from '../src/lib/schema';

const ID = '1AbCdEfGhIjKlMnOpQrStUvWxYz012345';

describe('downloadHref', () => {
  it('archivo de Drive → descarga directa', () => {
    const d = `https://drive.google.com/uc?export=download&id=${ID}`;
    expect(downloadHref(`https://drive.google.com/file/d/${ID}/view?usp=sharing`)).toBe(d);
    expect(downloadHref(`drive.google.com/file/d/${ID}/view`)).toBe(d);
    expect(downloadHref(`https://drive.google.com/open?id=${ID}`)).toBe(d);
    expect(downloadHref(`https://drive.google.com/file/d/${ID}/view?resourcekey=0-abc`)).toBe(`${d}&resourcekey=0-abc`);
  });
  it('Docs, Slides y Sheets → PDF', () => {
    expect(downloadHref(`https://docs.google.com/document/d/${ID}/edit?usp=sharing`)).toBe(`https://docs.google.com/document/d/${ID}/export?format=pdf`);
    expect(downloadHref(`https://docs.google.com/presentation/d/${ID}/edit`)).toBe(`https://docs.google.com/presentation/d/${ID}/export?format=pdf`);
  });
  it('carpetas y otros enlaces se abren tal cual; los no válidos se ignoran', () => {
    expect(downloadHref(`https://drive.google.com/drive/folders/${ID}`)).toBe(`https://drive.google.com/drive/folders/${ID}`);
    expect(downloadHref('https://ejemplo.com/guia.pdf')).toBe('https://ejemplo.com/guia.pdf');
    expect(downloadHref('javascript:alert(1)')).toBeUndefined();
    expect(downloadHref('')).toBeUndefined();
  });
});

describe('sección Descargar guía', () => {
  it('apagada por defecto, también en recursos antiguos', () => {
    expect(DEFAULT_TOGGLES.download).toBe(false);
    expect(newResourceDraft().toggles.download).toBe(false);
    expect(withDefaults({ toggles: { video: true } as unknown as typeof DEFAULT_TOGGLES }).toggles.download).toBe(false);
  });
  it('el servidor guarda enlace, textos e interruptor', () => {
    const out = resourceInputSchema.parse({
      ...newResourceDraft(),
      keyword: 'guia',
      slug: 'mi-guia',
      downloadUrl: `https://drive.google.com/file/d/${ID}/view`,
      toggles: { download: true },
    });
    expect(out.downloadUrl).toContain(ID);
    expect(out.downloadBtnText).toBe('Descargar guía');
    expect(out.toggles.download).toBe(true);
    expect(out.toggles.video).toBe(true);
  });
});
