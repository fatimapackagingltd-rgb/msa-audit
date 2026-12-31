import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { supabase } from '../supabase';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];

const monthLabel = (d) => {
  if (!d) return '';
  const m = parseInt(String(d).slice(5, 7), 10);
  return `${MONTHS[m - 1]} ${String(d).slice(0, 4)}`;
};

// First day of the current month, as YYYY-MM-01 (audits show as due from the 1st)
const currentMonthStart = () => {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-01`;
};

export default function DueAuditsScreen({ onStart, onOpenCompleted, onSignOut }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('due');

  const load = async () => {
    setLoading(true);
    setError('');
    const { data, error: err } = await supabase
      .from('msa_schedule')
      .select('id, audit_month, area, audit_id, completed_at, p_number, employee_name')
      .order('audit_month', { ascending: true });
    if (err) setError(err.message);
    setRows(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const cutoff = currentMonthStart();
  // Due: not yet submitted, and the month has started (earlier unfinished months stay due)
  const due = rows.filter((r) => !r.audit_id && r.audit_month <= cutoff);
  const completed = rows
    .filter((r) => !!r.audit_id)
    .sort((a, b) => (a.audit_month < b.audit_month ? 1 : -1));
  const list = tab === 'due' ? due : completed;

  return (
    <View style={s.wrap}>
      <View style={s.header}>
        <Text style={s.title}>My MSA Audits</Text>
        <Pressable onPress={onSignOut} style={s.signOut}>
          <Text style={s.signOutText}>Sign out</Text>
        </Pressable>
      </View>

      <View style={s.tabs}>
        <Pressable style={[s.tabBtn, tab === 'due' && s.tabBtnActive]} onPress={() => setTab('due')}>
          <Text style={[s.tabBtnText, tab === 'due' && s.tabBtnTextActive]}>Due ({due.length})</Text>
        </Pressable>
        <Pressable style={[s.tabBtn, tab === 'completed' && s.tabBtnActive]} onPress={() => setTab('completed')}>
          <Text style={[s.tabBtnText, tab === 'completed' && s.tabBtnTextActive]}>Completed ({completed.length})</Text>
        </Pressable>
      </View>

      {error ? <Text style={s.error}>{error}</Text> : null}

      {loading ? (
        <ActivityIndicator style={{ marginTop: 30 }} />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <Text style={s.empty}>
              {tab === 'due' ? 'No audits due right now.' : 'No completed audits yet.'}
            </Text>
          }
          renderItem={({ item }) => (
            <View style={s.card}>
              <Text style={s.cardTitle}>{monthLabel(item.audit_month)}</Text>
              <Text style={s.cardMeta}>Area: {item.area}</Text>
              <Text style={s.cardMeta}>{item.employee_name} · {item.p_number}</Text>
              {tab === 'due' ? (
                <Pressable style={s.startBtn} onPress={() => onStart(item)}>
                  <Text style={s.startBtnText}>Start audit</Text>
                </Pressable>
              ) : (
                <>
                  <Text style={s.done}>
                    Completed {item.completed_at ? String(item.completed_at).slice(0, 10) : ''}
                  </Text>
                  <Pressable style={s.viewBtn} onPress={() => onOpenCompleted(item.audit_id)}>
                    <Text style={s.viewBtnText}>View audit</Text>
                  </Pressable>
                </>
              )}
            </View>
          )}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, padding: 16, backgroundColor: '#f4f6f8' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 20, fontWeight: '700', color: '#1d3557', flexShrink: 1 },
  signOut: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, backgroundColor: '#eef2f6' },
  signOutText: { color: '#1d3557', fontWeight: '600' },
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center', backgroundColor: '#eef2f6' },
  tabBtnActive: { backgroundColor: '#1d3557' },
  tabBtnText: { color: '#1d3557', fontWeight: '600' },
  tabBtnTextActive: { color: '#fff' },
  error: { color: '#b00020', marginBottom: 10 },
  empty: { textAlign: 'center', color: '#777', marginTop: 30 },
  card: { backgroundColor: '#fff', borderRadius: 10, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#e2e6ea' },
  cardTitle: { fontSize: 17, fontWeight: '700', color: '#1d3557', marginBottom: 4 },
  cardMeta: { fontSize: 14, color: '#333', marginTop: 2 },
  startBtn: { marginTop: 10, backgroundColor: '#1d3557', borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
  startBtnText: { color: '#fff', fontWeight: '600' },
  done: { marginTop: 8, color: '#2e7d32', fontWeight: '600' },
  viewBtn: { marginTop: 10, borderWidth: 1, borderColor: '#1d3557', borderRadius: 8, paddingVertical: 9, alignItems: 'center' },
  viewBtnText: { color: '#1d3557', fontWeight: '600' },
});
