import { describe, expect, it } from 'vitest';
import { videoEmbedUrl, videoThumbUrl } from '../src/lib/resource';

const yt = (id: string, extra = '') => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1${extra}`;

describe('videoEmbedUrl', () => {
  it('YouTube en todos sus formatos', () => {
    expect(videoEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(yt('dQw4w9WgXcQ'));
    expect(videoEmbedUrl('https://youtu.be/dQw4w9WgXcQ?si=abc123')).toBe(yt('dQw4w9WgXcQ'));
    expect(videoEmbedUrl('youtube.com/shorts/abcDEF12345')).toBe(yt('abcDEF12345'));
    expect(videoEmbedUrl('https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=1m30s')).toBe(yt('dQw4w9WgXcQ', '&start=90'));
    expect(videoEmbedUrl('https://www.youtube.com/live/dQw4w9WgXcQ')).toBe(yt('dQw4w9WgXcQ'));
    expect(videoEmbedUrl('https://www.youtube.com/@canal')).toBeNull();
  });
  it('Vimeo, también privado', () => {
    expect(videoEmbedUrl('https://vimeo.com/123456789')).toBe('https://player.vimeo.com/video/123456789?autoplay=1&playsinline=1');
    expect(videoEmbedUrl('https://vimeo.com/123456789/abcdef1234')).toBe('https://player.vimeo.com/video/123456789?autoplay=1&playsinline=1&h=abcdef1234');
  });
  it('Loom', () => {
    expect(videoEmbedUrl('https://www.loom.com/share/0123456789abcdef0123456789abcdef')).toBe('https://www.loom.com/embed/0123456789abcdef0123456789abcdef?autoplay=1');
  });
  it('otros enlaces no se insertan', () => {
    expect(videoEmbedUrl('https://drive.google.com/file/d/xyz')).toBeNull();
    expect(videoEmbedUrl('javascript:alert(1)')).toBeNull();
    expect(videoEmbedUrl('')).toBeNull();
  });
});

import { youtubeInfo } from '../src/lib/resource';
describe('youtubeInfo', () => {
  it('extrae id e inicio', () => {
    expect(youtubeInfo('https://youtu.be/dQw4w9WgXcQ?t=90')).toEqual({ id: 'dQw4w9WgXcQ', start: 90 });
    expect(youtubeInfo('https://vimeo.com/123')).toBeNull();
  });
});

describe('videoThumbUrl', () => {
  it('usa la miniatura de YouTube cuando no hay imagen', () => {
    expect(videoThumbUrl('https://youtu.be/dQw4w9WgXcQ?t=30')).toBe('https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
  });
  it('devuelve null para otros enlaces', () => {
    expect(videoThumbUrl('https://vimeo.com/123')).toBeNull();
    expect(videoThumbUrl('')).toBeNull();
  });
});
