// components/SplashScreen.js
import { useEffect, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, Text } from 'react-native';
import { gradients } from '../theme';
const { width, height } = Dimensions.get('window');

export default function SplashScreen({ isReady, onFinish }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.8)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const bgMix = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!isReady) return;

    // entrance (JS-driven to avoid mixing drivers)
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
      Animated.spring(scale, { toValue: 1, friction: 7, useNativeDriver: false }),
    ]).start();

    // pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.08, duration: 900, useNativeDriver: false }),
        Animated.timing(pulse, { toValue: 1.0, duration: 900, useNativeDriver: false }),
      ])
    ).start();

    // background color blend
    Animated.loop(
      Animated.sequence([
        Animated.timing(bgMix, { toValue: 1, duration: 3500, useNativeDriver: false }),
        Animated.timing(bgMix, { toValue: 0, duration: 3500, useNativeDriver: false }),
      ])
    ).start();

    const t = setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: 700, easing: Easing.in(Easing.cubic), useNativeDriver: false }),
        Animated.timing(scale, { toValue: 1.12, duration: 700, useNativeDriver: false }),
      ]).start(() => onFinish && onFinish());
    }, 2200);

    return () => clearTimeout(t);
  }, [isReady]);

  const backgroundColor = bgMix.interpolate({
    inputRange: [0, 1],
    outputRange: [gradients.romantic[0], gradients.romantic[2]],
  });

  return (
    <Animated.View style={[styles.container, { backgroundColor, opacity }]}>
      <Animated.View style={[styles.iconWrap, { transform: [{ scale: pulse }] }]}>
        <Text style={styles.icon}>💖</Text>
      </Animated.View>
      <Animated.Text style={[styles.quote, { transform: [{ scale }] }]}>
        “Shared moments make life beautiful.”
      </Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { width, height, alignItems: 'center', justifyContent: 'center' },
  iconWrap: { backgroundColor: 'rgba(255,255,255,0.14)', padding: 26, borderRadius: 80, marginBottom: 18, elevation: 6 },
  icon: { fontSize: 86 },
  quote: { color: '#fff', fontSize: 18, textAlign: 'center', maxWidth: '82%', lineHeight: 26, fontWeight: '600' },
});
