/**
 * Pixel mascot typing on a tiny keyboard: shown in the chat while the AI's reply hasn't started.
 * Pure SVG + CSS (animations in index.css, `.mascot-*`), crisp at any size.
 */
export const TypingMascot = ({ label }: { label: string }) => (
  <span role="status" aria-label={label} className="inline-flex items-end gap-2">
    <svg viewBox="0 0 22 17" width="44" height="34" shapeRendering="crispEdges" aria-hidden className="overflow-visible">
      <g className="mascot-body">
        {/* body */}
        <rect x="5" y="2" width="12" height="8" fill="#D97757" />
        {/* side "ears" */}
        <rect x="3" y="4" width="2" height="2" fill="#D97757" />
        <rect x="17" y="4" width="2" height="2" fill="#D97757" />
        {/* eyes */}
        <g className="mascot-eyes">
          <rect x="8" y="4" width="1" height="2" fill="#111115" />
          <rect x="13" y="4" width="1" height="2" fill="#111115" />
        </g>
        {/* legs, behind the keyboard */}
        <rect x="6" y="10" width="1" height="2" fill="#D97757" />
        <rect x="8" y="10" width="1" height="2" fill="#D97757" />
        <rect x="13" y="10" width="1" height="2" fill="#D97757" />
        <rect x="15" y="10" width="1" height="2" fill="#D97757" />
      </g>
      {/* arms tapping, one after the other */}
      <rect className="mascot-arm-l" x="4" y="8" width="2" height="3" fill="#C4673F" />
      <rect className="mascot-arm-r" x="16" y="8" width="2" height="3" fill="#C4673F" />
      {/* keyboard */}
      <rect x="1" y="12" width="20" height="4" fill="#2a2a33" />
      <rect x="1" y="12" width="20" height="1" fill="#3a3a46" />
      <g fill="#55556a">
        <rect x="3" y="14" width="1" height="1" /><rect x="5" y="14" width="1" height="1" />
        <rect x="7" y="14" width="1" height="1" /><rect x="9" y="14" width="4" height="1" />
        <rect x="14" y="14" width="1" height="1" /><rect x="16" y="14" width="1" height="1" />
        <rect x="18" y="14" width="1" height="1" />
      </g>
      <rect className="mascot-key-l" x="4" y="13" width="2" height="1" fill="#f97316" />
      <rect className="mascot-key-r" x="16" y="13" width="2" height="1" fill="#f97316" />
    </svg>
    <span className="wait-dots text-gray-400 text-base leading-none pb-1.5">
      <span>.</span><span>.</span><span>.</span>
    </span>
  </span>
);
