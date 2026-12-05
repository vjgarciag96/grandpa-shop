import type tokenFile from './tokens.json';

type Tokens = typeof tokenFile;

type Colours = Tokens['color']['light'];

/** `surfaceBright` → `--color-surface-bright`. */
function colourProperty(role: string): string {
  return `--color-${role.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}

function declarations(properties: Record<string, string>): string {
  return Object.entries(properties)
    .map(([name, value]) => `${name}: ${value};`)
    .join(' ');
}

function colourProperties(colours: Colours): Record<string, string> {
  return Object.fromEntries(
    Object.entries(colours).map(([role, value]) => [colourProperty(role), value]),
  );
}

/**
 * Every design token as a CSS custom property on the root, light colours by default and dark ones when the OS asks for
 * dark, so styles never repeat a value.
 */
export function tokenStyleSheet(tokens: Tokens): string {
  const { typography, space, radius, layout, motion } = tokens;
  const root = {
    'color-scheme': 'light dark',
    ...colourProperties(tokens.color.light),
    '--font-body': typography.body,
    '--type-headline': `${typography.headlinePx}px`,
    '--type-title-large': `${typography.titleLargePx}px`,
    '--type-title': `${typography.titlePx}px`,
    '--type-body': `${typography.bodyPx}px`,
    '--type-body-small': `${typography.bodySmallPx}px`,
    '--type-label-small': `${typography.labelSmallPx}px`,
    '--space-slot': `${space.slot}px`,
    '--radius-card': `${radius.cardPx}px`,
    '--radius-surface': `${radius.surfacePx}px`,
    '--radius-dialog': `${radius.dialogPx}px`,
    '--target-size': `${layout.minTargetPx}px`,
    '--pocket-aspect': layout.pocketAspect,
    '--pocket-gap': `${layout.pocketGapPx}px`,
    '--page-padding': `${layout.pagePaddingPx}px`,
    '--board-padding': `${layout.boardPaddingPx}px`,
    '--spine': `${layout.spinePx}px`,
    '--shelf-spine-width': `${layout.shelfSpineWidthPx}px`,
    '--shelf-spine-height': `${layout.shelfSpineHeightPx}px`,
    '--empty-slot-stroke': `${layout.emptySlotStrokePx}px`,
    '--aim-stroke': `${layout.aimStrokePx}px`,
    '--panel-width': `${layout.panelWidthPx}px`,
    '--sheet-height': `${layout.sheetHeightPercent}dvh`,
    '--drag-ghost-opacity': String(layout.dragGhostOpacity),
    '--drag-ghost-removing-opacity': String(layout.dragGhostRemovingOpacity),
    '--idle-panel-opacity': String(layout.idlePanelOpacity),
    '--page-flip': `${motion.pageFlipMs}ms`,
    '--easing': motion.easing,
  };
  return [
    `:root { ${declarations(root)} }`,
    `@media (prefers-color-scheme: dark) { :root { ${declarations(colourProperties(tokens.color.dark))} } }`,
  ].join('\n');
}
