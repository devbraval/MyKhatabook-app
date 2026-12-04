import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import React from 'react';
import { type ColorValue } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

export type AppIconName =
  | 'parties'
  | 'cashbook'
  | 'reports'
  | 'profile'
  | 'add'
  | 'search'
  | 'back'
  | 'chevronRight'
  | 'phone'
  | 'arrowUp'
  | 'arrowDown'
  | 'store'
  | 'logout'
  | 'delete'
  | 'edit'
  | 'download'
  | 'pdf'
  | 'excel'
  | 'chart'
  | 'rupee'
  | 'receipt'
  | 'calendar'
  | 'supplier'
  | 'site'
  | 'attach'
  | 'chevronDown'
  | 'close'
  | 'language'
  | 'moreVert';

const ICON_MAP: Record<AppIconName, SymbolViewProps['name']> = {
  parties: { ios: 'person.2.fill', android: 'group', web: 'group' },
  cashbook: { ios: 'book.fill', android: 'menu_book', web: 'menu_book' },
  reports: { ios: 'chart.bar.fill', android: 'bar_chart', web: 'bar_chart' },
  profile: { ios: 'person.crop.circle.fill', android: 'person', web: 'person' },
  add: { ios: 'plus', android: 'add', web: 'add' },
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  phone: { ios: 'phone.fill', android: 'call', web: 'call' },
  arrowUp: { ios: 'arrow.up', android: 'arrow_upward', web: 'arrow_upward' },
  arrowDown: { ios: 'arrow.down', android: 'arrow_downward', web: 'arrow_downward' },
  store: { ios: 'storefront.fill', android: 'storefront', web: 'storefront' },
  logout: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' },
  delete: { ios: 'trash', android: 'delete', web: 'delete' },
  edit: { ios: 'pencil', android: 'edit', web: 'edit' },
  download: { ios: 'arrow.down.doc.fill', android: 'download', web: 'download' },
  pdf: { ios: 'doc.richtext.fill', android: 'picture_as_pdf', web: 'picture_as_pdf' },
  excel: { ios: 'square.and.arrow.up', android: 'table_view', web: 'table_view' },
  chart: { ios: 'chart.bar.xaxis', android: 'bar_chart', web: 'bar_chart' },
  rupee: {
    ios: 'indianrupeesign.circle.fill',
    android: 'account_balance_wallet',
    web: 'account_balance_wallet',
  },
  receipt: { ios: 'doc.text.fill', android: 'receipt_long', web: 'receipt_long' },
  calendar: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  supplier: { ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' },
  site: { ios: 'building.2.fill', android: 'apartment', web: 'apartment' },
  attach: { ios: 'paperclip', android: 'attach_file', web: 'attach_file' },
  chevronDown: { ios: 'chevron.down', android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  language: { ios: 'globe', android: 'translate', web: 'translate' },
  moreVert: { ios: 'ellipsis', android: 'more_vert', web: 'more_vert' },
};

interface AppIconProps {
  name: AppIconName;
  size?: number;
  color?: ColorValue;
}

export function AppIcon({ name, size = 20, color }: AppIconProps) {
  const theme = useTheme();
  return (
    <SymbolView
      name={ICON_MAP[name]}
      size={size}
      tintColor={color ?? theme.text}
    />
  );
}
