import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/theme/colors';

interface SheetModalProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function SheetModal({ visible, title, onClose, children }: SheetModalProps) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.systemBackground }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            paddingVertical: 14,
            borderBottomWidth: 1,
            borderBottomColor: colors.separator as string,
          }}
        >
          <Text
            style={{ color: colors.label, fontSize: 17, fontWeight: '800', flex: 1 }}
            numberOfLines={1}
          >
            {title}
          </Text>
          <Pressable
            onPress={onClose}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: colors.tertiarySystemBackground,
            }}
          >
            <Text style={{ color: colors.label, fontSize: 13, fontWeight: '700' }}>
              Done
            </Text>
          </Pressable>
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 36 }}
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
