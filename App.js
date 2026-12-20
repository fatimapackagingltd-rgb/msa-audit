import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet, SafeAreaView, StatusBar } from 'react-native';
import { supabase } from './src/supabase';
import LoginScreen from './src/screens/LoginScreen';
import AuditListScreen from './src/screens/AuditListScreen';
import NewAuditScreen from './src/screens/NewAuditScreen';

export default function App() {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState('list');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!ready) {
    return <View style={styles.center}><ActivityIndicator /></View>;
  }
  if (!session) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" />
        <LoginScreen />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      {screen === 'list' && <AuditListScreen onNew={() => setScreen('new')} />}
      {screen === 'new' && (
        <NewAuditScreen onDone={() => setScreen('list')} onCancel={() => setScreen('list')} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f4f6f8' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
