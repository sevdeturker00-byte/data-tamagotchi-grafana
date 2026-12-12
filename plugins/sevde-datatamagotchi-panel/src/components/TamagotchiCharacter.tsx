import React from 'react';
import { AffectiveMood } from '@tamagotchi/ai-engine';
import { CharacterMode } from '../types';

export interface MoodVisualMeta {
  label: string;
  badgeText: string;
  color: string;
  bgTint: string;
}

export const MOOD_META: Record<AffectiveMood, MoodVisualMeta> = {
  calm: {
    label: 'Calm & Happy',
    badgeText: 'HOMEOSTASIS',
    color: '#34D399',
    bgTint: 'rgba(52, 211, 153, 0.14)',
  },
  curious: {
    label: 'Alert & Anticipating',
    badgeText: 'AI PROACTIVE',
    color: '#38BDF8',
    bgTint: 'rgba(56, 189, 248, 0.15)',
  },
  stressed: {
    label: 'Stressed & Sweating',
    badgeText: 'STRESSED',
    color: '#FBBF24',
    bgTint: 'rgba(251, 191, 36, 0.16)',
  },
  crisis: {
    label: 'Crisis & Panicking',
    badgeText: 'CRISIS',
    color: '#F43F5E',
    bgTint: 'rgba(244, 63, 94, 0.18)',
  },
  sleeping: {
    label: 'Sleeping (Flatline)',
    badgeText: 'SLEEPING',
    color: '#94A3B8',
    bgTint: 'rgba(148, 163, 184, 0.14)',
  },
  anomaly: {
    label: 'Shocked (AI Anomaly)',
    badgeText: 'AI ANOMALY',
    color: '#C084FC',
    bgTint: 'rgba(192, 132, 252, 0.18)',
  },
};

interface Props {
  mood: AffectiveMood;
  mode: CharacterMode;
  accentColor: string;
  size: number;
  petted: boolean;
  onClick: () => void;
}

export const TamagotchiCharacter: React.FC<Props> = ({
  mood,
  mode,
  accentColor,
  size,
  petted,
  onClick,
}) => {
  const meta = MOOD_META[mood];
  const bodyStroke = mood === 'calm' ? accentColor : meta.color;
  const animClass = `tg-anim-${mood}`;

  return (
    <div
      role="button"
      tabIndex={0}
      title="Click to interact & inspect AI Brain"
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onClick();
        }
      }}
      className="tg-character-btn"
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        userSelect: 'none',
        flexShrink: 0,
      }}
    >
      {/* Ambient aura */}
      <div
        className={mood === 'crisis' ? 'tg-pulse-fast' : 'tg-pulse-slow'}
        style={{
          position: 'absolute',
          inset: '8%',
          borderRadius: '50%',
          background: `radial-gradient(circle, ${bodyStroke}38 0%, transparent 72%)`,
          pointerEvents: 'none',
        }}
      />

      {/* Petting heart pop */}
      {petted && (
        <div
          className="tg-heart-pop"
          style={{
            position: 'absolute',
            top: '2%',
            right: '10%',
            fontSize: Math.max(14, Math.round(size * 0.16)),
            pointerEvents: 'none',
          }}
        >
          ♥
        </div>
      )}

      <svg
        viewBox="0 0 160 160"
        width={size}
        height={size}
        className={animClass}
        style={{ overflow: 'visible', filter: `drop-shadow(0 6px 14px ${bodyStroke}33)` }}
      >
        <defs>
          <linearGradient id={`tg-body-${mode}-${mood}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={bodyStroke} stopOpacity="0.28" />
            <stop offset="100%" stopColor="#0F172A" stopOpacity="0.92" />
          </linearGradient>
        </defs>

        {/* Crisis warning halo */}
        {mood === 'crisis' && (
          <circle
            cx="80"
            cy="84"
            r="64"
            fill="none"
            stroke="#F43F5E"
            strokeWidth="2.5"
            strokeDasharray="8 6"
            className="tg-spin-slow"
          />
        )}

        {/* Silhouette by selected character mode */}
        {mode === 'cyber-pet' && renderCyberPetShell(bodyStroke, `url(#tg-body-${mode}-${mood})`, mood)}
        {mode === 'pixel-blob' && renderPixelBlobShell(bodyStroke, `url(#tg-body-${mode}-${mood})`)}
        {mode === 'circuit-cat' && renderCircuitCatShell(bodyStroke, `url(#tg-body-${mode}-${mood})`)}

        {/* Expressive Eyes & Mouth shared across personas */}
        {renderFaceExpression(mood, bodyStroke)}

        {/* Mood-specific environmental particles */}
        {mood === 'stressed' && (
          <g className="tg-sweat">
            <path d="M126 52 C126 52 133 62 133 67 A7 7 0 1 1 119 67 C119 62 126 52 126 52 Z" fill="#38BDF8" />
            <path d="M35 58 C35 58 40 65 40 68 A5 5 0 1 1 30 68 C30 65 35 58 35 58 Z" fill="#38BDF8" opacity="0.8" />
          </g>
        )}

        {mood === 'crisis' && (
          <g className="tg-sweat">
            <path d="M132 42 L124 58 L131 58 L125 72" stroke="#F43F5E" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M28 42 L36 58 L29 58 L35 72" stroke="#FB923C" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="136" cy="84" r="4" fill="#38BDF8" />
            <circle cx="24" cy="84" r="4" fill="#38BDF8" />
          </g>
        )}

        {mood === 'sleeping' && (
          <g className="tg-zzz" fill="#94A3B8" fontFamily="monospace" fontWeight="700">
            <text x="114" y="54" fontSize="14">z</text>
            <text x="125" y="40" fontSize="18">Z</text>
            <text x="138" y="25" fontSize="21" opacity="0.75">Z</text>
          </g>
        )}

        {mood === 'anomaly' && (
          <g>
            <path
              d="M126 26 L116 45 L125 45 L118 62 L138 40 L128 40 Z"
              fill="#C084FC"
              className="tg-pulse-fast"
            />
            <text x="24" y="48" fill="#E879F9" fontSize="22" fontWeight="800">!</text>
          </g>
        )}

        {mood === 'curious' && (
          <g>
            <circle cx="128" cy="40" r="10" fill="none" stroke="#38BDF8" strokeWidth="2" opacity="0.7" className="tg-pulse-slow" />
            <text x="124" y="45" fill="#38BDF8" fontSize="14" fontWeight="800">?</text>
          </g>
        )}

        {/* Ground shadow */}
        <ellipse cx="80" cy="144" rx="38" ry="6" fill="rgba(0,0,0,0.35)" />
      </svg>
    </div>
  );
};

