import { theme, type ThemeConfig } from 'antd';

export type ThemeMode = 'light' | 'dark';

const PRIMARY = '#0052FF';
const PRIMARY_HOVER = '#3374FF';
const PRIMARY_ACTIVE = '#003ECC';

export const getAntdTheme = (mode: ThemeMode): ThemeConfig => {
  const isLight = mode === 'light';

  return {
    algorithm: isLight ? theme.defaultAlgorithm : theme.darkAlgorithm,
    token: {
      colorPrimary: PRIMARY,
      colorLink: PRIMARY,
      colorLinkHover: PRIMARY_HOVER,
      colorLinkActive: PRIMARY_ACTIVE,
      colorError: '#f52629',
      colorSuccess: '#52C41A',
      colorWarning: '#FAAD14',
      colorInfo: PRIMARY,
      colorTextLightSolid: '#FFFFFF',
      borderRadius: 12,
      fontFamily:
        '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      controlHeight: 40,
      fontWeightStrong: 600,
      ...(isLight
        ? {
            colorBgLayout: '#f8f9fb',
            colorBgContainer: '#ffffff',
            colorBgElevated: '#ffffff',
            colorBorder: '#D0D5DD',
            colorBorderSecondary: '#E4E7EC',
            colorFillSecondary: '#EEF3FF',
          }
        : {
            colorBgBase: '#2A4068',
            colorBgLayout: '#2A4068',
            colorBgContainer: '#1C2840',
            colorBgElevated: '#314E7A',
            colorBorder: '#4A6A9A',
            colorBorderSecondary: '#3D5A86',
            colorFillSecondary: '#243552',
            colorText: '#F2F5FB',
            colorTextSecondary: '#B7C5DE',
            colorTextPlaceholder: '#8EA0BD',
            colorShadow: 'rgba(0, 0, 0, 0.45)',
          }),
    },
    components: {
      Menu: {
        darkItemColor: '#ffffff',
        darkItemHoverColor: '#ffffff',
        darkItemHoverBg: 'rgba(51, 116, 255, 0.28)',
        darkItemSelectedBg: PRIMARY,
        darkItemSelectedColor: '#ffffff',
        darkItemBg: 'transparent',
        darkSubMenuItemBg: 'transparent',
        itemMarginBlock: 4,
        itemMarginInline: 8,
        itemBorderRadius: 10,
        iconSize: 16,
      },
      Button: {
        colorPrimary: PRIMARY,
        colorPrimaryHover: PRIMARY_HOVER,
        colorPrimaryActive: PRIMARY_ACTIVE,
        primaryColor: '#FFFFFF',
        /** Secondary: blue outline; white fill in light, soft blue tint in dark */
        defaultColor: isLight ? PRIMARY : '#9EC0FF',
        defaultBorderColor: isLight ? PRIMARY : '#5B8CFF',
        defaultBg: isLight ? '#FFFFFF' : 'rgba(51, 116, 255, 0.18)',
        defaultHoverColor: isLight ? PRIMARY_HOVER : '#FFFFFF',
        defaultHoverBorderColor: isLight ? PRIMARY_HOVER : '#7AA7FF',
        defaultHoverBg: isLight ? '#EEF3FF' : 'rgba(51, 116, 255, 0.3)',
        defaultActiveColor: isLight ? PRIMARY_ACTIVE : '#FFFFFF',
        defaultActiveBorderColor: isLight ? PRIMARY_ACTIVE : PRIMARY_HOVER,
        defaultActiveBg: isLight ? '#E0EAFF' : 'rgba(51, 116, 255, 0.4)',
        textTextColor: isLight ? PRIMARY : '#E8F0FF',
        textHoverBg: isLight ? '#EEF3FF' : 'rgba(51, 116, 255, 0.18)',
        borderRadius: 10,
        controlHeight: 40,
        controlHeightLG: 44,
        contentFontSize: 14,
        fontWeight: 600,
        primaryShadow: '0 4px 12px rgba(0, 82, 255, 0.28)',
      },
      Layout: {
        siderBg: '#03102B',
        headerBg: isLight ? '#ffffff' : '#03102B',
        bodyBg: isLight ? '#f8f9fb' : '#2A4068',
        triggerBg: PRIMARY,
        lightSiderBg: '#03102B',
      },
      Card: {
        borderRadiusLG: 16,
        colorBgContainer: isLight ? '#ffffff' : '#03102B',
        colorBorderSecondary: isLight ? '#D0D5DD' : '#3D5A86',
        paddingLG: 20,
      },
      Table: {
        borderRadius: 12,
        headerBg: isLight ? '#EEF1F6' : '#243552',
        headerColor: isLight ? '#101828' : '#ffffff',
        headerSplitColor: isLight ? '#D0D5DD' : '#3D5A86',
        borderColor: isLight ? '#D0D5DD' : '#3D5A86',
        rowHoverBg: isLight ? '#EFF4FF' : 'rgba(0, 82, 255, 0.2)',
        colorBgContainer: isLight ? '#ffffff' : '#1C2840',
        headerBorderRadius: 12,
        cellFontSize: 14,
      },
      Input: {
        activeBorderColor: PRIMARY,
        hoverBorderColor: PRIMARY_HOVER,
        controlHeight: 40,
        activeShadow: '0 0 0 2px rgba(0, 82, 255, 0.22)',
        colorBorder: isLight ? '#D0D5DD' : '#5A7AAB',
        colorBgContainer: isLight ? '#ffffff' : '#243552',
        hoverBg: isLight ? '#ffffff' : '#2A4068',
        activeBg: isLight ? '#ffffff' : '#2A4068',
      },
      Select: {
        colorPrimary: PRIMARY,
        borderRadius: 10,
        controlHeight: 40,
        colorBorder: isLight ? '#D0D5DD' : '#5A7AAB',
        selectorBg: isLight ? '#ffffff' : '#243552',
      },
      DatePicker: {
        colorPrimary: PRIMARY,
        borderRadius: 10,
        controlHeight: 40,
        colorBorder: isLight ? '#D0D5DD' : '#5A7AAB',
        colorBgContainer: isLight ? '#ffffff' : '#243552',
        hoverBg: isLight ? '#ffffff' : '#2A4068',
        activeBg: isLight ? '#ffffff' : '#2A4068',
      },
      Modal: {
        colorPrimary: PRIMARY,
        borderRadiusLG: 16,
        contentBg: isLight ? '#ffffff' : '#1C2840',
        headerBg: isLight ? '#ffffff' : '#1C2840',
      },
      Notification: {
        colorPrimary: PRIMARY,
        borderRadius: 8,
      },
      Message: {
        colorPrimary: PRIMARY,
        borderRadius: 8,
      },
      Switch: {
        colorPrimary: PRIMARY,
        borderRadius: 8,
      },
      Checkbox: {
        colorPrimary: PRIMARY,
        borderRadius: 8,
      },
      Radio: {
        colorPrimary: PRIMARY,
        borderRadius: 8,
      },
      Progress: {
        colorPrimary: PRIMARY,
        borderRadius: 8,
      },
      Slider: {
        colorPrimary: PRIMARY,
        borderRadius: 8,
      },
      Tabs: {
        colorPrimary: PRIMARY,
        borderRadius: 8,
      },
      Calendar: {
        colorPrimary: PRIMARY,
        borderRadius: 8,
      },
      Dropdown: {
        colorPrimary: PRIMARY,
        borderRadius: 8,
      },
      Tooltip: {
        colorPrimary: PRIMARY,
        borderRadius: 8,
      },
      Spin: {
        colorPrimary: PRIMARY,
        borderRadius: 8,
      },
      Avatar: {
        colorPrimary: PRIMARY,
        borderRadius: 8,
      },
      Tag: {
        colorPrimary: PRIMARY,
        borderRadiusSM: 8,
        defaultBg: isLight ? '#EEF1F6' : '#314E7A',
        defaultColor: isLight ? '#344054' : '#FFFFFF',
        fontSizeSM: 12,
      },
      Badge: {
        colorError: '#f52629',
        textFontSize: 12,
        textFontWeight: 700,
        statusSize: 8,
      },
      Breadcrumb: {
        colorPrimary: PRIMARY,
        borderRadius: 8,
      },
    },
  };
};

