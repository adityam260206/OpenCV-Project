import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  fetchDetections,
  fetchMe,
  fetchProgress,
  getApiUrl,
  getToken,
  login,
  logout,
  setApiUrl,
} from '../api';
import { COLORS } from '../theme/colors';

/**
 * Signs in to the same Spring Boot account as the web app and shows the synced progress
 * (XP, verified signs, quiz best, recent detections). Live camera recognition stays web-only.
 */
export function ProfileScreen() {
  const [apiUrl, setApiUrlState] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [user, setUser] = useState(null);
  const [progress, setProgress] = useState(null);
  const [detections, setDetections] = useState([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');

  const sync = useCallback(async () => {
    setError('');
    setBusy(true);
    try {
      const [me, prog, hist] = await Promise.all([fetchMe(), fetchProgress(), fetchDetections()]);
      setUser(me);
      setProgress(prog);
      setDetections(hist);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      setApiUrlState(await getApiUrl());
      if (await getToken()) await sync();
      else setBusy(false);
    })();
  }, [sync]);

  async function handleLogin() {
    setError('');
    setBusy(true);
    try {
      await setApiUrl(apiUrl);
      await login(identifier.trim(), password);
      setPassword('');
      await sync();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function handleLogout() {
    await logout();
    setUser(null);
    setProgress(null);
    setDetections([]);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{user ? `Hi, ${user.name}` : 'Sign In'}</Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {busy && <ActivityIndicator color={COLORS.accentTeal} />}

        {!user && !busy && (
          <View style={styles.card}>
            <Text style={styles.label}>SERVER ADDRESS</Text>
            <TextInput style={styles.input} value={apiUrl} onChangeText={setApiUrlState} autoCapitalize="none" placeholderTextColor={COLORS.textSecondary} />
            <Text style={styles.label}>EMAIL OR MOBILE</Text>
            <TextInput style={styles.input} value={identifier} onChangeText={setIdentifier} autoCapitalize="none" placeholderTextColor={COLORS.textSecondary} />
            <Text style={styles.label}>PASSWORD</Text>
            <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry />
            <TouchableOpacity style={styles.button} onPress={handleLogin} accessibilityRole="button">
              <Text style={styles.buttonText}>Sign In & Sync</Text>
            </TouchableOpacity>
            <Text style={styles.body}>
              Use the account you created in the web app. On a real phone, set the server address
              to your PC's LAN IP (e.g. http://192.168.1.20:8080).
            </Text>
          </View>
        )}

        {user && progress && (
          <>
            <View style={styles.card}>
              <Text style={styles.label}>SYNCED PROGRESS</Text>
              <Text style={styles.value}>{progress.demoXp} XP</Text>
              <Text style={styles.body}>
                Verified signs: {progress.practicedPoses.join(', ') || 'none yet'}{'\n'}
                Best quiz score: {progress.quizBestScore ?? '—'}{'\n'}
                Total detections: {progress.detectionCount}
              </Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Recent Detections (from web)</Text>
              {detections.length === 0 ? (
                <Text style={styles.body}>No detections yet.</Text>
              ) : (
                detections.map((d) => (
                  <Text key={d.id} style={styles.body}>
                    {d.sign} · {d.engine} · {new Date(d.createdAt).toLocaleString()}
                  </Text>
                ))
              )}
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity style={styles.button} onPress={sync}>
                <Text style={styles.buttonText}>Refresh</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.button, styles.secondary]} onPress={handleLogout}>
                <Text style={styles.buttonText}>Sign Out</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Scope</Text>
          <Text style={styles.body}>
            • Live camera recognition is web-only in this version.{'\n'}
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
  card: { backgroundColor: COLORS.bgSurface, borderColor: COLORS.borderSubtle, borderWidth: 1, borderRadius: 14, padding: 16, gap: 6 },
  label: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '700', letterSpacing: 0.6, marginTop: 6 },
  value: { color: COLORS.accentTeal, fontSize: 22, fontWeight: '800' },
  sectionTitle: { color: COLORS.textPrimary, fontSize: 16, fontWeight: '700', marginBottom: 4 },
  body: { color: COLORS.textSecondary, fontSize: 14, lineHeight: 21 },
  error: { color: '#fb7185', fontSize: 14 },
  input: { backgroundColor: COLORS.bgElevated, color: COLORS.textPrimary, borderRadius: 10, padding: 10, borderWidth: 1, borderColor: COLORS.borderSubtle },
  button: { backgroundColor: COLORS.accentTeal, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 18, alignItems: 'center', marginTop: 8 },
  secondary: { backgroundColor: COLORS.bgElevated },
  buttonText: { color: '#06231f', fontWeight: '800' },
});
