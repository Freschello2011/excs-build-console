// theme/index.ts — Quench design system for ExCS Build Console
//
// The "Quench" system replaces antd's default tokens with a tighter, more
// distinctive palette tuned for long, focused work sessions on a desktop tool.
//
//   • Quench   primary   refined indigo-violet, slightly cooler than Linear's
//   • Iron     neutrals  12-step graphite scale, very slightly cool
//   • Birch    success   desaturated forest green (lower fatigue)
//   • Amber    warning   warm sand (less neon than antd #faad14)
//   • Ember    error     rose-coral (less alarming than #ff4d4f, still clear)
//
// See `01-docs/01-contexts/build-console/DESIGN_SYSTEM.md` for color-system rationale, type scale, elevation,
// and motion specs. This file is the single source of truth for runtime
// theming; do NOT hard-code hex values in components — use these tokens or
// the CSS variables exposed via `cssVar: true`.

import type { ThemeConfig } from 'antd';

// ============================================================================
// PALETTE — raw color stops. Exported so non-antd surfaces (xterm, custom
// SVG, etc.) can reach the same scale.
// ============================================================================

export const palette = {
  /** Quench — primary brand. Precise blue-violet; reads as "tool", not "social". */
  quench: {
    50:  '#EFEFFE',
    100: '#DEDEFC',
    200: '#BFBEF8',
    300: '#9794F0',
    400: '#6E6BE9',
    500: '#4F4FE5', // ← primary anchor (light)
    600: '#3F40C9',
    700: '#3033A1',
    800: '#272A80',
    900: '#1E2168',
    // dark-mode anchor — brighter so contrast lands on a near-black canvas
    darkAnchor: '#7C7CFF',
  },

  /** Iron — neutrals, slightly cool. 12 steps + true black/white poles. */
  iron: {
    0:    '#FFFFFF',
    50:   '#FAFAFB',
    100:  '#F4F4F7',
    200:  '#E8E8EC',
    300:  '#D6D6DD',
    400:  '#B0B0BB',
    500:  '#7E7E8A',
    600:  '#5A5A66',
    700:  '#3F3F4A',
    800:  '#26262E',
    900:  '#17171D',
    950:  '#0E0E13',
    1000: '#08080C',
  },

  /** Birch — success. Desaturated forest, calmer than antd #52c41a. */
  birch: {
    50:  '#EEF7F2',
    100: '#DCEFE3',
    300: '#7FCAA1',
    400: '#4CB07F',
    500: '#2F9461', // light anchor
    600: '#22784D',
    darkAnchor: '#5BC893',
  },

  /** Amber — warning. Warm sand, lower saturation than antd #faad14. */
  amber: {
    50:  '#FBF6E9',
    100: '#FBF1DE',
    300: '#F0CC83',
    400: '#E0A659',
    500: '#C28A3D', // light anchor
    600: '#9A6A26',
    darkAnchor: '#E8B765',
  },

  /** Ember — error. Rose-coral, less hot than antd #ff4d4f. */
  ember: {
    50:  '#FCEFF1',
    100: '#FBE7EA',
    300: '#F0A2AC',
    400: '#EE6F7F',
    500: '#D24D5C', // light anchor
    600: '#A93847',
    darkAnchor: '#F07383',
  },

  /** Argon — info accent (rarely used; primary handles most info). */
  argon: {
    500: '#3CA9C2',
    darkAnchor: '#5DC6DF',
  },
} as const;

// ============================================================================
// SHARED TOKEN — type scale, motion, sizing — identical across light/dark.
// ============================================================================

const fontFamily =
  '"SF Pro Text", -apple-system, BlinkMacSystemFont, "Segoe UI Variable Text", "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", sans-serif';

const fontFamilyMono =
  '"JetBrains Mono", "SF Mono", "Cascadia Code", "Menlo", Consolas, "Liberation Mono", monospace';

