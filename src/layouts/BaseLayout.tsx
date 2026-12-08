import React, { useEffect, useState } from 'react';
import {
  Button,
  Drawer,
  Flex,
  Grid,
  Image,
  Layout,
  Menu,
  Space,
  Switch,
  Typography,
  theme,
  type MenuProps,
} from 'antd';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import {
  DoubleLeftOutlined,
  DoubleRightOutlined,
  MenuOutlined,
  MoonOutlined,
  SunOutlined,
} from '@ant-design/icons';
import { useThemeMode } from '@/app/ThemeModeProvider';
import { NotificationsDropdown } from '@/modules/notifications/components/NotificationsDropdown';
import { SafeAvatar } from '@/shared/components/SafeAvatar';
import { useGetMeQuery } from '@/store/api/endpoints/authApi';
import type { UserRole } from '@/store/api/types';
import { baseApi } from '@/store/api/baseApi';
import { layoutChrome } from '@/styles/antdTheme';
import logoIcon from '@/assets/icons/logoIcon.svg';
import logoFull from '@/assets/icons/logofull.png';
import type { AppNavItem } from '@/layouts/types';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const roleLabels: Record<UserRole, string> = {
  OWNER: 'Власник',
  ADMIN: 'Адміністратор',
  TEACHER: 'Викладач',
  INSTRUCTOR: 'Інструктор',
  STUDENT: 'Студент',
};

interface BaseLayoutProps {
  roleTitle: string;
  menuItems: AppNavItem[];
  routePrefix?: string;
  profilePath?: string;
  /** Mobile drawer nav (student / instructor). */
  mobileNav?: boolean;
}

