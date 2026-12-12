'use client';

import React, { useId } from 'react';
import { circleColors, defaultCircleColor } from '../config';
import { AvatarConfiguration, Skin, Clothes, Face, Hair, Glasses } from '../';

export interface Props {
  id?: string;
  style?: React.CSSProperties;
  className?: string;
  settings: AvatarConfiguration;
}

export default function Avatar({ id, style, className, settings }: Props) {
  const uid = useId().replace(/:/g, '');
  const path1 = `${uid}-p1`;
  const mask2 = `${uid}-m2`;
  const path3 = `${uid}-p3`;
  const mask4 = `${uid}-m4`;
  const path5 = `${uid}-p5`;
  const mask6 = `${uid}-m6`;

  const circle = Boolean(settings.circle && settings.circle.enabled);
  const circleColor =
    settings.circle && settings.circle.color ? settings.circle.color : defaultCircleColor;
  const color1 = circleColors[circleColor].color;

  return (
    <svg
      id={id}
      style={style}
      className={className}
      width="264px"
      height="280px"
      viewBox="0 0 264 280"
      version="1.1"
      xmlns="http://www.w3.org/2000/svg"
      xmlnsXlink="http://www.w3.org/1999/xlink"
    >
      <defs>
        <circle id={path1} cx="120" cy="120" r="120" />
        <path
          d="M12,160 C12,226.27417 65.72583,280 132,280 C198.27417,280 252,226.27417 252,160 L264,160 L264,0 L0,0 L0,160 L12,160 Z"
          id={path3}
        />
        <path
          d="M124,144.610951 L124,163 L128,163 L128,163 C167.764502,163 200,195.235498 200,235 L200,244 L0,244 L0,235 C0,195.235498 32.235498,163 72,163 L72,163 L76,163 L76,144.610951 C58.7626345,136.422372 46.3722246,119.687011 44.3051388,99.8812385 C38.4803105,99.0577866 34,94.0521096 34,88 L34,74 C34,68.0540074 38.3245733,63.1180731 44,62.1659169 L44,56 C44,25.072054 69.072054,0 100,0 C130.927946,0 156,25.072054 156,56 L156,62.1659169 C161.675427,63.1180731 166,68.0540074 166,74 L166,88 C166,94.0521096 161.51969,99.0577866 155.694861,99.8812385 C153.627775,119.687011 141.237365,136.422372 124,144.610951 Z"
          id={path5}
        />
      </defs>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd">
        {circle ? (
          <g fillRule="evenodd" transform="translate(12, 40)">
            <mask id={mask2} fill="white">
              <use xlinkHref={`#${path1}`} />
            </mask>
            <use fill={color1} xlinkHref={`#${path1}`} />
            <g mask={`url(#${mask2})`} fill={color1}>
              <rect x="0" y="0" width="240" height="240" />
            </g>
          </g>
        ) : null}
        {circle ? (
          <mask id={mask4} fill="white">
            <use xlinkHref={`#${path3}`} />
          </mask>
        ) : null}
        <g fillRule="evenodd" mask={circle ? `url(#${mask4})` : undefined}>
          <g transform="translate(32, 36)">
            <mask id={mask6} fill="white">
              <use xlinkHref={`#${path5}`} />
            </mask>
            <use fill="#D0C6AC" xlinkHref={`#${path5}`} />
            <Skin maskID={mask6} skin={settings.skin} />
            <path
              d="M156,79 L156,102 C156,132.927946 130.927946,158 100,158 C69.072054,158 44,132.927946 44,102 L44,79 L44,94 C44,124.927946 69.072054,150 100,150 C130.927946,150 156,124.927946 156,94 L156,79 Z"
              fillOpacity="0.1"
              fill="#000000"
              mask={`url(#${mask6})`}
            />
          </g>
          <Clothes clothes={settings.clothes} />
          <Face face={settings.face} />
          <Hair hair={settings.hair}>
            <Glasses glasses={settings.glasses} />
          </Hair>
        </g>
      </g>
    </svg>
  );
}
