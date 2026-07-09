import { Text, type TextProps } from 'react-native';

import { useTheme } from '@/core/theme/theme-provider';

type Variant = 'body' | 'caption' | 'title' | 'heading';

interface ThemedTextProps extends TextProps {
  variant?: Variant;
  secondary?: boolean;
}

export function ThemedText({ variant = 'body', secondary, style, ...rest }: ThemedTextProps) {
  const { colors, typography } = useTheme();

  const variantStyles = {
    body: { fontSize: typography.sizes.md, fontWeight: typography.weights.regular },
    caption: { fontSize: typography.sizes.sm, fontWeight: typography.weights.regular },
    title: { fontSize: typography.sizes.lg, fontWeight: typography.weights.semibold },
    heading: { fontSize: typography.sizes.xl, fontWeight: typography.weights.bold },
  } as const satisfies Record<Variant, object>;

  const variantStyle = variantStyles[variant];

  return (
    <Text
      style={[
        { color: secondary ? colors.textSecondary : colors.textPrimary },
        variantStyle,
        style,
      ]}
      {...rest}
    />
  );
}
