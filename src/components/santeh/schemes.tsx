/**
 * Plan schemes of the HPL pages (Paper mockups): walls in navy, panels in the brand colour.
 * Decorative: the name of the variant stands next to the scheme. Picked by the index of the
 * card, so the cards of the document must keep the order of the lists below.
 */

interface LayoutScheme {
  walls: string;
  panels: string;
  panelWidth: number;
}

const LAYOUT_SCHEMES: readonly LayoutScheme[] = [
  // Between two walls
  {
    walls: "M4 60V4H116V60",
    panels: "M41 8V48M79 8V48M7 48H18M34 48H56M72 48H94M110 48H113",
    panelWidth: 4,
  },
  // Corner
  {
    walls: "M4 60V4H116",
    panels: "M41 8V48M78 8V48M114 8V48M7 48H20M36 48H56M72 48H92M108 48H114",
    panelWidth: 4,
  },
  // Free-standing
  {
    walls: "M0 4H120",
    panels: "M8 8V48M43 8V48M78 8V48M112 8V48M6 48H18M34 48H54M70 48H90M106 48H114",
    panelWidth: 4,
  },
  // Front in an opening
  { walls: "M36 60V4H84V60", panels: "M39 48H48M72 48H81", panelWidth: 4 },
  // Two rows
  {
    walls: "M0 4H120M0 60H120",
    panels:
      "M8 7V24M43 7V24M78 7V24M112 7V24M8 40V57M43 40V57M78 40V57M112 40V57M6 24H18M34 24H54M70 24H90M106 24H114M6 40H18M34 40H54M70 40H90M106 40H114",
    panelWidth: 3,
  },
];

export function LayoutSchemeIcon({ index }: { index: number }) {
  const scheme = LAYOUT_SCHEMES[index];
  if (!scheme) return null;
  return (
    <svg
      aria-hidden="true"
      width={120}
      height={64}
      viewBox="0 0 120 64"
      fill="none"
      className="shrink-0"
    >
      <path d={scheme.walls} strokeWidth={6} className="stroke-navy" />
      <path d={scheme.panels} strokeWidth={scheme.panelWidth} className="stroke-brand" />
    </svg>
  );
}

interface ShowerScheme {
  panels: string;
  /** Second path: the curtain, the doors or the inner screens. */
  detail?: { d: string; width: number; className: string; dash?: string };
}

const SHOWER_SCREENS = "M15 7V62M75 7V62M135 7V62";

const SHOWER_SCHEMES: readonly ShowerScheme[] = [
  // Open
  { panels: SHOWER_SCREENS },
  // With a curtain
  {
    panels: SHOWER_SCREENS,
    detail: { d: "M15 62H135", width: 2, className: "stroke-brand", dash: "4 5" },
  },
  // With a door
  {
    panels: `${SHOWER_SCREENS}M15 62H27M63 62H87M123 62H135`,
    detail: { d: "M27 62L40 80M87 62L100 80", width: 3, className: "stroke-primary-pressed" },
  },
  // With a dry area in front
  {
    panels: "M15 7V80M75 7V80M135 7V80M15 80H27M63 80H87M123 80H135",
    detail: { d: "M15 42H35M75 42H95", width: 3, className: "stroke-brand" },
  },
];

export function ShowerSchemeIcon({ index }: { index: number }) {
  const scheme = SHOWER_SCHEMES[index];
  if (!scheme) return null;
  const { detail } = scheme;
  return (
    <svg
      aria-hidden="true"
      width={150}
      height={84}
      viewBox="0 0 150 84"
      fill="none"
      className="shrink-0"
    >
      <path d="M0 4H150" strokeWidth={6} className="stroke-navy" />
      <path d={scheme.panels} strokeWidth={5} className="stroke-brand" />
      {detail ? (
        <path
          d={detail.d}
          strokeWidth={detail.width}
          className={detail.className}
          {...(detail.dash ? { strokeDasharray: detail.dash } : {})}
        />
      ) : null}
    </svg>
  );
}
