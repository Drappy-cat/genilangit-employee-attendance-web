import { ImageResponse } from 'next/og';

export const size = {
  width: 180,
  height: 180,
};

export const contentType = 'image/png';

export default function AppleIcon() {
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
        }}
      >
        <svg width={112} height={112} viewBox="0 0 24 24" fill="none">
          <path
            d="M12 2L6.5 9.5h3.2L5 15.5h3.6L4.5 20h6.5v2.5h2V20h6.5l-4.1-4.5H19l-4.7-6h3.2L12 2z"
            fill="#ffffff"
          />
        </svg>
      </div>
    ),
    size
  );
}
