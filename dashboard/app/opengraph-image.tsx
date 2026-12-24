// language: TypeScript, dashboard — Open Graph social share banner (premium OG image)
export const runtime = 'edge';

import { ImageResponse } from 'next/og';

export default async function() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 1200,
          height: 630,
          background: 'linear-gradient(135deg, #0a0a0f 0%, #11141A 50%, #0a0a0f 100%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'Manrope, sans-serif',
          color: '#F5F6F8',
        }}
      >
        <div
          style={{
            width: 120,
            height: 40,
            background: 'linear-gradient(90deg, #E31B2F, #FF3347)',
            borderRadius: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 40,
            boxShadow: '0 0 40px rgba(227, 27, 47, 0.4)',
          }}
        >
          <div
            style={{
              fontSize: 24,
              fontWeight: 900,
              color: '#0a0a0f',
              letterSpacing: -1,
              display: 'flex',
              gap: 8,
            }}
          >
            <span style={{ color: '#E31B2F' }}>LEGIT</span>
            <span style={{ color: '#FF3347' }}>X</span>
            <span style={{ color: '#F5F6F8' }}>BOTS</span>
          </div>
        </div>
        <div
          style={{
            fontSize: 48,
            fontWeight: 900,
            lineHeight: 1.1,
            textAlign: 'center',
            marginBottom: 24,
          }}
        >
          <span style={{ color: '#F5F6F8' }}>Premium Discord </span>
          <span style={{ color: '#E31B2F' }}>Dashboard</span>
        </div>
        <div
          style={{
            fontSize: 20,
            color: '#969DAA',
            textAlign: 'center',
            maxWidth: 900,
            lineHeight: 1.5,
          }}
        >
          Manage SECURE AIM X, AIM MUSIC, AIM STAY & AIM TALKS from one professional console.
        </div>
        <div
          style={{
            marginTop: 50,
            display: 'flex',
            gap: 20,
          }}
        >
          {[ 'SECURE AIM X', 'AIM MUSIC', 'AIM STAY', 'AIM TALKS' ].map((bot) => (
            <div
              key={bot}
              style={{
                width: 100,
                height: 4,
                background: '#E31B2F',
                borderRadius: 2,
                opacity: 0.6,
              }}
            />
          ))}
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    },
  );
}
