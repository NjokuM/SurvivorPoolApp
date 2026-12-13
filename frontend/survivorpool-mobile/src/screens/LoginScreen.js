import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, StatusBar, KeyboardAvoidingView, Platform } from 'react-native';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { GoogleSignin, isSuccessResponse, isErrorWithCode, statusCodes } from '@react-native-google-signin/google-signin';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useTheme } from '../theme/colors';
import apiService from '../api/apiService';
import { describeError } from '../api/errors';
import InlineError from '../components/feedback/InlineError';
import { createStyles } from './styles/LoginScreen.styles';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isAppleLoading, setIsAppleLoading] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  // One form-level message above Sign in, for every sign-in method.
  const [formError, setFormError] = useState(null);
  const canSignIn = email.trim().length > 0 && password.length > 0;

  const GOOGLE_FALLBACK = "Google sign-in didn't complete. Try again.";
  const APPLE_FALLBACK = "Apple sign-in didn't complete. Try again.";

  const goToMain = (userId) => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'Main', params: { userId } }],
    });
  };

  const handleLogin = async () => {
    if (!canSignIn) return;

    setFormError(null);
    setIsLoading(true);

    try {
      const response = await apiService.login(email, password);

      if (response.success) {
        goToMain(response.user.id);
      } else {
        setFormError(describeError({ detail: response.message }, { fallback: 'Email or password is wrong.' }).message);
      }
    } catch (error) {
      setFormError(describeError(error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setFormError(null);
    setIsGoogleLoading(true);
    try {
      await GoogleSignin.hasPlayServices();
      const response = await GoogleSignin.signIn();

      if (!isSuccessResponse(response)) {
        // User cancelled the flow.
        return;
      }

      const result = await apiService.loginWithGoogle(response.data.idToken);
      if (result.success) {
        goToMain(result.user.id);
      } else {
        setFormError(describeError({ detail: result.message }, { fallback: GOOGLE_FALLBACK }).message);
      }
    } catch (error) {
      if (!isErrorWithCode(error) || error.code !== statusCodes.SIGN_IN_CANCELLED) {
        setFormError(describeError(error, { fallback: GOOGLE_FALLBACK }).message);
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleAppleSignIn = async () => {
    setFormError(null);
    setIsAppleLoading(true);
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      const result = await apiService.loginWithApple(
        credential.identityToken,
        credential.email,
        credential.fullName?.givenName,
        credential.fullName?.familyName
      );
      if (result.success) {
        goToMain(result.user.id);
      } else {
        setFormError(describeError({ detail: result.message }, { fallback: APPLE_FALLBACK }).message);
      }
    } catch (error) {
      if (error.code !== 'ERR_REQUEST_CANCELED') {
        setFormError(describeError(error, { fallback: APPLE_FALLBACK }).message);
      }
    } finally {
      setIsAppleLoading(false);
    }
  };

  const { colors, isDark, toggleTheme } = useTheme();
  const styles = createStyles(colors);

  return (
    <>
      <StatusBar barStyle={colors.statusBar} backgroundColor={colors.background} />
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.container}>
            {/* Header with Trophy Icon */}
            <View style={styles.header}>
              <View style={styles.iconContainer}>
                <Ionicons name="football" size={36} color={colors.accent} />
              </View>
              <Text style={styles.mainTitle}>Survivor Pool</Text>
              <Text style={styles.subtitle}>Pick winners. Survive the season.</Text>
            </View>

            {/* Card Container */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Welcome Back</Text>
                <Text style={styles.cardDescription}>Sign in to continue your journey</Text>
              </View>

              {/* Form */}
              <View style={styles.form}>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Email</Text>
                  <TextInput
                    style={[styles.input, emailFocused && styles.inputFocused]}
                    placeholder="email@example.com"
                    placeholderTextColor={colors.placeholder}
                    value={email}
                    onChangeText={(text) => {
                      setEmail(text);
                      setFormError(null);
                    }}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    onFocus={() => setEmailFocused(true)}
                    onBlur={() => setEmailFocused(false)}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Password</Text>
                  <TextInput
                    style={[styles.input, passwordFocused && styles.inputFocused]}
                    placeholder="••••••••"
                    placeholderTextColor={colors.placeholder}
                    value={password}
                    onChangeText={(text) => {
                      setPassword(text);
                      setFormError(null);
                    }}
                    secureTextEntry
                    onFocus={() => setPasswordFocused(true)}
                    onBlur={() => setPasswordFocused(false)}
                  />
                </View>

                <Text
                  style={[styles.linkText, { alignSelf: 'flex-end', marginTop: -8, marginBottom: 16 }]}
                  onPress={() => navigation.navigate('ForgotPassword', { email })}
                >
                  Forgot password?
                </Text>

                <InlineError message={formError} />

                <TouchableOpacity 
                  style={[styles.button, (isLoading || !canSignIn) && styles.buttonDisabled]} 
                  onPress={handleLogin}
                  disabled={isLoading || !canSignIn}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isLoading || !canSignIn, busy: isLoading }}
                  activeOpacity={0.8}
                >
                  {isLoading ? (
                    <View style={styles.loadingContainer}>
                      <ActivityIndicator color={colors.textOnAccent} style={styles.spinner} />
                      <Text style={styles.buttonText}>Signing in...</Text>
                    </View>
                  ) : (
                    <Text style={styles.buttonText}>Sign In</Text>
                  )}
                </TouchableOpacity>

                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>or</Text>
                  <View style={styles.dividerLine} />
                </View>

                <TouchableOpacity
                  style={[styles.googleButton, isGoogleLoading && styles.googleButtonDisabled]}
                  onPress={handleGoogleSignIn}
                  disabled={isGoogleLoading}
                  activeOpacity={0.8}
                >
                  {isGoogleLoading ? (
                    <ActivityIndicator color={colors.textPrimary} />
                  ) : (
                    <>
                      <Ionicons name="logo-google" size={18} color={colors.textPrimary} />
                      <Text style={styles.googleButtonText}>Continue with Google</Text>
                    </>
                  )}
                </TouchableOpacity>

                {Platform.OS === 'ios' && (
                  isAppleLoading ? (
                    <View style={[styles.googleButton, styles.appleButtonSpacing]}>
                      <ActivityIndicator color={colors.textPrimary} />
                    </View>
                  ) : (
                    <AppleAuthentication.AppleAuthenticationButton
                      buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
                      buttonStyle={isDark
                        ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                        : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
                      cornerRadius={12}
                      style={[styles.appleButton, styles.appleButtonSpacing]}
                      onPress={handleAppleSignIn}
                    />
                  )
                )}
              </View>

              {/* Footer */}
              <View style={styles.cardFooter}>
                <Text style={styles.footerText}>
                  Don't have an account?{' '}
                  <Text 
                    style={styles.linkText} 
                    onPress={() => navigation.navigate('Signup')}
                  >
                    Sign up
                  </Text>
                </Text>
              </View>
            </View>

            {/* Theme Toggle & Demo Credentials */}
            <View style={styles.bottomSection}>
              <TouchableOpacity style={styles.themeToggle} onPress={toggleTheme}>
                <Ionicons 
                  name={isDark ? 'sunny' : 'moon'} 
                  size={20} 
                  color={colors.accent} 
                />
                <Text style={styles.themeToggleText}>
                  {isDark ? 'Light Mode' : 'Dark Mode'}
                </Text>
              </TouchableOpacity>

            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}
