import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Image, Pressable } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../supabase';
import { Section, Field, Options, Button } from '../components/ui';
import {
  OBSERVATION_CATEGORIES, EMPLOYEE_TYPES, FEEDBACK,
  OBSERVATION_TYPES, INJURY_CLASSES, YES_NO_NA, YES_NO,
} from '../categories';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];
const monthLabel = (d) => {
  if (!d) return '';
  return `${MONTHS[parseInt(String(d).slice(5, 7), 10) - 1]} ${String(d).slice(0, 4)}`;
};

const today = () => new Date().toISOString().slice(0, 10);

export default function NewAuditScreen({ scheduled = null, onDone, onCancel }) {
  const [header, setHeader] = useState(() => ({
    msa_date: today(), accompanied_by: '', audited_by: '',
    area_audited: scheduled?.area || '',
    start_time: '', end_time: '', submitted_by: '', shared_with_unit_owner: null,
  }));
  const [contacts, setContacts] = useState([{
    job_description: '', employee_name: '', employee_p_number: '',
    employee_type: null, overall_feedback: null,
  }]);
  const [observations, setObservations] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const setH = (k) => (v) => setHeader((h) => ({ ...h, [k]: v }));
  const patchAt = (setter, i, patch) =>
    setter((list) => list.map((item, idx) => (idx === i ? { ...item, ...patch } : item)));
  const removeAt = (setter, i) => setter((list) => list.filter((_, idx) => idx !== i));

  const emptyObservation = () => ({
    description: '', observation_type: null, injury_classification: null,
    observation_category: null, observation_subcategory: null,
    responsible_person: '', responsible_dept: '', responsible_section: '',
    consent_taken: null, on_spot_closure: null, target_date: '',
    photo_uri: null,
  });
  const emptyContact = () => ({
    job_description: '', employee_name: '', employee_p_number: '',
    employee_type: null, overall_feedback: null,
  });

  // Empty strings -> null so Postgres date/time/check columns accept them
  const clean = (obj) =>
    Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, v === '' ? null : v]));
  const hasContent = (obj) =>
    Object.values(obj).some((v) => v !== '' && v !== null && v !== undefined);

  const pickPhoto = async (i) => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return setMessage('Please allow access to photos to upload a picture.');
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.6,
    });
    if (!res.canceled) patchAt(setObservations, i, { photo_uri: res.assets[0].uri });
  };

  const uploadPhoto = async (uri, userId, n) => {
    const res = await fetch(uri);
    const blob = await res.blob();
    const path = `${userId}/${Date.now()}_${n}.jpg`;
    const { error } = await supabase.storage
      .from('observation-photos')
      .upload(path, blob, { contentType: 'image/jpeg', upsert: false });
    if (error) throw new Error(error.message);
    return path;
  };

  const save = async () => {
    setMessage('');
    if (!header.accompanied_by.trim() || !header.audited_by.trim()) {
      return setMessage('Please fill "Accompanied by" and "Audited by".');
    }
    const filledContacts = contacts.filter(hasContent);
    const filledObs = observations.filter(hasContent);

    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();

    const { data: audit, error } = await supabase
      .from('audits')
      .insert(clean({ ...header, no_of_safety_contacts: filledContacts.length }))
      .select()
      .single();

    if (error) {
      setSaving(false);
      return setMessage(`Save failed: ${error.message}`);
    }

    const errors = [];
    if (filledContacts.length) {
      const rows = filledContacts.map((c, i) => clean({ ...c, audit_id: audit.id, sort_order: i }));
      const r = await supabase.from('audit_contacts').insert(rows);
      if (r.error) errors.push(r.error.message);
    }

    if (filledObs.length) {
      const rows = [];
      for (let idx = 0; idx < filledObs.length; idx++) {
        const { photo_uri, ...rest } = filledObs[idx];
        let photo_path = null;
        if (photo_uri) {
          try {
            photo_path = await uploadPhoto(photo_uri, user.id, idx);
          } catch (e) {
            errors.push(`Photo ${idx + 1} not uploaded: ${e.message}`);
          }
        }
        rows.push(clean({ ...rest, photo_path, audit_id: audit.id, sort_order: idx }));
      }
      const r = await supabase.from('audit_observations').insert(rows);
      if (r.error) errors.push(r.error.message);
    }

    // Link this submission to the scheduled audit, so it moves to Completed
    if (scheduled) {
      const r = await supabase.rpc('complete_schedule', {
        p_schedule_id: scheduled.id,
        p_audit_id: audit.id,
      });
      if (r.error) errors.push(`Audit saved, but schedule not updated: ${r.error.message}`);
    }
    setSaving(false);

    if (errors.length) return setMessage(`Saved, but some details failed: ${errors.join(' ')}`);
    setMessage('Saved.');
    setTimeout(onDone, 800);
  };

  return (
    <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
      <Text style={s.title}>Management Safety Audit</Text>
      <Text style={s.formNo}>Form FPL/HSE/3.3/RF</Text>

      {scheduled ? (
        <Section title="Scheduled audit">
          <Text style={s.banner}>
            {monthLabel(scheduled.audit_month)} · Area: {scheduled.area}
          </Text>
          <Text style={s.bannerSub}>
            {scheduled.employee_name} · {scheduled.p_number}
          </Text>
        </Section>
      ) : null}

      <Section title="Audit details">
        <Field label="MSA date (YYYY-MM-DD)" value={header.msa_date} onChangeText={setH('msa_date')} placeholder="2027-01-15" />
        <Field label="Accompanied by (mandatory)" value={header.accompanied_by} onChangeText={setH('accompanied_by')} />
        <Field label="Audited by" value={header.audited_by} onChangeText={setH('audited_by')} />
        <Field label="Area audited" value={header.area_audited} onChangeText={setH('area_audited')} />
        <View style={s.row}>
          <View style={s.half}><Field label="Start time" value={header.start_time} onChangeText={setH('start_time')} placeholder="HH:MM" /></View>
          <View style={s.half}><Field label="End time" value={header.end_time} onChangeText={setH('end_time')} placeholder="HH:MM" /></View>
        </View>
      </Section>

      {contacts.map((c, i) => (
        <Section key={`c${i}`} title="Safety Contact Made">
          <Field label="Job / activity description" multiline value={c.job_description}
            onChangeText={(v) => patchAt(setContacts, i, { job_description: v })} />
          <Field label="Employee name" value={c.employee_name}
            onChangeText={(v) => patchAt(setContacts, i, { employee_name: v })} />
          <Field label="Employee P Number"
            value={c.employee_p_number || 'FPL-'}
            keyboardType="number-pad"
            onChangeText={(v) => {
              const digits = v.replace(/^FPL-/, '').replace(/[^0-9]/g, '');
              patchAt(setContacts, i, { employee_p_number: digits ? 'FPL-' + digits : '' });
            }} />
          <Options label="Employee type" options={EMPLOYEE_TYPES} value={c.employee_type}
            onChange={(v) => patchAt(setContacts, i, { employee_type: v })} />
          <Options label="Overall feedback" options={FEEDBACK} value={c.overall_feedback}
            onChange={(v) => patchAt(setContacts, i, { overall_feedback: v })} />
          {contacts.length > 1 && (
            <Button title="Remove this contact" variant="secondary" onPress={() => removeAt(setContacts, i)} />
          )}
        </Section>
      ))}
      <Button title="+ Add another safety contact" variant="secondary"
        onPress={() => setContacts((l) => [...l, emptyContact()])} />

      {observations.map((o, i) => {
        const cat = OBSERVATION_CATEGORIES.find((c) => c.name === o.observation_category);
        const isGood = o.observation_type === 'Good Observation';
        const onType = (v) =>
          patchAt(setObservations, i, v === 'Good Observation'
            ? {
                observation_type: v,
                injury_classification: null,
                observation_category: null,
                observation_subcategory: null,
                consent_taken: null,
                on_spot_closure: null,
                target_date: '',
              }
            : { observation_type: v });

        return (
          <Section key={`o${i}`} title={`Observation ${i + 1}`}>
            <Field label="Description" multiline value={o.description}
              onChangeText={(v) => patchAt(setObservations, i, { description: v })} />

            <View style={s.photoBox}>
              {o.photo_uri ? <Image source={{ uri: o.photo_uri }} style={s.preview} /> : null}
              <Pressable onPress={() => pickPhoto(i)} style={s.photoBtn}>
                <Text style={s.photoBtnText}>
                  {o.photo_uri ? 'Change photo' : 'Upload observation photo (optional)'}
                </Text>
              </Pressable>
              {o.photo_uri ? (
                <Pressable onPress={() => patchAt(setObservations, i, { photo_uri: null })}>
                  <Text style={s.removePhoto}>Remove photo</Text>
                </Pressable>
              ) : null}
            </View>

            <Options label="Observation type" options={OBSERVATION_TYPES} value={o.observation_type}
              onChange={onType} />

            {!isGood && (
              <>
                <Options label="Injury classification" options={INJURY_CLASSES} value={o.injury_classification}
                  onChange={(v) => patchAt(setObservations, i, { injury_classification: v })} />
                <Options label="Observation category" options={OBSERVATION_CATEGORIES.map((c) => c.name)}
                  value={o.observation_category}
                  onChange={(v) => patchAt(setObservations, i, { observation_category: v, observation_subcategory: null })} />
                {cat && (
                  <Options label="Sub-category" options={cat.items} value={o.observation_subcategory}
                    onChange={(v) => patchAt(setObservations, i, { observation_subcategory: v })} />
                )}
              </>
            )}

            <Field label="Responsible person" value={o.responsible_person}
              onChangeText={(v) => patchAt(setObservations, i, { responsible_person: v })} />
            <Field label="Responsible dept" value={o.responsible_dept}
              onChangeText={(v) => patchAt(setObservations, i, { responsible_dept: v })} />
            <Field label="Responsible section" value={o.responsible_section}
              onChangeText={(v) => patchAt(setObservations, i, { responsible_section: v })} />

            {!isGood && (
              <>
                <Options label="Consent taken" options={YES_NO_NA} value={o.consent_taken}
                  onChange={(v) => patchAt(setObservations, i, { consent_taken: v })} />
                <Options label="On-spot closure" options={YES_NO_NA} value={o.on_spot_closure}
                  onChange={(v) => patchAt(setObservations, i, { on_spot_closure: v })} />
                <Field label="Target date (YYYY-MM-DD)" value={o.target_date} placeholder="2027-01-31"
                  onChangeText={(v) => patchAt(setObservations, i, { target_date: v })} />
              </>
            )}

            <Button title="Remove this observation" variant="secondary" onPress={() => removeAt(setObservations, i)} />
          </Section>
        );
      })}
      <Button title="+ Add observation" variant="secondary"
        onPress={() => setObservations((l) => [...l, emptyObservation()])} />

      <Section title="Submission">
        <Field label="Submitted by (name)" value={header.submitted_by} onChangeText={setH('submitted_by')} />
        <Options label="Shared with relevant area unit owner" options={YES_NO} value={header.shared_with_unit_owner}
          onChange={setH('shared_with_unit_owner')} />
      </Section>

      {message ? <Text style={s.message}>{message}</Text> : null}
      <Button title={saving ? 'Submitting…' : 'Submit MSA'} onPress={save} disabled={saving} />
      <Button title="Cancel" variant="secondary" onPress={onCancel} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { padding: 16, paddingBottom: 60, backgroundColor: '#f4f6f8' },
  title: { fontSize: 22, fontWeight: '700', color: '#1d3557' },
  formNo: { fontSize: 13, color: '#666', marginBottom: 14 },
  banner: { fontSize: 16, fontWeight: '700', color: '#1d3557' },
  bannerSub: { fontSize: 13, color: '#555', marginTop: 4 },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  message: { color: '#1d3557', fontWeight: '600', textAlign: 'center', marginBottom: 12 },
  photoBox: { marginBottom: 12 },
  preview: { width: '100%', height: 180, borderRadius: 8, marginBottom: 8, backgroundColor: '#eef1f4' },
  photoBtn: { borderWidth: 1, borderColor: '#1d3557', borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
  photoBtnText: { color: '#1d3557', fontWeight: '600' },
  removePhoto: { color: '#b00020', textAlign: 'center', marginTop: 8, fontSize: 13 },
});