function renderCyberPetShell(stroke: string, fill: string, mood: AffectiveMood) {
  return (
    <g>
      {/* Antenna */}
      <line x1="80" y1="22" x2="80" y2="42" stroke={stroke} strokeWidth="3.5" strokeLinecap="round" />
      <circle
        cx="80"
        cy="18"
        r="6"
        fill={mood === 'crisis' ? '#F43F5E' : stroke}
        className={mood === 'curious' || mood === 'crisis' ? 'tg-pulse-fast' : undefined}
      />
      {/* Side ear pods */}
      <rect x="24" y="72" width="10" height="24" rx="5" fill={stroke} opacity="0.75" />
      <rect x="126" y="72" width="10" height="24" rx="5" fill={stroke} opacity="0.75" />
      {/* Rounded visor chassis */}
      <rect x="34" y="42" width="92" height="82" rx="28" fill={fill} stroke={stroke} strokeWidth="3.2" />
      {/* Inner face screen */}
      <rect x="44" y="54" width="72" height="58" rx="18" fill="#090F1D" stroke={stroke} strokeOpacity="0.35" strokeWidth="1.5" />
      {/* Cute little feet */}
      <rect x="54" y="122" width="16" height="10" rx="5" fill={stroke} opacity="0.85" />
      <rect x="90" y="122" width="16" height="10" rx="5" fill={stroke} opacity="0.85" />
    </g>
  );
}

function renderPixelBlobShell(stroke: string, fill: string) {
  return (
    <g>
      {/* Soft organic pixel-inspired spirit silhouette */}
      <path
        d="M80 32 C112 32 130 56 128 88 C126 116 112 128 96 128 L88 122 L80 128 L72 122 L64 128 C48 128 34 116 32 88 C30 56 48 32 80 32 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="3.4"
        strokeLinejoin="round"
      />
      {/* Little sprout on top */}
      <path d="M80 32 Q74 16 64 18 Q72 28 80 32 Z" fill={stroke} opacity="0.85" />
      <path d="M80 32 Q88 15 98 20 Q88 28 80 32 Z" fill={stroke} opacity="0.6" />
      {/* Blush cheeks */}
      <ellipse cx="52" cy="92" rx="7" ry="4" fill={stroke} opacity="0.25" />
      <ellipse cx="108" cy="92" rx="7" ry="4" fill={stroke} opacity="0.25" />
    </g>
  );
}