/** Page chrome backgrounds used by layout (not Ant Design tokens). */
export const layoutChrome = (mode: ThemeMode) => {
  const isLight = mode === 'light';
  return {
    bodyBg: isLight ? '#f8f9fb' : '#2A4068',
    shellBg: isLight
      ? 'radial-gradient(1100px 480px at 10% -10%, rgba(0, 82, 255, 0.1), transparent 55%), #f8f9fb'
      : 'radial-gradient(1000px 460px at 8% -8%, rgba(0, 82, 255, 0.22), transparent 52%), #2A4068',
    contentBg: isLight ? '#ffffff' : '#1C2840',
    contentBorder: isLight ? '#D0D5DD' : '#3D5A86',
    contentShadow: isLight
      ? '0 2px 8px rgba(3, 16, 43, 0.08)'
      : '0 4px 16px rgba(0, 0, 0, 0.35)',
    headerBg: isLight ? '#ffffff' : '#03102B',
    headerBorder: isLight ? '#D0D5DD' : '#3D5A86',
    headerShadow: isLight
      ? '0 4px 14px rgba(3, 16, 43, 0.1)'
      : '0 8px 20px rgba(0, 0, 0, 0.4)',
    siderBorder: '1px solid rgba(255, 255, 255, 0.12)',
    siderShadow: '4px 0 16px rgba(3, 16, 43, 0.22)',
  };
};
