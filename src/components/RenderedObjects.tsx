import React from 'react';

interface RenderedObjectProps {
  type: 'mask' | 'purifier' | 'hood';
  color: string;
}

/**
 * Subtle technical line/silhouette illustrations rendered in currentColor
 * at 15% opacity in the bottom-right corner of recommendation cards.
 */
export const RenderedObject: React.FC<RenderedObjectProps> = ({ type, color }) => {
  return (
    <div className="rec-rendered-object" style={{ color }} aria-hidden="true">
      {type === 'mask' && (
        <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="60" cy="36" r="20" stroke="currentColor" strokeWidth="2.5" />
          <path
            d="M42 38C45 48 52 54 60 54C68 54 75 48 78 38L73 35C68 38 52 38 47 35L42 38Z"
            fill="currentColor"
            fillOpacity="0.35"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M42 38L40 31" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M78 38L80 31" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="M24 106C24 84 39 70 60 70C81 70 96 84 96 106"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path d="M52 44H68" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )}

      {type === 'purifier' && (
        <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect
            x="36"
            y="24"
            width="48"
            height="84"
            rx="10"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <ellipse
            cx="60"
            cy="34"
            rx="16"
            ry="4"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <line x1="46" y1="54" x2="74" y2="54" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <line x1="46" y1="62" x2="74" y2="62" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <line x1="46" y1="70" x2="74" y2="70" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <line x1="46" y1="78" x2="74" y2="78" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <line x1="46" y1="86" x2="74" y2="86" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="60" cy="98" r="3" fill="currentColor" />
          <path d="M50 18C50 13 54 10 54 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M60 17C60 11 64 9 64 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M70 18C70 13 74 10 74 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )}

      {type === 'hood' && (
        <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect
            x="48"
            y="14"
            width="24"
            height="28"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <path
            d="M48 42L20 64H100L72 42H48Z"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <rect x="20" y="64" width="80" height="8" rx="2" stroke="currentColor" strokeWidth="2" />
          <path d="M44 90C44 83 48 80 48 75" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M60 90C60 83 64 80 64 75" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M76 90C76 83 80 80 80 75" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="34" y="96" width="52" height="12" rx="3" stroke="currentColor" strokeWidth="2.2" />
        </svg>
      )}
    </div>
  );
};
