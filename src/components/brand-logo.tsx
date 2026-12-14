import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { colors } from '@/theme/colors';

interface BrandLogoProps {
  size?: number;
  showText?: boolean;
  subtitle?: string;
  lightText?: boolean;
}

export function BrandLogo({
  size = 42,
  showText = false,
  subtitle,
  lightText = false,
}: BrandLogoProps) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Image
        source={require('@/assets/images/logo.png')}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
        }}
        contentFit="cover"
      />
      {showText ? (
        <View style={{ flex: 1 }}>
          <Text
            style={{
              color: lightText ? '#FFFFFF' : (colors.label as string),
              fontSize: 18,
              fontWeight: '800',
            }}
            numberOfLines={1}
          >
            Im Cold Call Agent
          </Text>
          {subtitle ? (
            <Text
              style={{
                color: lightText ? '#DBEAFE' : (colors.secondaryLabel as string),
                fontSize: 12,
                fontWeight: '600',
              }}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
