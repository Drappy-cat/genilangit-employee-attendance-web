import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export function generateImageMetadata() {
  return [
    {
      contentType: 'image/png',
      size: { width: 192, height: 192 },
      id: '192',
      alt: 'GENILANGIT HRIS 192x192 Icon',
    },
    {
      contentType: 'image/png',
      size: { width: 512, height: 512 },
      id: '512',
      alt: 'GENILANGIT HRIS 512x512 Icon',
    },
  ];
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const iconId = String(await id);
  const px = iconId === '512' ? 512 : 192;
  const imgPx = Math.round(px * 0.88);
  const logoBase64 = readFileSync(
    join(process.cwd(), 'public/images/logo/logo-genilangit-ikon-bulat-lengkap.png')
  ).toString('base64');

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#0F381E',
          borderRadius: Math.round(px * 0.5),
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`data:image/png;base64,${logoBase64}`}
          alt="GENILANGIT HRIS"
          width={imgPx}
          height={imgPx}
          style={{ borderRadius: '50%' }}
        />
      </div>
    ),
    { width: px, height: px }
  );
}
