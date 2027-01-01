import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Image, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { supabase } from '../supabase';

const logo = require('../../fpl-logo.png');
const PREFIX = 'FPL-';
const P_NUMBER_PATTERN = /^FPL-[0-9]+$/;

export default function LoginScreen() {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [fullName, setFullName] = useState('');
  const [pDigits, setPDigits] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const pNumber = PREFIX + pDigits.replace(/[^0-9]/g, '');

  const submit = async () => {
    const cleanEmail = email.trim();
    setMessage('');
    setBusy(true);

    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      setMessage(error ? `Login failed: ${error.message}` : 'Signed in.');
    } else if (mode === 'register') {
      if (!fullName.trim()) {
        setMessage('Please enter your full name.');
      } else if (!P_NUMBER_PATTERN.test(pNumber)) {
        setMessage('Please enter your P Number, for example FPL-15003.');
      } else {
        const { error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { full_name: fullName.trim(), p_number: pNumber },
          },
        });
        if (error) {
          setMessage(`Registration failed: ${error.message}`);
        } else {
          setMessage('Registered. You can now sign in.');
          setMode('login');
        }
      }
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail);
      if (error) {
        setMessage(`Could not send: ${error.message}`);
      } else {
        setMessage('If this email is registered, a reset link has been sent.');
        setMode('login');
      }
    }
    setBusy(false);
  };

  const buttonText = busy
    ? 'Please wait…'
    : mode === 'register' ? 'Register'
    : mode === 'forgot' ? 'Send reset link'
    : 'Sign in';

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
        <Image source={logo} style={s.logo} resizeMode="contain" />
        <Text style={s.title}>Management Safety Audit</Text>
        {mode === 'forgot' && <Text style={s.hint}>Enter your email and we'll send you a reset link.</Text>}

        {mode === 'register' && (
          <>
            <TextInput style={s.input} placeholder="Full name" value={fullName} onChangeText={setFullName} />
            <View style={s.pRow}>
              <Text style={s.pPrefix}>{PREFIX}</Text>
              <TextInput
                style={s.pInput}
                keyboardType="number-pad"
                value={pDigits}
                onChangeText={(t) => setPDigits(t.replace(/[^0-9]/g, ''))}
                maxLength={10}
              />
            </View>
          </>
        )}
        <TextInput
          style={s.input}
          placeholder="Email"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        {mode !== 'forgot' && (
          <TextInput
            style={s.input}
            placeholder="Password"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
        )}

        <Pressable onPress={submit} disabled={busy} style={[s.btn, busy && { opacity: 0.5 }]}>
          <Text style={s.btnText}>{buttonText}</Text>
        </Pressable>

        {message ? <Text style={s.message}>{message}</Text> : null}

        <View style={s.linkRow}>
          {mode === 'login' && (
            <Pressable onPress={() => { setMode('forgot'); setMessage(''); }}>
              <Text style={s.linkText}>Forgot password?</Text>
            </Pressable>
          )}
          {mode !== 'login' && (
            <Pressable onPress={() => { setMode('login'); setMessage(''); }}>
              <Text style={s.linkText}>Back to sign in</Text>
            </Pressable>
          )}
          {mode === 'login' && (
            <Pressable onPress={() => { setMode('register'); setMessage(''); }}>
              <Text style={s.linkText}>New user? Register</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: 'center', padding: 24, paddingTop: 40, backgroundColor: '#f4f6f8' },
  logo: { width: '100%', height: 110, marginBottom: 20 },
  title: { fontSize: 24, fontWeight: '700', color: '#1d3557', marginBottom: 24, textAlign: 'center' },
  hint: { color: '#555', marginBottom: 12, textAlign: 'center' },
  input: { borderWidth: 1, borderColor: '#cfd6dd', borderRadius: 8, padding: 12, marginBottom: 12, backgroundColor: '#fff', fontSize: 15 },
  pRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#cfd6dd', borderRadius: 8, marginBottom: 12, backgroundColor: '#fff', overflow: 'hidden' },
  pPrefix: { paddingLeft: 12, paddingRight: 4, fontSize: 15, fontWeight: '700', color: '#1d3557' },
  pInput: { flex: 1, padding: 12, fontSize: 15 },
  btn: { backgroundColor: '#1d3557', borderRadius: 10, paddingVertical: 13, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  message: { marginTop: 14, color: '#b00020', textAlign: 'center', fontSize: 14 },
  linkRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  linkText: { color: '#1d3557', fontSize: 14, fontWeight: '600' },
});
