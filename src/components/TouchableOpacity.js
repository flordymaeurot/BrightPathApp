import React, { useRef } from 'react';
import { Pressable } from 'react-native';

export default function TouchableOpacity({
  style,
  onPress,
  disabled,
  children,
  activeOpacity = 0.6,
  debounceMs = 400,
  ...rest
}) {
  const lastPress = useRef(0);

  const handlePress = (e) => {
    const now = Date.now();
    if (now - lastPress.current < debounceMs) return;
    lastPress.current = now;
    if (onPress) onPress(e);
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled}
      hitSlop={8}
      style={({ pressed }) => [style, pressed && !disabled && { opacity: activeOpacity }]}
      {...rest}
    >
      {children}
    </Pressable>
  );
}