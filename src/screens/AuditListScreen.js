import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { supabase } from '../supabase';
import { Button } from '../components/ui';

export default function AuditListScreen({ onNew, onOpen, mineOnly = false }) {
  const [audits, setAudits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    let query = supabase
      .from('audits')
      .select('id, msa_date, area_audited, audited_by, no_of_safety_contacts, created_at')
      .order('created_at', { ascending: false });

    if (mineOnly) {
      const { data: userData } = await supabase.auth.getUser();
      query = query.eq('user_id', userData.user.id);
    }

    const { data, error: err } = await query;
    if (err) setError(err.message);
    setAudits(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [mineOnly]);

  return (
    <View style={s.wrap}>
      <View style={s.header}>
        <Text style={s.title}>{mineOnly ? 'My MSA Audits' : 'Management Safety Audits'}</Text>
        <Button title="Sign out" variant="secondary" onPress={() => supabase.auth.signOut()} />
      </View>
      <Button title="+ New MSA audit" onPress={onNew} />
      {error ? <Text style={s.error}>{error}</Text> : null}
      {loading ? (
        <ActivityIndicator style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={audits}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={<Text style={s.empty}>No audits yet.</Text>}
          renderItem={({ item }) => (
            <Pressable style={s.card} onPress={() => onOpen && onOpen(item.id)}>
              <Text style={s.cardTitle}>{item.area_audited || 'Area not specified'}</Text>
              <Text style={s.cardMeta}>{item.msa_date} · Audited by {item.audited_by}</Text>
              <Text style={s.cardMeta}>Safety contacts: {item.no_of_safety_contacts}</Text>
              <Text style={s.tap}>Tap to view details</Text>
            </Pressable>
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
  error: { color: '#b00020', marginBottom: 10 },
  empty: { textAlign: 'center', color: '#777', marginTop: 30 },
  card: { backgroundColor: '#fff', borderRadius: 10, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#e2e6ea' },
  cardTitle: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
  cardMeta: { fontSize: 13, color: '#555', marginTop: 2 },
  tap: { fontSize: 12, color: '#1d3557', marginTop: 8, fontWeight: '600' },
});