function renderCircuitCatShell(stroke: string, fill: string) {
  return (
    <g>
      {/* Cat ears */}
      <path d="M44 62 L38 28 L68 46 Z" fill={fill} stroke={stroke} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M116 62 L122 28 L92 46 Z" fill={fill} stroke={stroke} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M48 54 L45 37 L61 47 Z" fill={stroke} opacity="0.35" />
      <path d="M112 54 L115 37 L99 47 Z" fill={stroke} opacity="0.35" />
      {/* Head */}
      <rect x="34" y="44" width="92" height="80" rx="34" fill={fill} stroke={stroke} strokeWidth="3.2" />
      {/* Circuit whiskers */}
      <line x1="20" y1="82" x2="36" y2="84" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
      <line x1="22" y1="94" x2="37" y2="92" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
      <line x1="140" y1="82" x2="124" y2="84" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
      <line x1="138" y1="94" x2="123" y2="92" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="19" cy="82" r="2.2" fill={stroke} />
      <circle cx="141" cy="82" r="2.2" fill={stroke} />
    </g>
  );
}

function renderFaceExpression(mood: AffectiveMood, stroke: string) {
  switch (mood) {
    case 'calm':
      return (
        <g>
          {/* Happy eyes with sparkle */}
          <circle cx="62" cy="78" r="6.5" fill="#F8FAFC" />
          <circle cx="98" cy="78" r="6.5" fill="#F8FAFC" />
          <circle cx="64" cy="76" r="2.2" fill={stroke} />
          <circle cx="100" cy="76" r="2.2" fill={stroke} />
          {/* Gentle smile */}
          <path d="M67 95 Q80 106 93 95" stroke="#34D399" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </g>
      );

    case 'curious':
      return (
        <g>
          {/* Raised inquisitive eyebrows */}
          <path d="M54 66 Q62 61 70 65" stroke="#38BDF8" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M90 67 Q98 63 106 67" stroke="#38BDF8" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <circle cx="62" cy="79" r="7" fill="#F8FAFC" />
          <circle cx="98" cy="79" r="5.5" fill="#F8FAFC" />
          <circle cx="65" cy="77" r="2.5" fill="#0F172A" />
          <circle cx="100" cy="77" r="2" fill="#0F172A" />
          {/* Thinking 'o' mouth */}
          <ellipse cx="80" cy="97" rx="6" ry="5" fill="none" stroke="#38BDF8" strokeWidth="3" />
        </g>
      );

    case 'stressed':
      return (
        <g>
          {/* Worried slanted brows */}
          <path d="M52 70 L70 65" stroke="#FBBF24" strokeWidth="3" strokeLinecap="round" />
          <path d="M108 70 L90 65" stroke="#FBBF24" strokeWidth="3" strokeLinecap="round" />
          {/* Wide tense eyes */}
          <circle cx="62" cy="80" r="6" fill="#FEF3C7" />
          <circle cx="98" cy="80" r="6" fill="#FEF3C7" />
          <circle cx="62" cy="80" r="2.5" fill="#0F172A" />
          <circle cx="98" cy="80" r="2.5" fill="#0F172A" />
          {/* Wavy nervous mouth */}
          <path d="M65 98 Q72 93 80 98 Q88 103 95 98" stroke="#FBBF24" strokeWidth="3.2" fill="none" strokeLinecap="round" />
        </g>
      );

    case 'crisis':
      return (
        <g>
          {/* Panic X / wide alarm eyes */}
          <circle cx="62" cy="78" r="9" fill="#FFE4E6" stroke="#F43F5E" strokeWidth="2.4" />
          <circle cx="98" cy="78" r="9" fill="#FFE4E6" stroke="#F43F5E" strokeWidth="2.4" />
          <circle cx="62" cy="78" r="3" fill="#0F172A" />
          <circle cx="98" cy="78" r="3" fill="#0F172A" />
          {/* Open screaming panic mouth */}
          <rect x="68" y="93" width="24" height="14" rx="7" fill="#F43F5E" />
          <line x1="73" y1="97" x2="87" y2="97" stroke="#FFF1F2" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );

    case 'sleeping':
      return (
        <g>
          {/* Closed peaceful eyelids */}
          <path d="M53 80 Q62 87 71 80" stroke="#CBD5E1" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M89 80 Q98 87 107 80" stroke="#CBD5E1" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          {/* Tiny sleepy breath bubble */}
          <circle cx="84" cy="97" r="4.5" fill="rgba(148,163,184,0.35)" stroke="#94A3B8" strokeWidth="2" />
        </g>
      );

    case 'anomaly':
      return (
        <g>
          {/* Startled concentric radar eyes */}
          <circle cx="62" cy="78" r="8.5" fill="none" stroke="#E879F9" strokeWidth="2.6" />
          <circle cx="62" cy="78" r="3.5" fill="#F8FAFC" />
          <circle cx="98" cy="78" r="8.5" fill="none" stroke="#E879F9" strokeWidth="2.6" />
          <circle cx="98" cy="78" r="3.5" fill="#F8FAFC" />
          {/* Zigzag shocked mouth */}
          <path d="M65 98 L72 93 L80 100 L88 93 L95 98" stroke="#C084FC" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
  }
}
