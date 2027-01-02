import React from 'react';
import { View, Text, type ViewProps } from 'react-native';
import {
  cn,
  Dropdown,
  Avatar,
  Badge,
  ChainBadge,
  type DropdownItem,
  type ChainType,
} from '../index';
import { chainBadgeLabel } from '../ui/ChainBadge/ChainBadge';
import { textVariants } from '@sudobility/design';
import type {
  AuthStatus,
  ChainType as WalletChainType,
} from '@sudobility/types';

/** Authentication status used to drive the status badge. */
export type WalletAuthStatus = 'verified' | 'connected' | 'disconnected';

export interface WalletMenuItem {
  id: string;
  label: string;
  /** Optional leading icon: a component, as on web. */
  icon?: React.ComponentType<{ className?: string }>;
  /** Called when pressed (the web's signature: no event); the menu closes. */
  onClick: () => void;
  /** @deprecated Use `onClick`. Removed in the next release. */
  onPress?: () => void;
  disabled?: boolean;
  separator?: boolean;
}

export interface WalletDropdownMenuProps extends Omit<ViewProps, 'children'> {
  /** Wallet address to display */
  walletAddress: string;
  /**
   * Authentication status for status badge: the `AuthStatus` of
   * `@sudobility/types`, or its value.
   */
  authStatus: AuthStatus | WalletAuthStatus;
  /**
   * Chain type for chain badge: the `ChainType` of `@sudobility/types`, or
   * one of the chain badge's names.
   */
  chainType: WalletChainType | ChainType | 'unknown';
  /** Menu items provided by consumer */
  menuItems: WalletMenuItem[];
  /** Optional user avatar URL */
  avatar?: string;
  /** Optional display name (falls back to formatted address) */
  displayName?: string;
  /** Optional custom address formatter */
  formatAddress?: (address: string) => string;
  /** Optional custom labels for status badge */
  statusLabels?: {
    verified?: string;
    connected?: string;
    disconnected?: string;
  };
  /** Optional className for the trigger button */
  className?: string;
  /** Dropdown alignment */
  align?: 'left' | 'right';
}

const defaultFormatAddress = (address: string): string => {
  if (address.length <= 10) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

const statusVariant: Record<
  WalletAuthStatus,
  'success' | 'primary' | 'default'
> = {
  verified: 'success',
  connected: 'primary',
  disconnected: 'default',
};

const defaultStatusLabel: Record<WalletAuthStatus, string> = {
  verified: 'Verified',
  connected: 'Connected',
  disconnected: 'Disconnected',
};

/**
 * WalletDropdownMenu - A connected wallet dropdown menu component (React Native)
 *
 * Displays wallet address, status badges, and a customizable dropdown menu.
 * All menu items and actions are provided by the consumer for maximum
 * flexibility.
 */
export const WalletDropdownMenu: React.FC<WalletDropdownMenuProps> = ({
  walletAddress,
  authStatus,
  chainType,
  menuItems,
  avatar,
  displayName,
  formatAddress = defaultFormatAddress,
  statusLabels,
  className,
  align = 'right',
  ...props
}) => {
  // The enum's values are these strings.
  const status = authStatus as WalletAuthStatus;
  const statusLabel = statusLabels?.[status] ?? defaultStatusLabel[status];

  const formattedAddress = formatAddress(walletAddress);
  const display = displayName || formattedAddress;

  // The web's trigger is a button named by what it shows: the wallet, its
  // status and its chain. The same here, instead of the kit's "Open menu".
  const triggerLabel = [
    display,
    statusLabel,
    chainType !== 'unknown' ? chainBadgeLabel(chainType as ChainType) : '',
  ]
    .filter(Boolean)
    .join(' ');

  const items: DropdownItem[] = menuItems.map(item => ({
    id: item.id,
    label: item.label,
    icon: item.icon,
    onClick: item.onClick,
    onPress: item.onPress,
    disabled: item.disabled,
    separator: item.separator,
  }));

  return (
    <Dropdown
      items={items}
      align={align}
      triggerLabel={triggerLabel}
      trigger={
        // The kit's Dropdown wraps `trigger` in its own Pressable that opens
        // the menu, so this is a plain layout container.
        <View
          className={cn(
            'flex-row items-center gap-2 px-3 py-2 rounded-lg',
            className
          )}
          {...props}
        >
          {avatar ? <Avatar src={avatar} alt={display} size='sm' /> : null}
          <View className='items-start'>
            <Text className={textVariants.label.default()}>{display}</Text>
            <View className='flex-row items-center gap-1'>
              <Badge variant={statusVariant[status]} size='sm'>
                {statusLabel}
              </Badge>
              {chainType !== 'unknown' ? (
                <ChainBadge chainType={chainType as ChainType} size='sm' />
              ) : null}
            </View>
          </View>
          {/* TODO: web used a Heroicons chevron; RN substitutes a text glyph to
              avoid adding an icon dependency. */}
          <Text className='text-base text-muted-foreground'>▾</Text>
        </View>
      }
    />
  );
};
