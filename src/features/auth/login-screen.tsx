import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { loginRequestSchema, type LoginRequest } from '@/core/api/contracts/auth';
import { useTheme } from '@/core/theme/theme-provider';
import { Screen } from '@/shared/ui/screen';
import { ThemedText } from '@/shared/ui/themed-text';

import { useLogin } from './use-login';

export function LoginScreen() {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const login = useLogin();

  const { control, handleSubmit, formState } = useForm<LoginRequest>({
    resolver: zodResolver(loginRequestSchema),
    defaultValues: { username: '', password: '' },
  });

  const onSubmit = handleSubmit((credentials) => {
    login.mutate(credentials, {
      onSuccess: () => router.replace('/(tabs)'),
    });
  });

  const inputStyle = {
    borderColor: colors.border,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
    marginBottom: spacing.sm,
  };

  return (
    <Screen testID="screen-login">
      <View style={styles.container}>
        <ThemedText variant="heading" style={{ marginBottom: spacing.xl }}>
          {t('auth.title')}
        </ThemedText>

        <Controller
          control={control}
          name="username"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              testID="login-username"
              style={[styles.input, inputStyle]}
              placeholder={t('auth.username')}
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
            />
          )}
        />
        {formState.errors.username ? (
          <ThemedText testID="login-username-error" variant="caption" style={{ color: colors.danger }}>
            {t('auth.usernameInvalid')}
          </ThemedText>
        ) : null}

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              testID="login-password"
              style={[styles.input, inputStyle]}
              placeholder={t('auth.password')}
              placeholderTextColor={colors.textSecondary}
              secureTextEntry
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
            />
          )}
        />
        {formState.errors.password ? (
          <ThemedText testID="login-password-error" variant="caption" style={{ color: colors.danger }}>
            {t('auth.passwordInvalid')}
          </ThemedText>
        ) : null}

        {login.isError ? (
          <ThemedText testID="login-error" variant="caption" style={{ color: colors.danger }}>
            {t('auth.loginFailed')}
          </ThemedText>
        ) : null}

        <Pressable
          testID="login-submit"
          accessibilityRole="button"
          disabled={login.isPending}
          onPress={onSubmit}
          style={[styles.button, { backgroundColor: colors.accent, marginTop: spacing.lg }]}
        >
          {login.isPending ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <ThemedText style={styles.buttonLabel}>{t('auth.signIn')}</ThemedText>
          )}
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center' },
  input: {
    height: 48,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 15,
  },
  button: {
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: { color: '#ffffff', fontWeight: '600' },
});
