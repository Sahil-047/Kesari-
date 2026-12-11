"use client";

import { AntdRegistry } from "@ant-design/nextjs-registry";
import { App, ConfigProvider, theme, type ThemeConfig } from "antd";
import enGB from "antd/locale/en_GB";
import type { ReactNode } from "react";

/**
 * Kesari Studio: soft black throughout (as in Notion's dark mode), white type,
 * a white main button with black type and quiet grey ones beside it.
 * Saving is green; discarding, deleting, logging out and errors are red. `ink` is the white used for
 * emphasis; anything sitting on it uses `onInk`.
 */
export const STUDIO = {
  ink: "#ffffff",
  onInk: "#191919",
  inkSoft: "#e3e3e3",
  text: "#f1f1f1",
  muted: "#b8b8b8",
  faint: "#a0a0a0",
  disabled: "#858585",
  border: "#484848",
  hairline: "#333333",
  wash: "#333333",
  subtle: "#2a2a2a",
  surface: "#202020",
  page: "#191919",
  danger: "#ff6b6b",
  raised: "#252525",
} as const;

/** Studio UI sans (Geist) + display serif (Cas Olgans) from the root layout. */
const FONT =
  "var(--font-geist-sans), 'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
export const DISPLAY_FONT = FONT;

export const STUDIO_WELCOME_KEY = "kesari-studio-welcome";

