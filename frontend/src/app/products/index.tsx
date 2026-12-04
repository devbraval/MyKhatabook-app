import { Redirect, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { AppIcon } from '@/components/ui/AppIcon';
import { FormInput } from '@/components/ui/FormInput';
import { useKeyboardOverlap } from '@/components/ui/KeyboardShiftScrollView';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLedger } from '@/context/LedgerContext';
import { productsRepo } from '@/db/repositories';
import { useTheme } from '@/hooks/use-theme';
import { Product } from '@/types/khatabook';
import { confirmAction } from '@/utils/confirm';
import { formatCurrency } from '@/utils/format';

export default function ProductsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { user, isAuthenticated } = useAuth();
  const { products, isLoading, refreshLedger } = useLedger();
  const { containerRef: modalContainerRef, bottomOverlap } =
    useKeyboardOverlap(8, { inModal: true });

  const [modalVisible, setModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [unit, setUnit] = useState('pcs');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshLedger();
    }, [refreshLedger])
  );

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  const openAdd = () => {
    setEditingProduct(null);
    setName('');
    setSku('');
    setPrice('');
    setStock('');
    setUnit('pcs');
    setError('');
    setModalVisible(true);
  };

  const openEdit = (item: Product) => {
    setEditingProduct(item);
    setName(item.name);
    setSku(item.sku);
    setPrice(String(item.price));
    setStock(String(item.stock));
    setUnit(item.unit || 'pcs');
    setError('');
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setError(t('errProductNameRequired'));
      return;
    }
    const numPrice = Number(price || 0);
    const numStock = Number(stock || 0);
    if (Number.isNaN(numPrice) || numPrice < 0) {
      setError(t('errPriceMin'));
      return;
    }
    if (Number.isNaN(numStock) || numStock < 0) {
      setError(t('errStockMin'));
      return;
    }

    setIsSaving(true);
    setError('');
    try {
      if (editingProduct) {
        await productsRepo.update(user.id, editingProduct.id, {
          name,
          sku,
          price: numPrice,
          stock: numStock,
          unit,
        });
      } else {
        await productsRepo.create(user.id, {
          name,
          sku,
          price: numPrice,
          stock: numStock,
          unit,
        });
      }
      await refreshLedger();
      setModalVisible(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errUnableSaveProduct'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (item: Product) => {
    confirmAction(
      t('deleteProductTitle'),
      t('removeProductMsg', { name: item.name }),
      async () => {
        await productsRepo.remove(user.id, item.id);
        await refreshLedger();
      }
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={t('productsCatalogTitle')}
        subtitle={t('productsInSqlite', { count: products.length })}
        showBack
        fallbackHref="/(tabs)/profile"
        rightElement={
          <Pressable
            onPress={openAdd}
            style={({ pressed }) => [
              styles.addBtn,
              { backgroundColor: theme.primary, opacity: pressed ? 0.85 : 1 },
            ]}>
            <AppIcon name="add" size={18} color={theme.primaryText} />
            <Text style={[styles.addBtnText, { color: theme.primaryText }]}>
              {t('add')}
            </Text>
          </Pressable>
        }
      />

      <View style={styles.body}>
        <FlatList
          data={products}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom, Spacing.four) },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={refreshLedger}
              tintColor={theme.primary}
            />
          }
          renderItem={({ item }) => (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <View style={styles.info}>
                <Text style={[styles.name, { color: theme.text }]}>
                  {item.name}
                </Text>
                <Text style={[styles.meta, { color: theme.textSecondary }]}>
                  {item.sku ? t('skuPrefix', { sku: item.sku }) : ''}
                  {t('stockPrefix', { stock: item.stock, unit: item.unit })}
                </Text>
              </View>
              <View style={styles.right}>
                <Text style={[styles.price, { color: theme.primary }]}>
                  {formatCurrency(item.price)}
                </Text>
                <Pressable
                  onPress={() => openEdit(item)}
                  hitSlop={8}
                  style={styles.iconBtn}>
                  <AppIcon name="edit" size={18} color={theme.primary} />
                </Pressable>
                <Pressable
                  onPress={() => handleDelete(item)}
                  hitSlop={8}
                  style={styles.iconBtn}>
                  <AppIcon name="delete" size={18} color={theme.textSecondary} />
                </Pressable>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                {t('noProductsYet')}
              </Text>
              <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                {t('noProductsSub')}
              </Text>
            </View>
          }
        />
      </View>

      <Modal
        visible={modalVisible}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}>
        <View
          ref={modalContainerRef}
          style={[styles.modalBackdrop, { paddingBottom: bottomOverlap }]}>
          <Pressable
            style={styles.modalDismissLayer}
            onPress={() => setModalVisible(false)}>
            <Pressable
              style={[
                styles.modalCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
              onPress={() => {}}>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                bounces={false}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>
                  {editingProduct ? t('editProduct') : t('addProduct')}
                </Text>

                <FormInput
                  label={t('productNameLabel')}
                  placeholder={t('productNamePlaceholder')}
                  value={name}
                  onChangeText={setName}
                />
                <FormInput
                  label={t('skuCodeLabel')}
                  placeholder={t('skuCodePlaceholder')}
                  value={sku}
                  onChangeText={setSku}
                />
                <View style={styles.rowInputs}>
                  <View style={styles.halfInput}>
                    <FormInput
                      label={t('priceLabel')}
                      prefix="₹"
                      placeholder="0"
                      value={price}
                      onChangeText={setPrice}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={styles.halfInput}>
                    <FormInput
                      label={t('stockLabel')}
                      placeholder="0"
                      value={stock}
                      onChangeText={setStock}
                      keyboardType="numeric"
                    />
                  </View>
                </View>
                <FormInput
                  label={t('unitLabel')}
                  placeholder={t('unitPlaceholder')}
                  value={unit}
                  onChangeText={setUnit}
                />

                {error ? <Text style={[styles.error, { color: theme.give }]}>{error}</Text> : null}

                <View style={styles.modalActions}>
                  <PrimaryButton
                    title={t('cancel')}
                    variant="outline"
                    style={styles.halfBtn}
                    onPress={() => setModalVisible(false)}
                  />
                  <PrimaryButton
                    title={isSaving ? t('saving') : t('save')}
                    style={styles.halfBtn}
                    onPress={handleSave}
                    disabled={isSaving}
                  />
                </View>
              </ScrollView>
            </Pressable>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.three,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
  },
  addBtnText: { fontSize: 13, fontWeight: '700' },
  listContent: { gap: 10, paddingBottom: Spacing.four },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.three,
    gap: 10,
  },
  info: { flex: 1, minWidth: 0, gap: 3 },
  name: { fontSize: 15, fontWeight: '700' },
  meta: { fontSize: 12 },
  right: { flexShrink: 0, flexDirection: 'row', alignItems: 'center', gap: 8 },
  price: { fontSize: 15, fontWeight: '700' },
  iconBtn: { padding: 4 },
  emptyCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.four,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptySub: { fontSize: 13, textAlign: 'center' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  modalDismissLayer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.three,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '88%',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: Spacing.two },
  rowInputs: { flexDirection: 'row', gap: 10 },
  halfInput: { flex: 1, minWidth: 0 },
  error: { fontSize: 13, marginBottom: Spacing.two },
  modalActions: { flexDirection: 'row', gap: 10 },
  halfBtn: { flex: 1 },
});
