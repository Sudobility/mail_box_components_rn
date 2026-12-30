import React from 'react';
import { View, Text, type ViewProps } from 'react-native';
import { cn } from '../index';
import { Image } from '../ui/Image';

export type WalletProvider =
  | 'metamask'
  | 'walletconnect'
  | 'coinbase'
  | 'rainbow'
  | 'phantom'
  | 'trust'
  | 'generic';

export interface WalletIconProps extends ViewProps {
  /** The wallet's display name (`MetaMask`, `WalletConnect`, ...), as on web. */
  wallet: string;
  /** The wagmi connector, for its icon (a raster image; see below). */
  connector?: { icon?: string };
  /** The icon's box (`w-8 h-8`); with `showLabel`, the row around it. */
  className?: string;
  /**
   * Accepted for the web's signature and ignored: the web falls back to icon
   * files under this path, React Native to a glyph.
   */
  iconBasePath?: string;
  /** @deprecated Derived from `wallet`; pass it only to override that. */
  provider?: WalletProvider;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

const walletConfig: Record<
  WalletProvider,
  { label: string; emoji: string; color: string }
> = {
  metamask: {
    label: 'MetaMask',
    emoji: '🦊',
    color: 'bg-warning/10 ',
  },
  walletconnect: {
    label: 'WalletConnect',
    emoji: '🔗',
    color: 'bg-primary/10',
  },
  coinbase: {
    label: 'Coinbase',
    emoji: '🔵',
    color: 'bg-primary/10',
  },
  rainbow: {
    label: 'Rainbow',
    emoji: '🌈',
    color: 'bg-accent',
  },
  phantom: {
    label: 'Phantom',
    emoji: '👻',
    color: 'bg-accent',
  },
  trust: {
    label: 'Trust Wallet',
    emoji: '🛡️',
    color: 'bg-primary/10',
  },
  generic: {
    label: 'Wallet',
    emoji: '💳',
    color: 'bg-muted',
  },
};

const sizeClasses = {
  sm: 'w-6 h-6',
  md: 'w-10 h-10',
  lg: 'w-14 h-14',
};

const textSizes = {
  sm: 'text-sm',
  md: 'text-lg',
  lg: 'text-2xl',
};

/** The known wallet a display name belongs to (`'generic'` otherwise). */
export const walletProviderOf = (name: string): WalletProvider => {
  const lower = name.toLowerCase();
  if (lower.includes('metamask')) return 'metamask';
  if (lower.includes('walletconnect')) return 'walletconnect';
  if (lower.includes('coinbase')) return 'coinbase';
  if (lower.includes('rainbow')) return 'rainbow';
  if (lower.includes('phantom')) return 'phantom';
  if (lower.includes('trust')) return 'trust';
  return 'generic';
};

/** Raster images only: React Native's image view cannot draw an SVG. */
const isRaster = (uri: string) =>
  /^https?:\/\/.+\.(png|jpe?g|webp)(\?.*)?$/i.test(uri) ||
  /^data:image\/(png|jpe?g|webp)/i.test(uri);

/**
 * A wallet's icon: the connector's own image when it is a raster one (a
 * wallet announced over EIP-6963 usually sends an SVG, which React Native's
 * image view cannot draw), else a glyph for the wallet named. Announced as
 * `<wallet> wallet`, the web's `alt`.
 */
export const WalletIcon: React.FC<WalletIconProps> = ({
  wallet,
  connector,
  provider,
  size = 'md',
  showLabel = false,
  className,
  iconBasePath: _iconBasePath,
  ...props
}) => {
  const [failed, setFailed] = React.useState(false);
  const config = walletConfig[provider ?? walletProviderOf(wallet)];
  const icon = connector?.icon;
  const box = cn(sizeClasses[size], !showLabel && className);

  return (
    <View
      className={cn('flex-row items-center gap-2', showLabel && className)}
      accessibilityLabel={`${wallet} wallet`}
      {...props}
    >
      {icon && isRaster(icon) && !failed ? (
        <Image
          src={icon}
          // The row around it is what is announced.
          alt=''
          objectFit='contain'
          rounded='lg'
          onError={() => setFailed(true)}
          className={box}
        />
      ) : (
        <View
          className={cn(
            'rounded-full items-center justify-center',
            config.color,
            box
          )}
        >
          <Text className={textSizes[size]}>{config.emoji}</Text>
        </View>
      )}
      {showLabel && (
        <Text className='text-foreground font-medium'>{config.label}</Text>
      )}
    </View>
  );
};