const sharedToken = {
  // === Type ===
  fontFamily,
  fontFamilyCode: fontFamilyMono,
  fontSize: 13, // body — denser than antd default 14, matches macOS tool norm
  fontSizeSM: 12,
  fontSizeLG: 15,
  fontSizeXL: 18,
  fontSizeIcon: 13,

  fontSizeHeading1: 28,
  fontSizeHeading2: 22,
  fontSizeHeading3: 18,
  fontSizeHeading4: 15,
  fontSizeHeading5: 13,

  lineHeight: 1.54,
  lineHeightLG: 1.46,
  lineHeightSM: 1.5,
  lineHeightHeading1: 1.21,
  lineHeightHeading2: 1.27,
  lineHeightHeading3: 1.33,
  lineHeightHeading4: 1.46,
  lineHeightHeading5: 1.54,

  // === Radius ===
  // Two-track radius language: control (8) and container (12). 4 for chips.
  borderRadius: 8,
  borderRadiusXS: 4,
  borderRadiusSM: 6,
  borderRadiusLG: 12,
  borderRadiusOuter: 16,

  // === Motion ===
  // Apple-style ease-out for entrances; in-out for state changes.
  motionDurationFast: '0.12s',
  motionDurationMid: '0.18s',
  motionDurationSlow: '0.28s',
  motionEaseOut: 'cubic-bezier(0.32, 0.72, 0, 1)',
  motionEaseInOut: 'cubic-bezier(0.45, 0, 0.15, 1)',

  // === Sizing ===
  controlHeight: 32,
  controlHeightSM: 26,
  controlHeightLG: 40,
  controlHeightXS: 22,
  controlPaddingHorizontal: 14,
  controlPaddingHorizontalSM: 10,

  // antd 5 wireframe = false ⇒ filled, elevated component style
  wireframe: false,

  // === Geometry ===
  lineWidth: 1,
  lineWidthBold: 2,
} as const;

// ============================================================================
// LIGHT THEME — Iron 100 canvas, white containers, soft macOS shadows.
// ============================================================================

export const lightTheme: ThemeConfig = {
  cssVar: { key: 'quench-light' },
  hashed: false,
  token: {
    ...sharedToken,

    // Brand
    colorPrimary: palette.quench[500],
    colorPrimaryHover: palette.quench[400],
    colorPrimaryActive: palette.quench[600],
    colorPrimaryBg: palette.quench[50],
    colorPrimaryBgHover: palette.quench[100],
    colorPrimaryBorder: palette.quench[200],
    colorPrimaryBorderHover: palette.quench[300],
    colorPrimaryText: palette.quench[600],
    colorPrimaryTextHover: palette.quench[700],
    colorPrimaryTextActive: palette.quench[800],

    // Semantic
    colorSuccess: palette.birch[500],
    colorSuccessHover: palette.birch[400],
    colorSuccessActive: palette.birch[600],
    colorSuccessBg: palette.birch[50],
    colorSuccessBgHover: palette.birch[100],
    colorSuccessBorder: '#BBE3CC',
    colorSuccessText: palette.birch[600],

    colorWarning: palette.amber[500],
    colorWarningHover: palette.amber[400],
    colorWarningActive: palette.amber[600],
    colorWarningBg: palette.amber[50],
    colorWarningBgHover: palette.amber[100],
    colorWarningBorder: '#F2DBA8',
    colorWarningText: palette.amber[600],

    colorError: palette.ember[500],
    colorErrorHover: palette.ember[400],
    colorErrorActive: palette.ember[600],
    colorErrorBg: palette.ember[50],
    colorErrorBgHover: palette.ember[100],
    colorErrorBorder: '#F4C4CB',
    colorErrorText: palette.ember[600],

    colorInfo: palette.quench[500],
    colorInfoBg: palette.quench[50],
    colorInfoBorder: palette.quench[200],

    // Neutral surfaces — flatter ladder than antd default
    colorBgBase: palette.iron[0],
    colorBgLayout: palette.iron[100],
    colorBgContainer: palette.iron[0],
    colorBgElevated: palette.iron[0],
    colorBgSpotlight: palette.iron[800],
    colorBgMask: 'rgba(14, 14, 19, 0.42)',

    // Borders — quieter; rely on shadows + bg-step for separation
    colorBorder: palette.iron[200],
    colorBorderSecondary: palette.iron[100],
    colorSplit: palette.iron[100],

    // Text
    colorTextBase: palette.iron[900],
    colorText: palette.iron[900],
    colorTextSecondary: palette.iron[700],
    colorTextTertiary: palette.iron[500],
    colorTextQuaternary: palette.iron[400],
    colorTextDisabled: palette.iron[400],
    colorTextHeading: palette.iron[950],
    colorTextDescription: palette.iron[600],
    colorTextLightSolid: palette.iron[0],
    colorTextPlaceholder: palette.iron[400],

    // Fills
    colorFill: palette.iron[200],
    colorFillSecondary: palette.iron[100],
    colorFillTertiary: palette.iron[100],
    colorFillQuaternary: palette.iron[50],

    // macOS-style soft shadows (two-layer: contact + ambient)
    boxShadow:
      '0 1px 2px rgba(15, 17, 28, 0.05), 0 1px 0 rgba(15, 17, 28, 0.04)',
    boxShadowSecondary:
      '0 1px 2px rgba(15, 17, 28, 0.06), 0 4px 12px -2px rgba(15, 17, 28, 0.06)',
    boxShadowTertiary:
      '0 4px 8px -2px rgba(15, 17, 28, 0.08), 0 12px 24px -4px rgba(15, 17, 28, 0.10)',

    // Focus ring — Quench tinted, less aggressive than 4px
    controlOutline: 'rgba(79, 79, 229, 0.16)',
    controlOutlineWidth: 3,
  },

  components: componentTokens('light'),
};

