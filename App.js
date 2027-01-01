import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, StyleSheet, SafeAreaView, StatusBar, Platform } from 'react-native';
import { supabase } from './src/supabase';
import LoginScreen from './src/screens/LoginScreen';
import DueAuditsScreen from './src/screens/DueAuditsScreen';
import AuditListScreen from './src/screens/AuditListScreen';
import NewAuditScreen from './src/screens/NewAuditScreen';
import AuditDetailScreen from './src/screens/AuditDetailScreen';

// Android status bar height, plus a little space so titles are not cramped
const TOP_SPACE = Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 8 : 0;
// Space for the phone's navigation buttons, so the tabs are not hidden
const BOTTOM_SPACE = Platform.OS === 'android' ? 48 : 0;

export default function App() {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [screen, setScreen] = useState('home'); // 'home' | 'mine' | 'all' | 'new' | 'detail'
  const [returnTo, setReturnTo] = useState('mine');
  const [selectedId, setSelectedId] = useState(null);
  const [scheduled, setScheduled] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) {
      setIsAdmin(false);
      return;
    }
    (async () => {
      const { data } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single();
      setIsAdmin(data?.role === 'hse_admin');
    })();
  }, [session]);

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

  const openDetail = (id, from) => {
    setSelectedId(id);
    setReturnTo(from);
    setScreen('detail');
  };
  const startScheduled = (row) => {
    setScheduled(row);
    setScreen('new');
  };
  const startAdHoc = () => {
    setScheduled(null);
    setScreen('new');
  };

  const homeActive = screen === 'home' || (screen === 'new' && !!scheduled);
  const mineActive = screen === 'mine' || (screen === 'new' && !scheduled) || (screen === 'detail' && returnTo === 'mine');
  const allActive = screen === 'all' || (screen === 'detail' && returnTo === 'all');

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.content}>
        {screen === 'home' && (
          <DueAuditsScreen
            onStart={startScheduled}
            onOpenCompleted={(id) => openDetail(id, 'home')}
            onSignOut={() => supabase.auth.signOut()}
          />
        )}
        {screen === 'mine' && (
          <AuditListScreen mineOnly onNew={startAdHoc} onOpen={(id) => openDetail(id, 'mine')} />
        )}
        {screen === 'all' && isAdmin && (
          <AuditListScreen onOpen={(id) => openDetail(id, 'all')} />
        )}
        {screen === 'new' && (
          <NewAuditScreen
            scheduled={scheduled}
            onDone={() => {
              const back = scheduled ? 'home' : 'mine';
              setScheduled(null);
              setScreen(back);
            }}
            onCancel={() => {
              setScheduled(null);
              setScreen('home');
            }}
          />
        )}
        {screen === 'detail' && (
          <AuditDetailScreen auditId={selectedId} onBack={() => setScreen(returnTo)} />
        )}
      </View>

      <View style={styles.bar}>
        <Pressable style={[styles.tab, homeActive && styles.tabActive]} onPress={() => { setScheduled(null); setScreen('home'); }}>
          <Text style={[styles.tabText, homeActive && styles.tabTextActive]}>Due</Text>
        </Pressable>
        <Pressable style={[styles.tab, mineActive && styles.tabActive]} onPress={() => { setScheduled(null); setScreen('mine'); }}>
          <Text style={[styles.tabText, mineActive && styles.tabTextActive]}>My MSA</Text>
        </Pressable>
        {isAdmin && (
          <Pressable style={[styles.tab, allActive && styles.tabActive]} onPress={() => { setScheduled(null); setScreen('all'); }}>
            <Text style={[styles.tabText, allActive && styles.tabTextActive]}>All MSA</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f4f6f8', paddingTop: TOP_SPACE },
  content: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  bar: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#dde3e9', backgroundColor: '#fff', paddingBottom: BOTTOM_SPACE },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabActive: { backgroundColor: '#1d3557' },
  tabText: { fontSize: 14, fontWeight: '600', color: '#1d3557' },
  tabTextActive: { color: '#fff' },
});
