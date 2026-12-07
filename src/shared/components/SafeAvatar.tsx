import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Avatar } from 'antd';
import type { AvatarProps } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import { resolveMediaUrl } from '@/shared/utils/resolveMediaUrl';

export type SafeAvatarProps = Omit<AvatarProps, 'src' | 'children'> & {
  src?: string | null;
  /** Ім'я для ініціалів, якщо фото немає або 404 (Cloud Run uploads). */
  name?: string | null;
  children?: ReactNode;
};

function initialsFromName(name?: string | null): string | undefined {
  if (!name) return undefined;
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  if (!parts.length) return undefined;
  return parts.map((part) => part[0]?.toUpperCase() ?? '').join('') || undefined;
}

/**
 * Avatar з graceful fallback: битий /uploads/... на Cloud Run
 * не лишає «дірки», показує ініціали або іконку.
 */
export const SafeAvatar = ({
  src,
  name,
  icon,
  children,
  style,
  ...rest
}: SafeAvatarProps) => {
  const resolved = useMemo(() => resolveMediaUrl(src), [src]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  const initials = initialsFromName(name);
  const showImage = Boolean(resolved) && !failed;

  return (
    <Avatar
      {...rest}
      src={showImage ? resolved : undefined}
      icon={!showImage && !initials && !children ? (icon ?? <UserOutlined />) : undefined}
      style={style as CSSProperties}
      onError={() => {
        setFailed(true);
        return false;
      }}
    >
      {!showImage ? (children ?? initials) : undefined}
    </Avatar>
  );
};
