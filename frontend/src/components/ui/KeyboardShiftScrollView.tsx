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

function getKeyboardTopFromMetrics(): number | null {
  const metrics = Keyboard.metrics?.();
  if (!metrics || metrics.height <= 0) return null;
  const winHeight = Dimensions.get('window').height;
  return metrics.screenY > 0
    ? metrics.screenY
    : winHeight - metrics.height;
}

/**
 * Measures how many pixels the soft keyboard overlaps the given container
 * on screen so Android/iOS views move cleanly above the keyboard without
 * double-padding when system adjustResize is already active.
 */
export function useKeyboardOverlap(extraGap = 35) {
  const containerRef = useRef<ViewInstance>(null);
  const keyboardTopRef = useRef<number | null>(null);
  const [bottomOverlap, setBottomOverlap] = useState(0);

  const recomputeOverlap = useCallback(
    (keyboardTop: number | null) => {
      if (keyboardTop === null || Platform.OS === 'web') {
        setBottomOverlap(0);
        return;
      }

      if (!containerRef.current) {
        const winHeight = Dimensions.get('window').height;
        setBottomOverlap(Math.max(0, winHeight - keyboardTop + extraGap));
        return;
      }

      containerRef.current.measureInWindow((_x, y, _w, height) => {
        if (height <= 0) return;
        const containerBottom = y + height;
        const rawOverlap = containerBottom - keyboardTop;
        setBottomOverlap(rawOverlap > 0 ? rawOverlap + extraGap : extraGap);
      });
    },
    [extraGap]
  );

  const syncWithMetrics = useCallback(() => {
    if (Platform.OS === 'web') return null;
    const topY = getKeyboardTopFromMetrics();
    if (topY !== null) {
      keyboardTopRef.current = topY;
      recomputeOverlap(topY);
    }
    return topY;
  }, [recomputeOverlap]);

  useEffect(() => {
    if (Platform.OS === 'web') return undefined;

    // Catch keyboards already open on mount (e.g. from autoFocus during modal slide)
    const mountTimer = setTimeout(() => {
      syncWithMetrics();
    }, 60);

    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (e: KeyboardEvent) => {
      const winHeight = Dimensions.get('window').height;
      const topY =
        e.endCoordinates.screenY > 0
          ? e.endCoordinates.screenY
          : winHeight - e.endCoordinates.height;
      keyboardTopRef.current = topY;
      recomputeOverlap(topY);
    };

    const onHide = () => {
      keyboardTopRef.current = null;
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
  extraScrollSpace = 96,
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
  } = useKeyboardOverlap(35);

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
      }, 90);
    });
    return () => sub.remove();
  }, [ensureInputVisible]);

  const notifyInputFocus = useCallback(
    (target?: TextInputInstance | null) => {
      syncWithMetrics();
      setTimeout(() => {
        ensureInputVisible(target);
      }, 100);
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
          automaticallyAdjustKeyboardInsets
          scrollEventThrottle={16}
          onScroll={handleScroll}
          contentContainerStyle={contentContainerStyle}
          {...rest}>
          {children}
          {bottomOverlap > 0 ? <View style={{ height: 96 }} /> : null}
        </ScrollView>
      </View>
    </KeyboardShiftContext.Provider>
  );
}
