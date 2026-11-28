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
  const svgSize = Math.round(px * 0.62);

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
          borderRadius: Math.round(px * 0.2),
        }}
      >
        <svg width={svgSize} height={svgSize} viewBox="0 0 24 24" fill="none">
          <path
            d="M12 2L6.5 9.5h3.2L5 15.5h3.6L4.5 20h6.5v2.5h2V20h6.5l-4.1-4.5H19l-4.7-6h3.2L12 2z"
            fill="#ffffff"
          />
        </svg>
      </div>
    ),
    { width: px, height: px }
  );
}
