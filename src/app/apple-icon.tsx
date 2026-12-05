import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const size = {
  width: 180,
  height: 180,
};

export const contentType = 'image/png';

export default function AppleIcon() {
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
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`data:image/png;base64,${logoBase64}`}
          alt="GENILANGIT HRIS"
          width={154}
          height={154}
          style={{ borderRadius: '50%' }}
        />
      </div>
    ),
    size
  );
}
