import React from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';

export function Section({ title, children }) {
  return (
    <View style={s.section}>
      {title ? <Text style={s.sectionTitle}>{title}</Text> : null}
      {children}
    </View>
  );
}

export function Field({ label, value, onChangeText, placeholder, multiline, keyboardType }) {
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        style={[s.input, multiline && s.multiline]}
        value={value ?? ''}
        onChangeText={onChangeText}
        placeholder={placeholder}
        multiline={multiline}
        keyboardType={keyboardType}
      />
    </View>
  );
}

export function Options({ label, options, value, onChange }) {
  return (
    <View style={s.field}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <View style={s.chips}>
        {options.map((o) => {
          const active = value === o;
          return (
            <Pressable
              key={o}
              onPress={() => onChange(active ? null : o)}
              style={[s.chip, active && s.chipActive]}
            >
              <Text style={[s.chipText, active && s.chipTextActive]}>{o}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Button({ title, onPress, variant = 'primary', disabled }) {
  const secondary = variant === 'secondary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[s.btn, secondary && s.btnSecondary, disabled && { opacity: 0.5 }]}
    >
      <Text style={[s.btnText, secondary && s.btnTextSecondary]}>{title}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  section: { backgroundColor: '#fff', borderRadius: 10, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: '#e2e6ea' },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 10, color: '#1d3557' },
  field: { marginBottom: 12 },
  label: { fontSize: 13, color: '#444', marginBottom: 4, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#cfd6dd', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 9, fontSize: 15, backgroundColor: '#fafbfc' },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderWidth: 1, borderColor: '#b8c2cc', borderRadius: 16, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#fff' },
  chipActive: { backgroundColor: '#1d3557', borderColor: '#1d3557' },
  chipText: { fontSize: 13, color: '#333' },
  chipTextActive: { color: '#fff' },
  btn: { backgroundColor: '#1d3557', borderRadius: 10, paddingVertical: 13, alignItems: 'center', marginBottom: 10 },
  btnSecondary: { backgroundColor: '#eef2f6' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  btnTextSecondary: { color: '#1d3557' },
});