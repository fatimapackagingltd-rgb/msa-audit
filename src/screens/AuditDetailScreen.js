import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, ScrollView, ActivityIndicator, StyleSheet } from 'react-native';
import { supabase } from '../supabase';
import { Section, Button } from '../components/ui';

const val = (v) => (v === null || v === undefined || v === '' ? '—' : String(v));
const shortDate = (d) => (d ? String(d).slice(0, 16).replace('T', ' ') : '');

function Row({ label, value }) {
  return (
    <View style={s.row}>
      <Text style={s.label}>{label}</Text>
      <Text style={s.value}>{val(value)}</Text>
    </View>
  );
}

export default function AuditDetailScreen({ auditId, onBack }) {
  const [audit, setAudit] = useState(null);
  const [comments, setComments] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [myName, setMyName] = useState('');
  const [newComment, setNewComment] = useState('');
  const [posting, setPosting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadComments = async () => {
    const { data, error: err } = await supabase
      .from('audit_comments')
      .select('id, comment, author_name, created_at')
      .eq('audit_id', auditId)
      .order('created_at', { ascending: true });
    if (err) setError(err.message);
    else setComments(data ?? []);
  };

  useEffect(() => {
    (async () => {
      const { data, error: err } = await supabase
        .from('audits')
        .select('*, audit_contacts(*), audit_observations(*)')
        .eq('id', auditId)
        .single();
      if (err) setError(err.message);
      else setAudit(data);

      const { data: userData } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('role, full_name')
        .eq('id', userData.user.id)
        .single();
      setIsAdmin(profile?.role === 'hse_admin');
      setMyName(profile?.full_name || userData.user.email || 'HSE Admin');

      await loadComments();
      setLoading(false);
    })();
  }, [auditId]);

  const postComment = async () => {
    const text = newComment.trim();
    setMessage('');
    if (!text) return setMessage('Please type a comment first.');
    setPosting(true);
    const { error: err } = await supabase.from('audit_comments').insert({
      audit_id: auditId,
      comment: text,
      author_name: myName,
    });
    setPosting(false);
    if (err) return setMessage(`Could not post: ${err.message}`);
    setNewComment('');
    setMessage('Comment posted.');
    await loadComments();
  };

  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} />;

  const contacts = [...(audit?.audit_contacts ?? [])].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  const observations = [...(audit?.audit_observations ?? [])].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  return (
    <ScrollView contentContainerStyle={s.container}>
      <Button title="← Back" variant="secondary" onPress={onBack} />
      {error ? <Text style={s.error}>{error}</Text> : null}

      {audit && (
        <>
          <Text style={s.title}>MSA Audit Detail</Text>

          <Section title="Audit details">
            <Row label="MSA date" value={audit.msa_date} />
            <Row label="Accompanied by" value={audit.accompanied_by} />
            <Row label="Audited by" value={audit.audited_by} />
            <Row label="Area audited" value={audit.area_audited} />
            <Row label="Start time" value={audit.start_time} />
            <Row label="End time" value={audit.end_time} />
            <Row label="Safety contacts" value={audit.no_of_safety_contacts} />
            <Row label="Submitted by" value={audit.submitted_by} />
          </Section>

                   {contacts.map((c, i) => (
            <Section key={c.id} title="Safety Contact Made">
              <Row label="Job / activity" value={c.job_description} />
              <Row label="Employee name" value={c.employee_name} />
              <Row label="Employee P Number" value={c.employee_p_number} />
              <Row label="Employee type" value={c.employee_type} />
              <Row label="Overall feedback" value={c.overall_feedback} />
            </Section>
          ))}

          {observations.map((o, i) => (
            <Section key={o.id} title={`Observation ${i + 1}`}>
              <Row label="Description" value={o.description} />
              <Row label="Observation type" value={o.observation_type} />
              <Row label="Injury classification" value={o.injury_classification} />
              <Row label="Category" value={o.observation_category} />
              <Row label="Sub-category" value={o.observation_subcategory} />
              <Row label="Responsible person" value={o.responsible_person} />
              <Row label="Responsible dept" value={o.responsible_dept} />
              <Row label="Responsible section" value={o.responsible_section} />
              <Row label="Consent taken" value={o.consent_taken} />
              <Row label="On-spot closure" value={o.on_spot_closure} />
              <Row label="Target date" value={o.target_date} />
              <Row label="Shared with unit owner" value={o.shared_with_unit_owner} />
            </Section>
          ))}

          <Section title="Comments">
            {comments.length === 0 && <Text style={s.empty}>No comments yet.</Text>}
            {comments.map((c) => (
              <View key={c.id} style={s.comment}>
                <Text style={s.commentMeta}>
                  {c.author_name || 'HSE Admin'} · {shortDate(c.created_at)}
                </Text>
                <Text style={s.commentText}>{c.comment}</Text>
              </View>
            ))}

            {isAdmin && (
              <View style={{ marginTop: 12 }}>
                <TextInput
                  style={s.input}
                  placeholder="Write a comment for the auditor…"
                  multiline
                  value={newComment}
                  onChangeText={setNewComment}
                />
                <Button
                  title={posting ? 'Posting…' : 'Post comment'}
                  onPress={postComment}
                  disabled={posting}
                />
                {message ? <Text style={s.message}>{message}</Text> : null}
              </View>
            )}
          </Section>
        </>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { padding: 16, paddingBottom: 60, backgroundColor: '#f4f6f8' },
  title: { fontSize: 22, fontWeight: '700', color: '#1d3557', marginBottom: 12 },
  error: { color: '#b00020', marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: '#eef1f4' },
  label: { flex: 1, fontSize: 13, color: '#555', fontWeight: '600' },
  value: { flex: 1.3, fontSize: 14, color: '#111', textAlign: 'right' },
  empty: { color: '#777', fontStyle: 'italic' },
  comment: { backgroundColor: '#f4f6f8', borderRadius: 8, padding: 10, marginBottom: 8 },
  commentMeta: { fontSize: 12, color: '#555', marginBottom: 4 },
  commentText: { fontSize: 14, color: '#111' },
  input: { borderWidth: 1, borderColor: '#cfd6dd', borderRadius: 8, padding: 10, minHeight: 80, textAlignVertical: 'top', backgroundColor: '#fafbfc', fontSize: 15, marginBottom: 10 },
  message: { marginTop: 8, color: '#1d3557', fontWeight: '600', textAlign: 'center' },
});