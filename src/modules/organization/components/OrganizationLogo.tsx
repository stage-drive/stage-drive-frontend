import { useEffect, useState } from 'react';
import { Flex, Image, theme, Typography } from 'antd';
import { BankOutlined } from '@ant-design/icons';
import { useThemeMode } from '@/app/ThemeModeProvider';
import { resolveMediaUrl } from '@/shared/utils/resolveMediaUrl';

interface OrganizationLogoProps {
  logoUrl?: string | null;
  name?: string;
  size?: number;
}

export const OrganizationLogo = ({ logoUrl, name, size = 48 }: OrganizationLogoProps) => {
  const { token } = theme.useToken();
  const { mode } = useThemeMode();
  const src = resolveMediaUrl(logoUrl);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const onDarkSurface = mode === 'dark';
  const showImage = Boolean(src) && !failed;

  return (
    <Flex
      align="center"
      justify="center"
      style={{
        width: size,
        height: size,
        flex: 'none',
        borderRadius: onDarkSurface ? token.borderRadiusLG : undefined,
        background: onDarkSurface ? token.colorFillSecondary : token.colorFillAlter,
        overflow: 'hidden',
        color: token.colorPrimary,
        fontSize: Math.max(16, Math.round(size * 0.4)),
      }}
    >
      {showImage ? (
        <Image
          src={src}
          alt={name ? `Логотип ${name}` : 'Логотип автошколи'}
          preview={false}
          styles={{ root: { width: '100%', height: '100%', lineHeight: 0 } }}
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          onError={() => setFailed(true)}
        />
      ) : (
        <Typography.Text
          strong
          style={{ margin: 0, color: token.colorPrimary, fontSize: 'inherit', lineHeight: 1 }}
          aria-label={name ? `Логотип ${name}` : 'Логотип автошколи'}
        >
          <BankOutlined />
        </Typography.Text>
      )}
    </Flex>
  );
};
