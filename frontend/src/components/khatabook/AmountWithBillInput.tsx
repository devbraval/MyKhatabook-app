import * as DocumentPicker from 'expo-document-picker';
import React, { useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { AppIcon } from '@/components/ui/AppIcon';
import { useKeyboardShift } from '@/components/ui/KeyboardShiftScrollView';
import { Radius, Spacing } from '@/constants/theme';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/hooks/use-theme';
import { saveBillAttachment } from '@/services/fileSharing';

export interface BillAttachmentValue {
  billUri: string;
  billName: string;
  billMime: string;
}

interface AmountWithBillInputProps {
  label?: string;
  amount: string;
  onChangeAmount: (val: string) => void;
  bill: BillAttachmentValue;
  onChangeBill: (next: BillAttachmentValue) => void;
  error?: string;
}

export function AmountWithBillInput({
  label,
  amount,
  onChangeAmount,
  bill,
  onChangeBill,
  error,
}: AmountWithBillInputProps) {
  const theme = useTheme();
  const { t } = useLanguage();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const keyboardShift = useKeyboardShift();
  const [isPicking, setIsPicking] = useState(false);

  const resolvedLabel = label ?? t('amountAndAttachmentOptional');

  const hasBill = Boolean(bill.billUri);

  const handlePickBill = async () => {
    setIsPicking(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf', '*/*'],
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.[0]) {
        return;
      }
      const saved = await saveBillAttachment(result.assets[0]);
      onChangeBill(saved);
    } finally {
      setIsPicking(false);
    }
  };

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: theme.text }]}>{resolvedLabel}</Text>

      <View style={styles.row}>
        <View
          style={[
            styles.amountBox,
            {
              backgroundColor: theme.surface,
              borderColor: error ? theme.give : theme.border,
            },
          ]}>
          <Text style={[styles.prefix, { color: theme.textSecondary }]}>₹</Text>
          <TextInput
            ref={inputRef}
            placeholder="0"
            placeholderTextColor={theme.textSecondary}
            value={amount}
            onChangeText={onChangeAmount}
            keyboardType="numeric"
            disableFullscreenUI
            onFocus={() => keyboardShift?.notifyInputFocus(inputRef.current)}
            style={[styles.input, { color: theme.text }]}
          />
        </View>

        <Pressable
          onPress={handlePickBill}
          disabled={isPicking}
          style={({ pressed }) => [
            styles.attachBtn,
            {
              backgroundColor: hasBill ? theme.getLight : theme.primaryLight,
              borderColor: hasBill ? theme.get : theme.primary,
              opacity: isPicking ? 0.6 : pressed ? 0.85 : 1,
            },
          ]}>
          <AppIcon
            name="attach"
            size={18}
            color={hasBill ? theme.get : theme.primary}
          />
          <Text
            style={[
              styles.attachText,
              { color: hasBill ? theme.get : theme.primary },
            ]}
            numberOfLines={1}>
            {isPicking
              ? t('saving')
              : hasBill
                ? bill.billName || t('billAdded')
                : t('attachOptionalBtn')}
          </Text>
          {hasBill ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onChangeBill({ billUri: '', billName: '', billMime: '' });
              }}
              hitSlop={8}>
              <AppIcon name="close" size={14} color={theme.get} />
            </Pressable>
          ) : null}
        </Pressable>
      </View>

      {error ? (
        <Text style={[styles.error, { color: theme.give }]}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: Spacing.three,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  amountBox: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    minHeight: 48,
  },
  prefix: {
    fontSize: 16,
    fontWeight: '600',
    marginRight: 6,
  },
  input: {
    flex: 1,
    minWidth: 0,
    fontSize: 16,
    paddingVertical: 11,
  },
  attachBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    minHeight: 48,
    maxWidth: '46%',
  },
  attachText: {
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  error: {
    fontSize: 12,
    marginTop: 4,
  },
});