// ============================================================================
// DARK THEME — Designed from scratch (NOT a light-inversion).
//
// macOS-style: deepest layer is canvas, each layer up gets MORE light.
// Background ladder: layout → container → elevated → spotlight.
// Borders are barely-visible "highlight rules" (~6% white) instead of dark
// dividers, so cards read as raised even without strong shadows.
// ============================================================================

export const darkTheme: ThemeConfig = {
  cssVar: { key: 'quench-dark' },
  hashed: false,
  algorithm: undefined, // we override exhaustively rather than use antd dark algo
  token: {
    ...sharedToken,

    // Brand — anchor brightened so it pops on a near-black canvas
    colorPrimary: palette.quench.darkAnchor,
    colorPrimaryHover: '#9494FF',
    colorPrimaryActive: palette.quench[400],
    colorPrimaryBg: 'rgba(124, 124, 255, 0.12)',
    colorPrimaryBgHover: 'rgba(124, 124, 255, 0.18)',
    colorPrimaryBorder: 'rgba(124, 124, 255, 0.32)',
    colorPrimaryBorderHover: 'rgba(124, 124, 255, 0.45)',
    colorPrimaryText: '#A0A0FF',
    colorPrimaryTextHover: '#B8B8FF',
    colorPrimaryTextActive: palette.quench.darkAnchor,

    // Semantic — brightened anchors, low-alpha tinted backgrounds
    colorSuccess: palette.birch.darkAnchor,
    colorSuccessBg: 'rgba(91, 200, 147, 0.12)',
    colorSuccessBorder: 'rgba(91, 200, 147, 0.30)',
    colorSuccessText: '#7CD6A6',

    colorWarning: palette.amber.darkAnchor,
    colorWarningBg: 'rgba(232, 183, 101, 0.12)',
    colorWarningBorder: 'rgba(232, 183, 101, 0.30)',
    colorWarningText: '#EEC588',

    colorError: palette.ember.darkAnchor,
    colorErrorBg: 'rgba(240, 115, 131, 0.12)',
    colorErrorBorder: 'rgba(240, 115, 131, 0.30)',
    colorErrorText: '#F39AA5',

    colorInfo: palette.quench.darkAnchor,
    colorInfoBg: 'rgba(124, 124, 255, 0.12)',
    colorInfoBorder: 'rgba(124, 124, 255, 0.30)',

    // Background ladder — ascending lightness up the elevation stack
    colorBgBase: '#0A0A0F',
    colorBgLayout: '#0A0A0F',       // canvas (deepest)
    colorBgContainer: '#14141B',    // cards
    colorBgElevated: '#1C1C25',     // popovers, dropdowns, drawers
    colorBgSpotlight: '#25252F',    // modals, focused overlays
    colorBgMask: 'rgba(0, 0, 0, 0.62)',

    // "Highlight rules" — subtle white edge instead of darker line
    colorBorder: 'rgba(255, 255, 255, 0.08)',
    colorBorderSecondary: 'rgba(255, 255, 255, 0.05)',
    colorSplit: 'rgba(255, 255, 255, 0.06)',

    // Text — high contrast at top, gentle ramp down
    colorTextBase: '#F2F2F5',
    colorText: '#F2F2F5',
    colorTextSecondary: '#B8B8C2',
    colorTextTertiary: '#7E7E8A',
    colorTextQuaternary: '#5A5A66',
    colorTextDisabled: '#5A5A66',
    colorTextHeading: '#FFFFFF',
    colorTextDescription: '#9A9AA6',
    colorTextLightSolid: palette.iron[0],
    colorTextPlaceholder: '#5A5A66',

    // Fills — translucent whites (fine on any tinted background)
    colorFill: 'rgba(255, 255, 255, 0.08)',
    colorFillSecondary: 'rgba(255, 255, 255, 0.05)',
    colorFillTertiary: 'rgba(255, 255, 255, 0.04)',
    colorFillQuaternary: 'rgba(255, 255, 255, 0.025)',

    // Shadows still help, even on dark — pair with subtle white inner border
    boxShadow:
      '0 1px 2px rgba(0, 0, 0, 0.30), 0 0 0 1px rgba(255, 255, 255, 0.04) inset',
    boxShadowSecondary:
      '0 2px 4px rgba(0, 0, 0, 0.32), 0 8px 24px -4px rgba(0, 0, 0, 0.40), 0 0 0 1px rgba(255, 255, 255, 0.05) inset',
    boxShadowTertiary:
      '0 8px 16px -4px rgba(0, 0, 0, 0.42), 0 24px 48px -12px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.06) inset',

    controlOutline: 'rgba(124, 124, 255, 0.28)',
    controlOutlineWidth: 3,
  },

  components: componentTokens('dark'),
};