export const studioTheme: ThemeConfig = {
  // The dark algorithm dims the main colours; the Studio's white and red stay exact.
  algorithm: (seed, map) => ({
    ...theme.darkAlgorithm(seed, map),
    colorPrimary: STUDIO.ink,
    colorInfo: STUDIO.ink,
    colorSuccess: STUDIO.ink,
    colorWarning: STUDIO.inkSoft,
    colorError: STUDIO.danger,
    colorLink: STUDIO.ink,
  }),
  token: {
    colorPrimary: STUDIO.ink,
    colorPrimaryHover: "#d9d9d9",
    colorPrimaryActive: "#bfbfbf",
    colorPrimaryBg: STUDIO.wash,
    colorPrimaryBgHover: STUDIO.border,
    colorPrimaryBorder: STUDIO.faint,
    colorPrimaryText: STUDIO.ink,
    // Type on white: buttons, badges, tooltips, the picked day in a calendar.
    colorTextLightSolid: STUDIO.onInk,
    colorBgSpotlight: STUDIO.ink,
    colorInfo: STUDIO.ink,
    colorSuccess: STUDIO.ink,
    colorWarning: STUDIO.inkSoft,
    colorError: STUDIO.danger,
    colorErrorText: STUDIO.danger,
    colorErrorHover: "#ff7875",
    colorLink: STUDIO.ink,
    colorLinkHover: STUDIO.inkSoft,
    colorText: STUDIO.text,
    colorTextSecondary: STUDIO.muted,
    colorTextTertiary: STUDIO.faint,
    colorTextQuaternary: STUDIO.disabled,
    colorBorder: STUDIO.border,
    colorBorderSecondary: STUDIO.hairline,
    colorSplit: STUDIO.hairline,
    colorBgLayout: STUDIO.page,
    colorBgContainer: STUDIO.surface,
    colorBgElevated: STUDIO.raised,
    colorBgContainerDisabled: STUDIO.subtle,
    colorTextDisabled: STUDIO.disabled,
    colorTextPlaceholder: STUDIO.faint,
    colorBgMask: "rgba(0, 0, 0, 0.6)",
    colorFillSecondary: STUDIO.wash,
    colorFillTertiary: STUDIO.subtle,
    colorFillQuaternary: STUDIO.wash,
    colorBgTextHover: STUDIO.wash,
    fontFamily: FONT,
    fontSize: 15,
    fontWeightStrong: 600,
    borderRadius: 8,
    borderRadiusLG: 12,
    borderRadiusSM: 6,
    controlHeight: 36,
    controlHeightLG: 42,
    controlHeightSM: 28,
    lineWidth: 1,
    lineWidthFocus: 2,
    boxShadow: "0 12px 32px rgba(0, 0, 0, 0.5)",
    boxShadowSecondary: "0 12px 32px rgba(0, 0, 0, 0.5)",
    boxShadowTertiary: "none",
    motionDurationFast: "0.1s",
    motionDurationMid: "0.18s",
    motionDurationSlow: "0.24s",
    motionEaseOut: "cubic-bezier(0.23, 1, 0.32, 1)",
  },
  components: {
    Layout: {
      siderBg: STUDIO.surface,
      headerBg: "rgba(25, 25, 25, 0.92)",
      bodyBg: STUDIO.page,
      headerHeight: 56,
    },
    Menu: {
      itemBg: "transparent",
      itemColor: STUDIO.muted,
      itemHoverColor: STUDIO.text,
      itemHoverBg: STUDIO.wash,
      itemSelectedBg: STUDIO.wash,
      itemSelectedColor: STUDIO.text,
      itemActiveBg: STUDIO.hairline,
      itemHeight: 38,
      itemBorderRadius: 8,
      itemMarginInline: 10,
      itemMarginBlock: 2,
      groupTitleColor: STUDIO.faint,
      groupTitleFontSize: 11,
      activeBarBorderWidth: 0,
      iconSize: 15,
    },
    Button: {
      // The main button is white with black type; the others are quiet grey.
      primaryColor: STUDIO.onInk,
      defaultBg: STUDIO.wash,
      defaultColor: STUDIO.ink,
      defaultBorderColor: STUDIO.border,
      defaultHoverBg: "#404040",
      defaultHoverColor: STUDIO.ink,
      defaultHoverBorderColor: "#5c5c5c",
      defaultActiveBg: "#4a4a4a",
      defaultActiveColor: STUDIO.ink,
      defaultActiveBorderColor: "#5c5c5c",
      dangerColor: "#ffffff",
      primaryShadow: "none",
      defaultShadow: "none",
      dangerShadow: "none",
      fontWeight: 500,
    },
    Card: {
      headerFontSize: 14,
      headerHeight: 52,
      headerHeightSM: 44,
      paddingLG: 22,
    },
    Table: {
      headerBg: STUDIO.subtle,
      headerColor: STUDIO.muted,
      headerSplitColor: "transparent",
      borderColor: STUDIO.hairline,
      rowHoverBg: STUDIO.subtle,
      rowSelectedBg: STUDIO.wash,
      cellPaddingBlock: 14,
      headerBorderRadius: 0,
    },
    Input: {
      activeShadow: "0 0 0 3px rgba(255, 255, 255, 0.16)",
      hoverBorderColor: STUDIO.faint,
      activeBorderColor: STUDIO.ink,
    },
    InputNumber: {
      activeShadow: "0 0 0 3px rgba(255, 255, 255, 0.16)",
      hoverBorderColor: STUDIO.faint,
      activeBorderColor: STUDIO.ink,
    },
    Select: {
      activeOutlineColor: "rgba(255, 255, 255, 0.16)",
      hoverBorderColor: STUDIO.faint,
      activeBorderColor: STUDIO.ink,
      optionSelectedBg: STUDIO.wash,
      optionSelectedFontWeight: 500,
    },
    DatePicker: {
      activeShadow: "0 0 0 3px rgba(255, 255, 255, 0.16)",
      hoverBorderColor: STUDIO.faint,
      activeBorderColor: STUDIO.ink,
    },
    Segmented: {
      trackBg: STUDIO.wash,
      itemSelectedBg: "#505050",
      itemSelectedColor: STUDIO.ink,
      itemColor: STUDIO.muted,
      itemHoverColor: STUDIO.text,
    },
    Statistic: { titleFontSize: 13, contentFontSize: 26 },
    Switch: { handleBg: STUDIO.onInk },
    Progress: { defaultColor: STUDIO.ink, remainingColor: STUDIO.wash },
    Steps: { iconSize: 28 },
    Drawer: { footerPaddingBlock: 14, footerPaddingInline: 24 },
    Breadcrumb: {
      itemColor: STUDIO.faint,
      lastItemColor: STUDIO.muted,
      linkColor: STUDIO.faint,
      linkHoverColor: STUDIO.text,
      separatorColor: STUDIO.disabled,
    },
    Badge: { indicatorHeight: 18, indicatorHeightSM: 16 },
    Alert: { withDescriptionPadding: "14px 16px" },
    Collapse: { headerBg: STUDIO.surface, contentBg: STUDIO.surface },
  },
};

export default function AdminProviders({ children }: { children: ReactNode }) {
  return (
    <AntdRegistry>
      <ConfigProvider theme={studioTheme} locale={enGB}>
        <App>{children}</App>
      </ConfigProvider>
    </AntdRegistry>
  );
}
