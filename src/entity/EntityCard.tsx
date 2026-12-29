import React from 'react';
import { View, Text, Pressable, Image } from 'react-native';
import type { GestureResponderEvent, StyleProp, ViewStyle } from 'react-native';
import { colors } from '@sudobility/design';
import type { EntityWithRole } from '@sudobility/types';
import { cn, pressProps } from '../index';
import { BuildingOffice2Icon, UserIcon } from './icons';
import { RoleBadge, splitBadgeClasses } from './RoleBadge';
import {
  pressHandler,
  type WebEventHandler,
  type WebPointerEvent,
} from '../index';

/** Tracking data for EntityCard actions */
export interface EntityCardTrackingData {
  action: 'click';
  trackingLabel?: string;
  componentName?: string;
}

export interface EntityCardProps {
  /** Entity to display */
  entity: EntityWithRole;
  /** Whether this is the currently selected entity */
  isSelected?: boolean;
  /** Called when pressed, with a web-style event. */
  onClick?: WebEventHandler<WebPointerEvent>;
  /** @deprecated Use `onClick`. Removed in the next release. */
  onPress?: () => void;
  /** Additional class names */
  className?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** Optional tracking callback */
  onTrack?: (data: EntityCardTrackingData) => void;
  /** Optional tracking label */
  trackingLabel?: string;
  /** Optional component name for tracking */
  componentName?: string;
}

const badge = colors.component.badge;
const personalAvatar = splitBadgeClasses(
  `${badge.primary.base} ${badge.primary.dark}`
).box;
const organizationAvatar = splitBadgeClasses(
  `${badge.warning.base} ${badge.warning.dark}`
).box;

/**
 * EntityCard - Card displaying an entity: avatar or type icon, name, the
 * user's role, the workspace type and the description.
 *
 * RN counterpart of the web's `EntityCard` (`@sudobility/components/entity`).
 */
export const EntityCard: React.FC<EntityCardProps> = ({
  entity,
  isSelected = false,
  onClick,
  onPress,
  className,
  style,
  testID,
  onTrack,
  trackingLabel,
  componentName = 'EntityCard',
}) => {
  const isPersonal = entity.entityType === 'personal';
  const Icon = isPersonal ? UserIcon : BuildingOffice2Icon;

  const interactive = Boolean(onClick || onPress);

  const handlePress = (event: GestureResponderEvent) => {
    onTrack?.({ action: 'click', trackingLabel, componentName });
    pressHandler(onClick, onPress)?.(event);
  };

  return (
    <Pressable
      {...pressProps(interactive ? handlePress : undefined, !interactive)}
      disabled={!interactive}
      className={cn(
        'rounded-lg border p-4',
        interactive && 'active:opacity-80',
        isSelected ? 'border-primary bg-primary/5' : 'border-border bg-card',
        className
      )}
      style={style}
      testID={testID}
      accessibilityRole={interactive ? 'button' : undefined}
      accessibilityLabel={`${entity.displayName}, ${entity.userRole}`}
      accessibilityState={{ selected: isSelected, disabled: !interactive }}
    >
      <View className='flex-row items-start gap-3'>
        {/* Avatar/Icon */}
        <View
          className={cn(
            'h-10 w-10 items-center justify-center overflow-hidden rounded-full',
            isPersonal ? personalAvatar : organizationAvatar
          )}
        >
          {entity.avatarUrl ? (
            <Image
              source={{ uri: entity.avatarUrl }}
              className='h-10 w-10 rounded-full'
              accessibilityLabel={entity.displayName}
              accessibilityIgnoresInvertColors
            />
          ) : (
            <Icon
              size={20}
              className={isPersonal ? 'text-primary' : 'text-accent-foreground'}
            />
          )}
        </View>

        {/* Content */}
        <View className='min-w-0 flex-1'>
          <View className='flex-row items-center gap-2'>
            <Text
              className='shrink text-base font-medium text-foreground'
              numberOfLines={1}
            >
              {entity.displayName}
            </Text>
            <RoleBadge role={entity.userRole} />
          </View>
          <Text className='text-sm text-muted-foreground'>
            {isPersonal ? 'Personal workspace' : 'Organization'}
          </Text>
          {entity.description ? (
            <Text
              className='mt-1 text-sm text-muted-foreground'
              numberOfLines={2}
            >
              {entity.description}
            </Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
};

export default EntityCard;
