import React, {
  type ComponentRef,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Dimensions,
  Keyboard,
  type KeyboardEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  type ScrollViewProps,
  type StyleProp,
  TextInput,
  View,
  type ViewStyle,
} from 'react-native';

type ViewInstance = ComponentRef<typeof View>;
type ScrollViewInstance = ComponentRef<typeof ScrollView>;
type TextInputInstance = ComponentRef<typeof TextInput>;

interface KeyboardShiftContextValue {
  notifyInputFocus: (target?: TextInputInstance | null) => void;
}

const KeyboardShiftContext = createContext<KeyboardShiftContextValue | null>(
  null
);

export function useKeyboardShift() {
  return useContext(KeyboardShiftContext);
}

function getKeyboardMetricsSnapshot(): { topY: number; height: number } | null {
  const metrics = Keyboard.metrics?.();
  if (!metrics || metrics.height <= 0) return null;
  const winHeight = Dimensions.get('window').height;
  const topY =
    metrics.screenY > 0 ? metrics.screenY : winHeight - metrics.height;
  return { topY, height: metrics.height };
}

/**
 * Measures how many pixels the soft keyboard actually overlaps the container,
 * avoiding double-shrinking when Android `adjustResize` or iOS keyboard
 * insets already shrink the visible viewport.
 */
