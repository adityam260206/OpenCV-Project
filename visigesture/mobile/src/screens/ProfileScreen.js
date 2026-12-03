import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';

export function ProfileScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Demo Profile</Text>

        <View style={styles.card}>
          <Text style={styles.label}>ACTIVE MODE</Text>
          <Text style={styles.value}>Guest (Offline Companion Demo)</Text>

          <Text style={[styles.label, { marginTop: 14 }]}>ACCOUNT SYNC</Text>
          <Text style={styles.body}>
            Mobile authentication is not connected to the local Spring Boot backend in this
            version. Sign-up and live webcam pose testing are available in the VisiGesture web app.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Technical Honesty &amp; Scope</Text>
          <Text style={styles.body}>
            • No live mobile camera detection is enabled in this build.{'\n'}
            • ISL entries are visual/text references only.{'\n'}
            • Not intended for medical, emergency, or safety-critical use.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bgPrimary },
  container: { padding: 20, gap: 16 },
  title: { color: COLORS.textPrimary, fontSize: 24, fontWeight: '800' },
  card: {
    backgroundColor: COLORS.bgSurface,
    borderColor: COLORS.borderSubtle,
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    gap: 6,
  },
  label: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '700', letterSpacing: 0.6 },
  value: { color: COLORS.accentTeal, fontSize: 18, fontWeight: '700' },
  sectionTitle: { color: COLORS.textPrimary, fontSize: 16, fontWeight: '700', marginBottom: 4 },
  body: { color: COLORS.textSecondary, fontSize: 14, lineHeight: 21 },
});