export const BaseLayout: React.FC<BaseLayoutProps> = ({
  roleTitle,
  menuItems,
  routePrefix = '',
  profilePath: profilePathOverride,
  mobileNav = false,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const screens = Grid.useBreakpoint();
  const isMobile = Boolean(mobileNav && !screens.md);
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { mode, setDarkTheme } = useThemeMode();
  const { data: user } = useGetMeQuery();
  const profileName = user ? `${user.firstName} ${user.lastName}` : '';
  const profileRole = user ? roleLabels[user.role] : roleTitle;
  const navigationItems = menuItems.filter((item) => item.key !== 'logout');
  const logoutItem = menuItems.find((item) => item.key === 'logout');
  const currentPage =
    navigationItems.find((item) => item.key === location.pathname) ??
    navigationItems.find((item) => location.pathname.startsWith(`${item.key}/`));
  const pageTitle = currentPage?.label ?? roleTitle;
  const pageDescription = currentPage?.description;
  const notificationsPath = routePrefix ? `${routePrefix}/notifications` : '/notifications';
  const profilePath = profilePathOverride || (routePrefix ? `${routePrefix}/profile` : '/profile');

  const menuPropsItems: MenuProps['items'] = navigationItems.map(
    ({ key, icon, label, danger }) => ({
      key,
      icon,
      label,
      danger,
    }),
  );
  const logoutMenuItems: MenuProps['items'] = logoutItem
    ? [{ key: logoutItem.key, icon: logoutItem.icon, label: logoutItem.label, danger: logoutItem.danger }]
    : undefined;

  const {
    token: { borderRadiusLG, colorPrimary },
  } = theme.useToken();
  const chrome = layoutChrome(mode);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isMobile) setDrawerOpen(false);
  }, [isMobile]);

  const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
    if (key === 'logout') {
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      dispatch(baseApi.util.resetApiState());
      window.dispatchEvent(new Event('auth-change'));
      navigate('/login', { replace: true });
    } else {
      navigate(key);
    }
    setDrawerOpen(false);
  };

  const navMenus = (
    <div
      className="app-sider-nav"
      style={{
        flex: 1,
        minHeight: 0,
        minWidth: 0,
        overflowY: 'auto',
        overflowX: 'hidden',
        paddingBottom: 16,
      }}
    >
      <Menu
        theme="dark"
        mode="inline"
        selectedKeys={[currentPage?.key ?? location.pathname]}
        items={menuPropsItems}
        onClick={handleMenuClick}
        style={{ borderInlineEnd: 'none', width: '100%' }}
      />
      {logoutMenuItems ? (
        <Menu
          theme="dark"
          mode="inline"
          selectable={false}
          items={logoutMenuItems}
          onClick={handleMenuClick}
          style={{ borderInlineEnd: 'none', width: '100%', marginTop: 8 }}
        />
      ) : null}
    </div>
  );

  return (
    <Layout
      style={{
        height: '100vh',
        overflow: 'hidden',
        background: chrome.shellBg,
      }}
    >
      {!isMobile ? (
        <Sider
          collapsible
          collapsed={collapsed}
          onCollapse={(value) => setCollapsed(value)}
          trigger={null}
          width={248}
          styles={{
            root: {
              overflow: 'visible',
              zIndex: 3,
              height: '100vh',
              position: 'relative',
              borderRight: chrome.siderBorder,
              boxShadow: chrome.siderShadow,
            },
            body: {
              display: 'flex',
              flexDirection: 'column',
              height: '100%',
              minHeight: 0,
              overflow: 'visible',
            },
          }}
        >
          <Button
            type="primary"
            shape="circle"
            aria-label={collapsed ? 'Розгорнути меню' : 'Згорнути меню'}
            icon={collapsed ? <DoubleRightOutlined /> : <DoubleLeftOutlined />}
            onClick={() => setCollapsed((value) => !value)}
            style={{
              position: 'absolute',
              zIndex: 6,
              top: collapsed ? 54 : 78,
              right: -14,
              width: 28,
              height: 28,
              minWidth: 28,
              background: colorPrimary,
              color: '#fff',
              border: '2px solid #fff',
              boxShadow: '0 4px 14px rgba(0, 82, 255, 0.45)',
            }}
          />
          <Flex vertical style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
            <Flex
              align="center"
              justify="center"
              style={{
                flex: 'none',
                height: collapsed ? 64 : 72,
                margin: collapsed ? 8 : 16,
                overflow: 'hidden',
                minWidth: 0,
              }}
            >
              <Image
                src={collapsed ? logoIcon : logoFull}
                alt="Logo"
                preview={false}
                styles={{ root: { width: '100%', lineHeight: 0 } }}
                style={{
                  width: '100%',
                  height: collapsed ? 40 : 48,
                  objectFit: 'contain',
                }}
              />
            </Flex>
            {navMenus}
          </Flex>
        </Sider>
      ) : null}

      <Drawer
        placement="left"
        open={isMobile && drawerOpen}
        onClose={() => setDrawerOpen(false)}
        size={280}
        styles={{
          body: {
            padding: 0,
            background: '#03102B',
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
          },
          header: { background: '#03102B', borderBottom: '1px solid rgba(255,255,255,0.08)' },
        }}
        title={
          <Image
            src={logoFull}
            alt="Logo"
            preview={false}
            style={{ height: 36, objectFit: 'contain' }}
          />
        }
      >
        <Flex vertical style={{ flex: 1, minHeight: 0, paddingTop: 8 }}>
          {navMenus}
        </Flex>
      </Drawer>

      <Layout
        style={{
          background: 'transparent',
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          height: '100vh',
          overflow: 'auto',
        }}
      >
        <Header
          style={{
            margin: isMobile ? '8px 8px 0' : '12px 16px 0',
            padding: isMobile ? '0 10px' : '0 20px',
            height: isMobile ? 56 : 64,
            flex: 'none',
            borderRadius: isMobile ? 12 : 16,
            background: chrome.headerBg,
            position: 'sticky',
            top: isMobile ? 8 : 12,
            zIndex: 2,
            boxShadow: chrome.headerShadow,
            border: `1px solid ${chrome.headerBorder}`,
            display: 'flex',
            alignItems: 'center',
            lineHeight: 'normal',
          }}
        >
          <Flex align="center" justify="space-between" gap={8} style={{ width: '100%', minWidth: 0 }}>
            <Flex align="center" gap={8} style={{ minWidth: 0, flex: 1 }}>
              {isMobile ? (
                <Button
                  type="text"
                  icon={<MenuOutlined />}
                  aria-label="Відкрити меню"
                  onClick={() => setDrawerOpen(true)}
                />
              ) : null}
              <Flex vertical style={{ minWidth: 0, flex: 1 }}>
                <Text strong ellipsis style={{ fontSize: isMobile ? 15 : 16, lineHeight: '22px' }}>
                  {pageTitle}
                </Text>
                {pageDescription && !isMobile ? (
                  <Text type="secondary" ellipsis style={{ fontSize: 12, lineHeight: '16px' }}>
                    {pageDescription}
                  </Text>
                ) : null}
              </Flex>
            </Flex>
            <Space size={isMobile ? 4 : 16} align="center" style={{ flex: 'none' }}>
              {!isMobile ? (
                <Flex align="center" gap={8}>
                  <Text>Темна тема</Text>
                  <Switch
                    checked={mode === 'dark'}
                    onChange={setDarkTheme}
                    checkedChildren={<MoonOutlined />}
                    unCheckedChildren={<SunOutlined />}
                    aria-label={mode === 'dark' ? 'Увімкнути світлу тему' : 'Увімкнути темну тему'}
                  />
                </Flex>
              ) : (
                <Switch
                  size="small"
                  checked={mode === 'dark'}
                  onChange={setDarkTheme}
                  checkedChildren={<MoonOutlined />}
                  unCheckedChildren={<SunOutlined />}
                  aria-label={mode === 'dark' ? 'Увімкнути світлу тему' : 'Увімкнути темну тему'}
                />
              )}
              <NotificationsDropdown role={user?.role} centerPath={notificationsPath} />

              <Button
                type="text"
                onClick={() => navigate(profilePath)}
                aria-label={profileName ? `${profileName}, ${profileRole}` : 'Профіль'}
                style={{
                  height: isMobile ? 40 : 44,
                  padding: isMobile ? '0 4px' : '0 8px',
                  lineHeight: 1.2,
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                <Flex align="center" gap={isMobile ? 0 : 10}>
                  <SafeAvatar
                    shape="circle"
                    size={isMobile ? 36 : 40}
                    src={user?.avatarUrl}
                    name={profileName}
                    style={{ flex: 'none' }}
                  />
                  {!isMobile ? (
                    <Flex vertical justify="center" style={{ maxWidth: 180, lineHeight: 1.2 }}>
                      <Text strong ellipsis style={{ fontSize: 14, lineHeight: '18px' }}>
                        {profileName || 'Профіль'}
                      </Text>
                      <Text type="secondary" ellipsis style={{ fontSize: 12, lineHeight: '16px' }}>
                        {profileRole}
                      </Text>
                    </Flex>
                  ) : null}
                </Flex>
              </Button>
            </Space>
          </Flex>
        </Header>

        <Content
          style={{
            margin: isMobile ? 8 : 16,
            marginBottom: isMobile ? 16 : 24,
            padding: isMobile ? 12 : 24,
            paddingBottom: isMobile ? 24 : 40,
            flex: 'none',
            minHeight: 280,
            minWidth: 0,
            overflowX: 'hidden',
            background: chrome.contentBg,
            border: `1px solid ${chrome.contentBorder}`,
            boxShadow: chrome.contentShadow,
            borderRadius: isMobile ? 12 : Math.max(borderRadiusLG, 16),
          }}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};
