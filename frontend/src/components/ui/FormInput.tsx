import React, { type ComponentRef, useRef } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';

import { useKeyboardShift } from '@/components/ui/KeyboardShiftScrollView';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface FormInputProps extends TextInputProps {
  label: string;
  error?: string;
  prefix?: string;
}

export function FormInput({
  label,
  error,
  prefix,
  style,
  onFocus,
  disableFullscreenUI,
  ...rest
}: FormInputProps) {
  const theme = useTheme();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const keyboardShift = useKeyboardShift();

  const handleFocus: NonNullable<TextInputProps['onFocus']> = (e) => {
    keyboardShift?.notifyInputFocus(inputRef.current);
    onFocus?.(e);
  };

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <View
        style={[
          styles.inputRow,
          {
            backgroundColor: theme.surface,
            borderColor: error ? theme.give : theme.border,
          },
        ]}>
        {prefix ? (
          <Text style={[styles.prefix, { color: theme.textSecondary }]}>
            {prefix}
          </Text>
        ) : null}
        <TextInput
          ref={inputRef}
          placeholderTextColor={theme.textSecondary}
          disableFullscreenUI={disableFullscreenUI ?? true}
          style={[styles.input, { color: theme.text }, style]}
          onFocus={handleFocus}
          {...rest}
        />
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
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  prefix: {
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 12,
  },
  error: {
    fontSize: 12,
    marginTop: 4,
  },
});