export function useKeyboardOverlap(
  extraGap = 0,
  options?: { inModal?: boolean }
) {
  const inModal = options?.inModal ?? false;
  const containerRef = useRef<ViewInstance>(null);
  const keyboardTopRef = useRef<number | null>(null);
  const keyboardHeightRef = useRef<number>(0);
  const baselineWinHeightRef = useRef<number>(Dimensions.get('window').height);
  const [bottomOverlap, setBottomOverlap] = useState(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const recomputeOverlap = useCallback(
    (keyboardTop: number | null) => {
      if (keyboardTop === null || Platform.OS === 'web') {
        setBottomOverlap(0);
        return;
      }

      if (!inModal && Platform.OS === 'ios') {
        setBottomOverlap(0);
        return;
      }

      const kbHeight = keyboardHeightRef.current;
      const currentWinHeight = Dimensions.get('window').height;
      const windowShrunkBy = Math.max(
        0,
        baselineWinHeightRef.current - currentWinHeight
      );

      // When Android `softwareKeyboardLayoutMode: "resize"` shrinks the window,
      // adding manual paddingBottom on top of adjustResize crushes the view.
      if (
        !inModal &&
        Platform.OS === 'android' &&
        kbHeight > 0 &&
        windowShrunkBy >= kbHeight * 0.45
      ) {
        setBottomOverlap(0);
        return;
      }

      if (!containerRef.current) {
        const fallbackOverlap = Math.max(
          0,
          Math.min(kbHeight || currentWinHeight, currentWinHeight - keyboardTop)
        );
        setBottomOverlap(fallbackOverlap > 4 ? fallbackOverlap + extraGap : 0);
        return;
      }

      containerRef.current.measureInWindow((_x, y, _w, height) => {
        if (height <= 0) return;
        const containerBottom = y + height;
        const rawOverlap = containerBottom - keyboardTop;
        if (rawOverlap <= 4) {
          setBottomOverlap(0);
          return;
        }
        const capped =
          kbHeight > 0 ? Math.min(rawOverlap, kbHeight) : rawOverlap;
        setBottomOverlap(capped + extraGap);
      });
    },
    [extraGap, inModal]
  );

  const syncWithMetrics = useCallback(() => {
    if (Platform.OS === 'web') return null;
    const snap = getKeyboardMetricsSnapshot();
    if (snap) {
      keyboardTopRef.current = snap.topY;
      keyboardHeightRef.current = snap.height;
      setKeyboardHeight(snap.height);
      recomputeOverlap(snap.topY);
      return snap.topY;
    }
    if (keyboardTopRef.current === null) {
      baselineWinHeightRef.current = Dimensions.get('window').height;
    }
    return null;
  }, [recomputeOverlap]);

  useEffect(() => {
    if (Platform.OS === 'web') return undefined;

    const mountTimer = setTimeout(() => {
      syncWithMetrics();
    }, 60);

    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (e: KeyboardEvent) => {
      const winHeight = Dimensions.get('window').height;
      const kbH = e.endCoordinates.height;
      const topY =
        e.endCoordinates.screenY > 0
          ? e.endCoordinates.screenY
          : winHeight - kbH;
      keyboardHeightRef.current = kbH;
      keyboardTopRef.current = topY;
      setKeyboardHeight(kbH);
      recomputeOverlap(topY);
      setTimeout(() => {
        if (keyboardTopRef.current !== null) {
          recomputeOverlap(keyboardTopRef.current);
        }
      }, 90);
    };

    const onHide = () => {
      keyboardHeightRef.current = 0;
      keyboardTopRef.current = null;
      baselineWinHeightRef.current = Dimensions.get('window').height;
      setKeyboardHeight(0);
      setBottomOverlap(0);
    };

    const subShow = Keyboard.addListener(showEvent, onShow);
    const subHide = Keyboard.addListener(hideEvent, onHide);
    return () => {
      clearTimeout(mountTimer);
      subShow.remove();
      subHide.remove();
    };
  }, [recomputeOverlap, syncWithMetrics]);

  return {
    containerRef,
    bottomOverlap,
    keyboardHeight,
    keyboardTopRef,
    recomputeOverlap,
    syncWithMetrics,
  };
}

interface KeyboardShiftScrollViewProps extends ScrollViewProps {
  children: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  extraScrollSpace?: number;
}

export function KeyboardShiftScrollView({
  children,
  containerStyle,
  contentContainerStyle,
  extraScrollSpace = 20,
  onScroll,
  ...rest
}: KeyboardShiftScrollViewProps) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollYRef = useRef(0);
  const {
    containerRef,
    bottomOverlap,
    keyboardTopRef,
    recomputeOverlap,
    syncWithMetrics,
  } = useKeyboardOverlap(0, { inModal: false });

  const ensureInputVisible = useCallback(
    (explicitTarget?: TextInputInstance | null) => {
      if (Platform.OS === 'web') return;
      const keyboardTop = keyboardTopRef.current ?? syncWithMetrics();
      if (keyboardTop === null) return;

      const target = explicitTarget ?? TextInput.State?.currentlyFocusedInput?.();

      if (!target || typeof target.measureInWindow !== 'function') {
        return;
      }

      target.measureInWindow((_x, y, _w, height) => {
        if (height <= 0) return;
        const inputBottom = y + height + extraScrollSpace;
        const delta = inputBottom - keyboardTop;
        if (delta > 0) {
          scrollRef.current?.scrollTo({
            y: Math.max(0, scrollYRef.current + delta),
            animated: true,
          });
        }
      });
    },
    [extraScrollSpace, keyboardTopRef, syncWithMetrics]
  );

  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const sub = Keyboard.addListener(showEvent, () => {
      setTimeout(() => {
        ensureInputVisible(null);
      }, 110);
    });
    return () => sub.remove();
  }, [ensureInputVisible]);

  const notifyInputFocus = useCallback(
    (target?: TextInputInstance | null) => {
      syncWithMetrics();
      setTimeout(() => {
        ensureInputVisible(target);
      }, 110);
    },
    [ensureInputVisible, syncWithMetrics]
  );

  const ctxValue = useMemo(
    () => ({ notifyInputFocus }),
    [notifyInputFocus]
  );

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollYRef.current = event.nativeEvent.contentOffset.y;
    onScroll?.(event);
  };

  return (
    <KeyboardShiftContext.Provider value={ctxValue}>
      <View
        ref={containerRef}
        onLayout={() => {
          if (keyboardTopRef.current !== null) {
            recomputeOverlap(keyboardTopRef.current);
          } else {
            syncWithMetrics();
          }
        }}
        style={[{ flex: 1, paddingBottom: bottomOverlap }, containerStyle]}>
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
          scrollEventThrottle={16}
          onScroll={handleScroll}
          contentContainerStyle={contentContainerStyle}
          {...rest}>
          {children}
          {bottomOverlap > 0 ? <View style={{ height: 24 }} /> : null}
        </ScrollView>
      </View>
    </KeyboardShiftContext.Provider>
  );
}