// ============================================================================
// COMPONENT-LEVEL TOKEN OVERRIDES
// Applied to both themes, branching only where dark needs different values.
// ============================================================================

function componentTokens(mode: 'light' | 'dark') {
  const dark = mode === 'dark';

  return {
    Layout: {
      headerBg: dark ? '#0A0A0F' : palette.iron[0],
      headerHeight: 48,
      headerPadding: '0 16px',
      siderBg: dark ? '#0F0F15' : palette.iron[0],
      bodyBg: dark ? '#0A0A0F' : palette.iron[100],
      footerBg: dark ? '#0A0A0F' : palette.iron[100],
      triggerBg: dark ? '#1C1C25' : palette.iron[100],
    },

    Menu: {
      itemHeight: 36,
      itemBorderRadius: 8,
      itemMarginInline: 8,
      itemMarginBlock: 2,
      itemPaddingInline: 10,
      itemSelectedBg: dark
        ? 'rgba(124, 124, 255, 0.14)'
        : palette.quench[50],
      itemSelectedColor: dark ? '#B8B8FF' : palette.quench[700],
      itemHoverBg: dark ? 'rgba(255, 255, 255, 0.04)' : palette.iron[50],
      itemHoverColor: dark ? '#FFFFFF' : palette.iron[950],
      itemActiveBg: dark
        ? 'rgba(124, 124, 255, 0.20)'
        : palette.quench[100],
      iconSize: 14,
      collapsedIconSize: 16,
      subMenuItemBg: 'transparent',
      groupTitleFontSize: 11,
      groupTitleColor: dark ? '#5A5A66' : palette.iron[500],
    },

    Card: {
      headerBg: 'transparent',
      headerHeight: 44,
      headerHeightSM: 36,
      bodyPadding: 20,
      bodyPaddingSM: 12,
      paddingLG: 20,
      borderRadiusLG: 12,
      boxShadowTertiary: dark
        ? '0 1px 2px rgba(0, 0, 0, 0.30), 0 0 0 1px rgba(255, 255, 255, 0.04) inset'
        : '0 1px 2px rgba(15, 17, 28, 0.05), 0 1px 0 rgba(15, 17, 28, 0.03)',
      colorBgContainer: dark ? '#14141B' : palette.iron[0],
    },

    Table: {
      headerBg: dark ? '#0F0F15' : palette.iron[50],
      headerColor: dark ? '#9A9AA6' : palette.iron[600],
      headerSplitColor: dark
        ? 'rgba(255, 255, 255, 0.06)'
        : palette.iron[100],
      headerBorderRadius: 8,
      rowHoverBg: dark ? 'rgba(255, 255, 255, 0.03)' : palette.iron[50],
      rowSelectedBg: dark
        ? 'rgba(124, 124, 255, 0.10)'
        : palette.quench[50],
      rowSelectedHoverBg: dark
        ? 'rgba(124, 124, 255, 0.14)'
        : palette.quench[100],
      cellPaddingBlock: 11,
      cellPaddingInline: 14,
      cellPaddingBlockMD: 9,
      cellPaddingInlineMD: 12,
      borderColor: dark
        ? 'rgba(255, 255, 255, 0.05)'
        : palette.iron[100],
      footerBg: 'transparent',
    },

    Tag: {
      defaultBg: dark
        ? 'rgba(255, 255, 255, 0.06)'
        : palette.iron[100],
      defaultColor: dark ? '#B8B8C2' : palette.iron[700],
      borderRadiusSM: 4,
      lineHeight: 1.5,
      fontSizeSM: 11,
    },

    Badge: {
      colorBgContainer: dark ? '#14141B' : palette.iron[0],
      indicatorHeight: 8,
      indicatorHeightSM: 6,
      statusSize: 8,
      dotSize: 6,
      textFontSize: 11,
      textFontWeight: 500,
    },

    Button: {
      controlHeight: 32,
      controlHeightSM: 26,
      controlHeightLG: 40,
      paddingInline: 14,
      paddingInlineSM: 10,
      paddingInlineLG: 18,
      borderRadius: 8,
      borderRadiusSM: 6,
      borderRadiusLG: 10,
      fontWeight: 500,
      defaultShadow: 'none',
      primaryShadow: dark
        ? '0 1px 0 rgba(255, 255, 255, 0.06) inset, 0 1px 2px rgba(0, 0, 0, 0.40)'
        : '0 1px 0 rgba(255, 255, 255, 0.20) inset, 0 1px 2px rgba(15, 17, 28, 0.10)',
      dangerShadow: 'none',
      defaultBg: dark
        ? 'rgba(255, 255, 255, 0.04)'
        : palette.iron[0],
      defaultBorderColor: dark
        ? 'rgba(255, 255, 255, 0.10)'
        : palette.iron[200],
      defaultColor: dark ? '#F2F2F5' : palette.iron[900],
      defaultHoverBg: dark
        ? 'rgba(255, 255, 255, 0.07)'
        : palette.iron[50],
      defaultHoverColor: dark ? '#FFFFFF' : palette.iron[950],
      defaultHoverBorderColor: dark
        ? 'rgba(255, 255, 255, 0.16)'
        : palette.iron[300],
      textHoverBg: dark ? 'rgba(255, 255, 255, 0.06)' : palette.iron[100],
    },

    Input: {
      controlHeight: 32,
      controlHeightSM: 26,
      paddingInline: 11,
      borderRadius: 8,
      activeShadow: dark
        ? '0 0 0 3px rgba(124, 124, 255, 0.24)'
        : '0 0 0 3px rgba(79, 79, 229, 0.16)',
      hoverBorderColor: dark
        ? 'rgba(255, 255, 255, 0.20)'
        : palette.iron[300],
      activeBorderColor: dark
        ? palette.quench.darkAnchor
        : palette.quench[500],
      colorBgContainer: dark ? '#14141B' : palette.iron[0],
    },

    Drawer: {
      colorBgElevated: dark ? '#14141B' : palette.iron[0],
      paddingLG: 24,
    },

    Modal: {
      colorBgElevated: dark ? '#1C1C25' : palette.iron[0],
      borderRadiusLG: 14,
      headerBg: 'transparent',
      titleFontSize: 15,
      titleLineHeight: 1.46,
      contentBg: 'transparent',
      footerBg: 'transparent',
      paddingContentHorizontal: 24,
    },

    Tabs: {
      cardBg: 'transparent',
      itemColor: dark ? '#9A9AA6' : palette.iron[600],
      itemHoverColor: dark ? '#FFFFFF' : palette.iron[950],
      itemSelectedColor: dark ? '#FFFFFF' : palette.iron[950],
      titleFontSize: 13,
      horizontalItemPadding: '10px 4px',
      horizontalMargin: '0 0 16px 0',
      inkBarColor: dark ? palette.quench.darkAnchor : palette.quench[500],
    },

    Tooltip: {
      colorBgSpotlight: dark ? '#2C2C36' : palette.iron[900],
      colorTextLightSolid: '#FFFFFF',
      borderRadius: 6,
      fontSize: 12,
      paddingSM: 8,
      paddingXS: 6,
    },

    Notification: {
      colorBgElevated: dark ? '#1C1C25' : palette.iron[0],
      borderRadiusLG: 12,
    },

    Message: {
      colorBgElevated: dark ? '#25252F' : palette.iron[900],
      contentBg: dark ? '#25252F' : palette.iron[900],
      contentPadding: '8px 14px',
    },

    Progress: {
      defaultColor: dark ? palette.quench.darkAnchor : palette.quench[500],
      remainingColor: dark
        ? 'rgba(255, 255, 255, 0.06)'
        : palette.iron[100],
    },

    Switch: {
      colorPrimary: dark ? palette.quench.darkAnchor : palette.quench[500],
      colorPrimaryHover: dark ? '#9494FF' : palette.quench[400],
      handleShadow:
        '0 1px 2px rgba(0, 0, 0, 0.20), 0 0 0 1px rgba(0, 0, 0, 0.04)',
    },

    Segmented: {
      itemSelectedBg: dark ? '#25252F' : palette.iron[0],
      itemSelectedColor: dark ? '#FFFFFF' : palette.iron[950],
      itemColor: dark ? '#9A9AA6' : palette.iron[600],
      itemHoverColor: dark ? '#FFFFFF' : palette.iron[900],
      trackBg: dark ? 'rgba(255, 255, 255, 0.04)' : palette.iron[100],
      trackPadding: 3,
      borderRadius: 8,
      borderRadiusSM: 6,
    },
  };
}

