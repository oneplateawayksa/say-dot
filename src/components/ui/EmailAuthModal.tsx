import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Button } from '@/components/ui/Button';
import { Colors, Fonts } from '@/constants/theme';

export type EmailAuthMode = 'login' | 'signup';

type Props = {
  visible: boolean;
  initialMode?: EmailAuthMode;
  /** Pre-fill signup name from the onboarding name field. */
  displayName?: string;
  loading?: boolean;
  onClose: () => void;
  onLogin: (email: string, password: string) => void | Promise<void>;
  onSignUp: (
    email: string,
    password: string,
    displayName: string
  ) => void | Promise<void>;
};

export type EmailAuthFormProps = {
  initialMode?: EmailAuthMode;
  displayName?: string;
  loading?: boolean;
  /** When true, drop the card chrome so the form sits inline on a screen. */
  inline?: boolean;
  onClose?: () => void;
  onLogin: (email: string, password: string) => void | Promise<void>;
  onSignUp: (
    email: string,
    password: string,
    displayName: string
  ) => void | Promise<void>;
};

export function EmailAuthForm({
  initialMode = 'login',
  displayName = '',
  loading = false,
  inline = false,
  onClose,
  onLogin,
  onSignUp,
}: EmailAuthFormProps) {
  const [mode, setMode] = useState<EmailAuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState(displayName);

  const isLogin = mode === 'login';

  const submit = () => {
    if (isLogin) {
      void onLogin(email, password);
      return;
    }
    void onSignUp(email, password, name);
  };

  return (
    <View style={[styles.sheet, inline && styles.sheetInline]}>
      {!inline ? (
        <>
          <Text style={styles.title}>{isLogin ? 'Log in' : 'Create account'}</Text>
          <Text style={styles.sub}>
            {isLogin
              ? 'Use your email and password to continue.'
              : 'Create an account to save your practice plan.'}
          </Text>
        </>
      ) : null}

      {!isLogin ? (
        <View style={styles.field}>
          <Text style={styles.label}>First name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            placeholder="e.g. Alex"
            placeholderTextColor={Colors.soft}
            style={styles.input}
            editable={!loading}
          />
        </View>
      ) : null}

      <View style={styles.field}>
        <Text style={styles.label}>Email</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          autoComplete="email"
          placeholder="you@email.com"
          placeholderTextColor={Colors.soft}
          style={styles.input}
          editable={!loading}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Password</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          textContentType={isLogin ? 'password' : 'newPassword'}
          autoComplete={isLogin ? 'password' : 'new-password'}
          placeholder="••••••••"
          placeholderTextColor={Colors.soft}
          style={styles.input}
          editable={!loading}
        />
      </View>

      <Button
        title={isLogin ? 'Log in' : 'Create account'}
        loading={loading}
        onPress={submit}
      />

      <Pressable
        disabled={loading}
        onPress={() => setMode(isLogin ? 'signup' : 'login')}
        style={styles.switchRow}
      >
        <Text style={styles.switchText}>
          {isLogin ? "Don't have an account? " : 'Already have an account? '}
          <Text style={styles.switchLink}>
            {isLogin ? 'Sign up' : 'Log in'}
          </Text>
        </Text>
      </Pressable>

      {onClose ? (
        <Button
          title="Cancel"
          variant="ghost"
          onPress={onClose}
          disabled={loading}
        />
      ) : null}
    </View>
  );
}

export function EmailAuthModal({
  visible,
  initialMode = 'login',
  displayName = '',
  loading = false,
  onClose,
  onLogin,
  onSignUp,
}: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />
        {visible ? (
          <EmailAuthForm
            initialMode={initialMode}
            displayName={displayName}
            loading={loading}
            onClose={onClose}
            onLogin={onLogin}
            onSignUp={onSignUp}
          />
        ) : null}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(6, 20, 51, 0.45)',
  },
  sheet: {
    backgroundColor: Colors.white,
    borderRadius: 22,
    padding: 22,
    gap: 12,
    zIndex: 1,
  },
  sheetInline: {
    backgroundColor: 'transparent',
    borderRadius: 0,
    padding: 0,
    zIndex: 0,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.navy,
    letterSpacing: -0.3,
  },
  sub: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
    marginBottom: 4,
  },
  field: { gap: 6 },
  label: {
    fontFamily: Fonts.semiBold,
    fontSize: 13.5,
    color: Colors.navy,
  },
  input: {
    borderWidth: 1.5,
    borderColor: Colors.line,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    fontFamily: Fonts.regular,
    color: Colors.navy,
    backgroundColor: Colors.white,
  },
  switchRow: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  switchText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.muted,
    textAlign: 'center',
  },
  switchLink: {
    fontFamily: Fonts.bold,
    color: Colors.blue,
  },
});
