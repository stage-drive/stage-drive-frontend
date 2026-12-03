import React, { useState } from 'react';
import {
  Avatar,
  Flex,
  Image,
  Layout,
  Menu,
  Switch,
  theme,
  Button,
  Space,
  Typography,
  type MenuProps,
} from 'antd';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import {
  UserOutlined,
  DoubleLeftOutlined,
  DoubleRightOutlined,
  MoonOutlined,
  SunOutlined,
} from '@ant-design/icons';
import { useThemeMode } from '@/app/ThemeModeProvider';
import { NotificationsDropdown } from '@/modules/notifications/components/NotificationsDropdown';
import { resolveMediaUrl } from '@/shared/utils/resolveMediaUrl';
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
}

export const BaseLayout: React.FC<BaseLayoutProps> = ({
  roleTitle,
  menuItems,
  routePrefix = '',
  profilePath: profilePathOverride,
}) => {
  const [collapsed, setCollapsed] = useState(false);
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
  };

  return (
    <Layout style={{ minHeight: '100vh', background: chrome.shellBg }}>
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
            borderRight: chrome.siderBorder,
            boxShadow: chrome.siderShadow,
          },
          body: { display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 },
        }}
      >
        <Flex vertical style={{ position: 'relative', flex: 1, minHeight: 0 }}>
          <Button
            type="primary"
            shape="circle"
            aria-label={collapsed ? 'Розгорнути меню' : 'Згорнути меню'}
            icon={collapsed ? <DoubleRightOutlined /> : <DoubleLeftOutlined />}
            onClick={() => setCollapsed((value) => !value)}
            style={{
              position: 'absolute',
              zIndex: 5,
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

          <Menu
            theme="dark"
            mode="inline"
            selectedKeys={[currentPage?.key ?? location.pathname]}
            items={menuPropsItems}
            onClick={handleMenuClick}
            style={{ flex: 'none' }}
          />
          {logoutMenuItems ? (
            <Menu
              theme="dark"
              mode="inline"
              selectable={false}
              items={logoutMenuItems}
              onClick={handleMenuClick}
              style={{ flex: 'none', marginTop: 'auto', marginBottom: 16 }}
            />
          ) : null}
        </Flex>
      </Sider>

      <Layout style={{ background: 'transparent' }}>
        <Header
          style={{
            margin: '12px 16px 0',
            padding: '0 20px',
            height: 64,
            borderRadius: 16,
            background: chrome.headerBg,
            position: 'relative',
            zIndex: 2,
            boxShadow: chrome.headerShadow,
            border: `1px solid ${chrome.headerBorder}`,
            display: 'flex',
            alignItems: 'center',
            lineHeight: 'normal',
          }}
        >
          <Flex align="center" justify="space-between" style={{ width: '100%' }}>
            <Flex vertical style={{ minWidth: 0, maxWidth: '50%' }}>
              <Text strong ellipsis style={{ fontSize: 16, lineHeight: '22px' }}>
                {pageTitle}
              </Text>
              {pageDescription ? (
                <Text type="secondary" ellipsis style={{ fontSize: 12, lineHeight: '16px' }}>
                  {pageDescription}
                </Text>
              ) : null}
            </Flex>
            <Space size={16} align="center">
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
              <NotificationsDropdown role={user?.role} centerPath={notificationsPath} />

              <Button
                type="text"
                onClick={() => navigate(profilePath)}
                aria-label={profileName ? `${profileName}, ${profileRole}` : 'Профіль'}
                style={{
                  height: 44,
                  padding: '0 8px',
                  lineHeight: 1.2,
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                <Flex align="center" gap={10}>
                  <Avatar
                    shape="circle"
                    size={40}
                    src={resolveMediaUrl(user?.avatarUrl)}
                    icon={<UserOutlined />}
                    style={{ flex: 'none' }}
                  />
                  <Flex vertical justify="center" style={{ maxWidth: 180, lineHeight: 1.2 }}>
                    <Text strong ellipsis style={{ fontSize: 14, lineHeight: '18px' }}>
                      {profileName || 'Профіль'}
                    </Text>
                    <Text type="secondary" ellipsis style={{ fontSize: 12, lineHeight: '16px' }}>
                      {profileRole}
                    </Text>
                  </Flex>
                </Flex>
              </Button>
            </Space>
          </Flex>
        </Header>

        <Content
          style={{
            margin: 16,
            padding: 24,
            minHeight: 280,
            background: chrome.contentBg,
            border: `1px solid ${chrome.contentBorder}`,
            boxShadow: chrome.contentShadow,
            borderRadius: Math.max(borderRadiusLG, 16),
          }}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};
