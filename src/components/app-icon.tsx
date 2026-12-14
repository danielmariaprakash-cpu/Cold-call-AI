import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SymbolView, type SFSymbol } from 'expo-symbols';
import type { ColorValue } from 'react-native';

import { colors } from '@/theme/colors';

interface AppIconProps {
  sf: SFSymbol;
  md: keyof typeof MaterialIcons.glyphMap;
  size?: number;
  color?: ColorValue;
}

export function AppIcon({ sf, md, size = 20, color = colors.label }: AppIconProps) {
  if (process.env.EXPO_OS === 'ios') {
    return (
      <SymbolView
        name={sf}
        tintColor={color as string}
        resizeMode="scaleAspectFit"
        style={{ width: size, height: size }}
      />
    );
  }
  return <MaterialIcons name={md} size={size} color={color as string} />;
}