// ============================================================================
// XTERM.JS PALETTE — terminal stays dark in BOTH themes (developer norm),
// but the chrome around it adopts the active theme. Keep ANSI 16 in sync
// with the rest of the system: backgrounds tuned to the elevated dark surface,
// foreground on the upper text ramp, ANSI colors share hue with semantic tokens.
// ============================================================================

export const xtermTheme = {
  // Common (used as the dark terminal surface in both themes)
  background: '#0E0E13',         // Iron 950 — pairs with bgLayout in dark
  foreground: '#E5E5EA',
  cursor: '#7C7CFF',             // Quench dark anchor
  cursorAccent: '#0E0E13',
  selectionBackground: 'rgba(124, 124, 255, 0.32)',

  // ANSI 16 — desaturated, harmonized with the Quench palette
  black:         '#1C1C25',
  red:           '#F07383',      // Ember dark anchor
  green:         '#5BC893',      // Birch dark anchor
  yellow:        '#E8B765',      // Amber dark anchor
  blue:          '#7C7CFF',      // Quench dark anchor
  magenta:       '#B58BFF',      // shifted from blue, distinct
  cyan:          '#5DC6DF',      // Argon dark anchor
  white:         '#D6D6DD',
  brightBlack:   '#5A5A66',
  brightRed:     '#F39AA5',
  brightGreen:   '#7CD6A6',
  brightYellow:  '#EEC588',
  brightBlue:    '#9494FF',
  brightMagenta: '#C7A5FF',
  brightCyan:    '#7DD4E5',
  brightWhite:   '#FFFFFF',
} as const;

// ============================================================================
// Default export — picks light. Swap by reading user pref + matchMedia in App.
// ============================================================================

export const theme = lightTheme;
export default theme;
